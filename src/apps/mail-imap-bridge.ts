import type {
  MailAccount,
  MailAttachment,
  MailClientEvent,
  MailDraft,
  MailMailbox,
  MailMessage,
  MailMessageFlags,
  MailQuery,
} from "./mail-model.ts";
import type {
  MailGateway,
  MailGatewayCapabilities,
  MailListQuery,
  MailMessagePage,
  MailSendResult,
} from "./mail-gateway.ts";
import { resolveMailCapabilities } from "./mail-gateway.ts";

export type ImapBridgeFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export interface ImapBridgeGatewayOptions {
  /**
   * Base URL of the IMAP → REST bridge (no trailing slash required).
   * Browsers cannot open IMAP TCP sockets, so the bridge owns the IMAP/SMTP
   * connections and exposes the endpoints documented on `createImapBridgeGateway`.
   */
  baseUrl: string;
  /** Bearer token sent as `Authorization: Bearer <token>`. */
  accessToken?: string | (() => string | Promise<string>);
  authorization?: string | (() => string | Promise<string>);
  headers?:
    | Record<string, string>
    | (() => Record<string, string> | Promise<Record<string, string>>);
  fetch?: ImapBridgeFetch;
  withCredentials?: boolean;
  /** Override advertised capabilities when the bridge is known. */
  capabilities?: Partial<MailGatewayCapabilities>;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  formData?: FormData;
  signal?: AbortSignal;
}

const asArray = <T>(value: unknown, key: string): T[] => {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object") {
    const inner = (value as Record<string, unknown>)[key];
    if (Array.isArray(inner)) return inner as T[];
  }
  return [];
};

const normalizeQuery = (query: MailListQuery): Record<string, string> => {
  const out: Record<string, string> = {};
  const set = (key: string, value: unknown): void => {
    if (value === undefined || value === null || value === false || value === "") return;
    out[key] = String(value);
  };
  set("mailboxId", query.mailboxId);
  set("text", query.text);
  set("from", query.from);
  set("to", query.to);
  set("subject", query.subject);
  set("unreadOnly", query.unreadOnly);
  set("flaggedOnly", query.flaggedOnly);
  set("hasAttachment", query.hasAttachment);
  set("after", query.after instanceof Date ? query.after.toISOString() : query.after);
  set("before", query.before instanceof Date ? query.before.toISOString() : query.before);
  set("sort", query.sort);
  set("direction", query.direction);
  set("limit", query.limit);
  set("cursor", query.cursor);
  return out;
};

/**
 * Gateway for an IMAP/SMTP bridge over HTTP. Browsers cannot speak IMAP
 * directly; the bridge connects with the user's credentials server-side and
 * exposes:
 *
 * - `GET  /accounts` → `MailAccount[] | { accounts }`
 * - `GET  /accounts/{accountId}/mailboxes` → `MailMailbox[] | { mailboxes }`
 * - `GET  /accounts/{accountId}/messages` → `{ messages, total?, nextCursor? }`
 * - `GET  /messages/{messageId}` → `MailMessage`
 * - `POST /messages/flags` `{ messageIds, flags }`
 * - `POST /messages/move` `{ messageIds, toMailboxId, fromMailboxId? }`
 * - `POST /messages/delete` `{ messageIds, permanent? }`
 * - `POST /accounts/{accountId}/send` `{ draft }` → `MailSendResult | MailMessage`
 * - `POST /accounts/{accountId}/drafts` `{ draft }` → `MailDraft`
 * - `DELETE /drafts/{draftId}`
 * - `POST /accounts/{accountId}/attachments` (multipart `file`) → `MailAttachment`
 * - `GET  /accounts/{accountId}/events` (SSE `data: MailClientEvent`)
 *
 * `createMemoryMailGateway` implements the same `MailGateway` contract locally.
 */
export function createImapBridgeGateway(
  options: ImapBridgeGatewayOptions,
): MailGateway {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const fetcher: ImapBridgeFetch =
    options.fetch ?? ((input, init) => fetch(input, init));
  const withCredentials = options.withCredentials ?? true;
  const capabilities = resolveMailCapabilities({
    threads: true,
    multipleMailboxes: false,
    keywords: true,
    push: true,
    fullTextSearch: false,
    drafts: true,
    submission: true,
    sieve: false,
    ...options.capabilities,
  });

  const buildHeaders = async (
    json: boolean,
    accept?: string,
  ): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    if (json) headers["content-type"] = "application/json";
    if (accept) headers.accept = accept;
    const extra =
      typeof options.headers === "function" ? await options.headers() : options.headers;
    if (extra) Object.assign(headers, extra);
    if (options.authorization !== undefined) {
      const raw =
        typeof options.authorization === "function"
          ? await options.authorization()
          : options.authorization;
      if (raw) headers.authorization = raw;
    } else if (options.accessToken !== undefined) {
      const token =
        typeof options.accessToken === "function"
          ? await options.accessToken()
          : options.accessToken;
      if (token) headers.authorization = `Bearer ${token}`;
    }
    return headers;
  };

  const buildUrl = (
    path: string,
    query?: RequestOptions["query"],
  ): string => {
    const url = new URL(`${baseUrl}${path}`, globalThis.location?.href ?? "http://localhost");
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === "") continue;
        url.searchParams.set(key, String(value));
      }
    }
    return url.toString();
  };

  const request = async <T>(
    path: string,
    init: RequestOptions = {},
  ): Promise<T> => {
    const headers = await buildHeaders(
      init.body !== undefined && !init.formData,
      "application/json",
    );
    let body: BodyInit | undefined;
    if (init.formData) body = init.formData;
    else if (init.body !== undefined) body = JSON.stringify(init.body);
    const response = await fetcher(buildUrl(path, init.query), {
      method: init.method ?? (body !== undefined ? "POST" : "GET"),
      headers,
      credentials: withCredentials ? "include" : "same-origin",
      body,
      signal: init.signal,
    });
    if (!response.ok) {
      let detail = "";
      try {
        const payload = (await response.json()) as { error?: string; message?: string };
        detail = payload.error ?? payload.message ?? "";
      } catch {
        detail = "";
      }
      throw new Error(
        `IMAP bridge request failed (${response.status})${detail ? `: ${detail}` : ""}`,
      );
    }
    if (response.status === 204) return undefined as T;
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      const text = await response.text();
      return (text ? (JSON.parse(text) as T) : (undefined as T));
    }
    return (await response.json()) as T;
  };

  return {
    capabilities,
    async listAccounts() {
      const data = await request<unknown>("/accounts");
      return asArray<MailAccount>(data, "accounts");
    },
    async listMailboxes(accountId) {
      const data = await request<unknown>(
        `/accounts/${encodeURIComponent(accountId)}/mailboxes`,
      );
      return asArray<MailMailbox>(data, "mailboxes");
    },
    async listMessages(accountId, query = {}): Promise<MailMessagePage> {
      const data = await request<
        | { messages?: MailMessage[]; total?: number; nextCursor?: string | null }
        | MailMessage[]
      >(`/accounts/${encodeURIComponent(accountId)}/messages`, {
        query: normalizeQuery(query),
      });
      if (Array.isArray(data)) {
        return { messages: data, total: data.length, nextCursor: null };
      }
      const messages = data.messages ?? [];
      return {
        messages,
        total: data.total ?? messages.length,
        nextCursor: data.nextCursor ?? null,
      };
    },
    async getMessage(accountId, messageId) {
      try {
        return await request<MailMessage | null>(
          `/messages/${encodeURIComponent(messageId)}`,
          { query: { accountId } },
        );
      } catch {
        return null;
      }
    },
    async setFlags(messageIds: string[], flags: Partial<MailMessageFlags>) {
      if (!messageIds.length) return;
      await request<void>("/messages/flags", {
        method: "POST",
        body: { messageIds, flags },
      });
    },
    async move(
      messageIds: string[],
      toMailboxId: string,
      fromMailboxId?: string,
    ) {
      if (!messageIds.length) return;
      await request<void>("/messages/move", {
        method: "POST",
        body: { messageIds, toMailboxId, fromMailboxId },
      });
    },
    async remove(messageIds: string[], permanent = true) {
      if (!messageIds.length) return;
      await request<void>("/messages/delete", {
        method: "POST",
        body: { messageIds, permanent },
      });
    },
    async send(draft: MailDraft): Promise<MailSendResult> {
      const data = await request<
        MailSendResult | MailMessage | { message?: MailMessage; messageId?: string }
      >(`/accounts/${encodeURIComponent(draft.accountId)}/send`, {
        method: "POST",
        body: { draft },
      });
      if (data && typeof data === "object" && "id" in data && "subject" in data) {
        const message = data as MailMessage;
        return { messageId: message.id, message };
      }
      return data as MailSendResult;
    },
    async saveDraft(draft: MailDraft): Promise<MailDraft> {
      const data = await request<MailDraft | { draft?: MailDraft }>(
        `/accounts/${encodeURIComponent(draft.accountId)}/drafts`,
        { method: "POST", body: { draft } },
      );
      if (data && typeof data === "object" && "draft" in data && data.draft) {
        return data.draft;
      }
      return data as MailDraft;
    },
    async discardDraft(draftId: string) {
      await request<void>(`/drafts/${encodeURIComponent(draftId)}`, {
        method: "DELETE",
      });
    },
    async uploadAttachment(accountId, file): Promise<MailAttachment> {
      const form = new FormData();
      form.append("file", file, file.name);
      const data = await request<Partial<MailAttachment>>(
        `/accounts/${encodeURIComponent(accountId)}/attachments`,
        { method: "POST", formData: form },
      );
      return {
        id: data.id ?? data.blobId ?? `bridge-att-${Date.now()}`,
        name: data.name ?? file.name,
        size: data.size ?? file.size,
        mime: data.mime ?? file.type,
        href: data.href,
        blobId: data.blobId,
        cid: data.cid,
        inline: data.inline,
        status: "done",
      };
    },
    subscribe(accountId, onEvent) {
      const controller = new AbortController();
      let stopped = false;
      const sleep = (ms: number): Promise<void> =>
        new Promise((resolve) => setTimeout(resolve, ms));

      void (async () => {
        while (!stopped) {
          try {
            const headers = await buildHeaders(false, "text/event-stream");
            const response = await fetcher(
              buildUrl(`/accounts/${encodeURIComponent(accountId)}/events`),
              {
                method: "GET",
                headers,
                credentials: withCredentials ? "include" : "same-origin",
                signal: controller.signal,
              },
            );
            if (!response.ok || !response.body) {
              throw new Error(`SSE failed (${response.status})`);
            }
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            while (!stopped) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              let boundary = buffer.indexOf("\n\n");
              while (boundary >= 0) {
                const chunk = buffer.slice(0, boundary);
                buffer = buffer.slice(boundary + 2);
                const data = chunk
                  .split(/\r?\n/)
                  .filter((line) => line.startsWith("data:"))
                  .map((line) => line.slice(5).trim())
                  .join("\n");
                if (data) {
                  try {
                    const parsed = JSON.parse(data) as MailClientEvent;
                    if (parsed && typeof parsed === "object" && "type" in parsed) {
                      onEvent(parsed);
                    }
                  } catch {
                    // Ignore malformed keep-alives.
                  }
                }
                boundary = buffer.indexOf("\n\n");
              }
            }
            if (!stopped) await sleep(1500);
          } catch (error) {
            if (stopped || (error as { name?: string })?.name === "AbortError") break;
            await sleep(3000);
          }
        }
      })();

      return () => {
        stopped = true;
        controller.abort();
      };
    },
  };
}

export type { MailQuery };
