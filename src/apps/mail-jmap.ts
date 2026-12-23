import {
  mailNormalizeDraft,
  mailPlainText,
} from "./mail-model.ts";
import type {
  MailAccount,
  MailAttachment,
  MailIdentity,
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

export type JmapFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export interface JmapGatewayOptions {
  /** Session resource URL. Defaults to `/.well-known/jmap`. */
  sessionUrl?: string;
  /** Force an account id instead of the primary mail account. */
  accountId?: string;
  fetch?: JmapFetch;
  /** Extra headers for every request (static or async factory). */
  headers?:
    | Record<string, string>
    | (() => Record<string, string> | Promise<Record<string, string>>);
  /** OAuth/Bearer access token; sent as `Authorization: Bearer <token>`. */
  accessToken?: string | (() => string | Promise<string>);
  /** Raw Authorization header (overrides accessToken), e.g. `Bearer …`. */
  authorization?: string | (() => string | Promise<string>);
  withCredentials?: boolean;
  /** Override downloaded attachment URLs (defaults to session downloadUrl). */
  downloadUrl?: string;
}

interface JmapSession {
  apiUrl: string;
  downloadUrl?: string;
  uploadUrl?: string;
  eventSourceUrl?: string;
  accounts?: Record<
    string,
    {
      name?: string;
      isPersonal?: boolean;
      accountCapabilities?: Record<string, unknown>;
    }
  >;
  primaryAccounts?: Record<string, string>;
  capabilities?: Record<string, unknown>;
}

interface JmapMethodCall {
  name: string;
  args: Record<string, unknown>;
  callId: string;
}

interface JmapAddress {
  name?: string | null;
  email?: string | null;
}

interface JmapBodyPart {
  partId?: string | null;
  blobId?: string | null;
  type?: string | null;
  name?: string | null;
  size?: number | null;
  cid?: string | null;
  disposition?: string | null;
}

interface JmapEmail {
  id: string;
  threadId?: string;
  mailboxIds?: Record<string, boolean>;
  keywords?: Record<string, boolean>;
  from?: JmapAddress[] | null;
  to?: JmapAddress[] | null;
  cc?: JmapAddress[] | null;
  bcc?: JmapAddress[] | null;
  replyTo?: JmapAddress[] | null;
  subject?: string | null;
  preview?: string | null;
  sentAt?: string | null;
  receivedAt?: string | null;
  size?: number;
  inReplyTo?: string[] | null;
  references?: string[] | null;
  bodyValues?: Record<string, { value?: string; isTruncated?: boolean }>;
  htmlBody?: JmapBodyPart[] | null;
  textBody?: JmapBodyPart[] | null;
  attachments?: JmapBodyPart[] | null;
}

const MAIL_CAP = "urn:ietf:params:jmap:mail";
const SUBMISSION_CAP = "urn:ietf:params:jmap:submission";
const CORE_CAP = "urn:ietf:params:jmap:core";
const SIEVE_CAPS = [
  "urn:ietf:params:jmap:sieve",
  "https://stalwart.rs/jmap/sieve",
];

const MAX_BODY_BYTES = 1024 * 1024;

const JMAP_ROLES = new Set([
  "inbox",
  "drafts",
  "sent",
  "archive",
  "junk",
  "trash",
  "outbox",
]);

const flagKeyword: Record<keyof MailMessageFlags, string> = {
  read: "$seen",
  flagged: "$flagged",
  answered: "$answered",
  forwarded: "$forwarded",
  draft: "$draft",
  urgent: "$urgent",
};

const toMailAddress = (raw: JmapAddress | null | undefined) => {
  const email = raw?.email?.trim();
  if (!email) return null;
  return raw?.name ? { name: raw.name, email } : { email };
};

const toMailAddresses = (list: JmapAddress[] | null | undefined) =>
  (list ?? []).map(toMailAddress).filter((a): a is { name?: string; email: string } => a != null);

const replaceTemplate = (
  template: string,
  vars: Record<string, string>,
): string => {
  let out = template;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(`{${key}}`).join(encodeURIComponent(value));
  }
  return out;
};

/**
 * JMAP gateway over HTTPS. Works directly with RFC 8620/8621 servers such as
 * Stalwart Mail Server. The session is discovered lazily; create one gateway
 * per signed-in user and share it across `Mail` / `createMailStore`.
 *
 *   const gateway = createJmapGateway({
 *     sessionUrl: "https://mail.example.com/.well-known/jmap",
 *     accessToken: () => getToken(),
 *   });
 */
export function createJmapGateway(options: JmapGatewayOptions = {}): MailGateway {
  const sessionUrl = options.sessionUrl ?? "/.well-known/jmap";
  const fetcher: JmapFetch = options.fetch ?? ((input, init) => fetch(input, init));
  const withCredentials = options.withCredentials ?? true;
  const capabilities: MailGatewayCapabilities = resolveMailCapabilities({
    threads: true,
    multipleMailboxes: true,
    keywords: true,
    drafts: true,
    submission: true,
    fullTextSearch: true,
    push: false,
  });

  let sessionPromise: Promise<JmapSession> | null = null;
  let callCounter = 0;
  const messageAccounts = new Map<string, string>();
  const mailboxCache = new Map<string, MailMailbox[]>();
  const identityCache = new Map<string, MailIdentity[]>();

  const resolveHeaders = async (json: boolean): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    if (json) {
      headers["content-type"] = "application/json";
      headers.accept = "application/json";
    }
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

  const session = (): Promise<JmapSession> => {
    if (!sessionPromise) {
      sessionPromise = (async () => {
        const response = await fetcher(sessionUrl, {
          method: "GET",
          headers: await resolveHeaders(false),
          credentials: withCredentials ? "include" : "same-origin",
        });
        if (!response.ok) {
          throw new Error(`JMAP session failed (${response.status})`);
        }
        const value = (await response.json()) as JmapSession;
        applySessionCapabilities(value);
        return value;
      })().catch((error) => {
        sessionPromise = null;
        throw error;
      });
    }
    return sessionPromise;
  };

  const applySessionCapabilities = (value: JmapSession): void => {
    const caps = value.capabilities ?? {};
    const mail = (caps[MAIL_CAP] ?? {}) as Record<string, unknown>;
    const core = (caps[CORE_CAP] ?? {}) as Record<string, unknown>;
    capabilities.submission = Boolean(caps[SUBMISSION_CAP]);
    capabilities.push = Boolean(value.eventSourceUrl);
    capabilities.sieve = SIEVE_CAPS.some((key) => key in caps);
    capabilities.quota = Object.keys(caps).some((key) => key.includes("quota"));
    capabilities.drafts = true;
    if (typeof mail.maxSizeAttachmentsPerEmail === "number") {
      capabilities.maxAttachmentSize = mail.maxSizeAttachmentsPerEmail;
    }
    if (typeof core.maxSizeUpload === "number" && capabilities.maxAttachmentSize == null) {
      capabilities.maxAttachmentSize = core.maxSizeUpload;
    }
  };

  const api = async (
    calls: Array<[string, Record<string, unknown>]>,
    using?: string[],
  ): Promise<JmapMethodCall[]> => {
    const current = await session();
    const methodCalls = calls.map(([name, args]) => {
      const callId = `c${++callCounter}`;
      return [name, args, callId];
    });
    const usingCaps =
      using ??
      [
        CORE_CAP,
        MAIL_CAP,
        ...(current.capabilities?.[SUBMISSION_CAP] ? [SUBMISSION_CAP] : []),
      ];
    const response = await fetcher(current.apiUrl, {
      method: "POST",
      headers: await resolveHeaders(true),
      credentials: withCredentials ? "include" : "same-origin",
      body: JSON.stringify({ using: usingCaps, methodCalls }),
    });
    if (!response.ok) {
      throw new Error(`JMAP request failed (${response.status})`);
    }
    const body = (await response.json()) as {
      methodResponses?: Array<[string, Record<string, unknown>, string]>;
    };
    return (body.methodResponses ?? []).map(([name, args, callId]) => ({
      name,
      args,
      callId,
    }));
  };

  const one = async (
    name: string,
    args: Record<string, unknown>,
    using?: string[],
  ): Promise<Record<string, unknown>> => {
    const [response] = await api([[name, args]], using);
    if (!response) throw new Error(`JMAP ${name} returned no response`);
    const result = response.args;
    if (result.type === "error") {
      throw new Error(
        `JMAP ${name} error: ${String(result.description ?? result.type)}`,
      );
    }
    return result;
  };

  const defaultAccountId = async (): Promise<string> => {
    const current = await session();
    return (
      options.accountId ??
      current.primaryAccounts?.[MAIL_CAP] ??
      Object.keys(current.accounts ?? {})[0] ??
      ""
    );
  };

  const accountFor = async (messageId: string): Promise<string> =>
    messageAccounts.get(messageId) ?? (await defaultAccountId());

  const groupAccounts = async (
    ids: string[],
  ): Promise<Map<string, string[]>> => {
    const groups = new Map<string, string[]>();
    for (const id of ids) {
      const accountId = await accountFor(id);
      const list = groups.get(accountId);
      if (list) list.push(id);
      else groups.set(accountId, [id]);
    }
    return groups;
  };

  const mapMailbox = (raw: Record<string, unknown>, accountId: string): MailMailbox => {
    const roleValue = typeof raw.role === "string" ? raw.role : "";
    const role = (JMAP_ROLES.has(roleValue) ? roleValue : "custom") as MailMailbox["role"];
    return {
      id: String(raw.id),
      accountId,
      name: String(raw.name ?? raw.id),
      role,
      parentId: raw.parentId ? String(raw.parentId) : undefined,
      sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : undefined,
      totalCount: typeof raw.totalEmails === "number" ? raw.totalEmails : undefined,
      unreadCount: typeof raw.unreadEmails === "number" ? raw.unreadEmails : undefined,
      readOnly: raw.isReadOnly === true ? true : undefined,
    };
  };

  const mailboxesFor = async (accountId: string): Promise<MailMailbox[]> => {
    const cached = mailboxCache.get(accountId);
    if (cached) return cached;
    const result = await one("Mailbox/get", {
      accountId,
      properties: [
        "id",
        "name",
        "role",
        "parentId",
        "sortOrder",
        "totalEmails",
        "unreadEmails",
        "isReadOnly",
      ],
    });
    const boxes = ((result.list as Record<string, unknown>[] | undefined) ?? []).map(
      (raw) => mapMailbox(raw, accountId),
    );
    mailboxCache.set(accountId, boxes);
    return boxes;
  };

  const identitiesFor = async (accountId: string): Promise<MailIdentity[]> => {
    const cached = identityCache.get(accountId);
    if (cached) return cached;
    const current = await session();
    if (!current.capabilities?.[SUBMISSION_CAP]) return [];
    const result = await one(
      "Identity/get",
      { accountId, properties: ["id", "name", "email", "replyTo", "htmlSignature"] },
      [CORE_CAP, SUBMISSION_CAP],
    );
    const list: MailIdentity[] = ((result.list as Record<string, unknown>[] | undefined) ?? []).map(
      (raw) => ({
        id: String(raw.id),
        accountId,
        name: String(raw.name ?? raw.email ?? raw.id),
        email: String(raw.email ?? ""),
        signature: typeof raw.htmlSignature === "string" ? raw.htmlSignature : undefined,
      }),
    );
    identityCache.set(accountId, list);
    return list;
  };

  const attachmentUrl = async (
    current: JmapSession,
    accountId: string,
    raw: JmapBodyPart,
  ): Promise<string | undefined> => {
    const template = options.downloadUrl ?? current.downloadUrl;
    if (!template || !raw.blobId) return undefined;
    return replaceTemplate(template, {
      accountId,
      blobId: raw.blobId,
      name: raw.name ?? "attachment",
      type: raw.type ?? "application/octet-stream",
    });
  };

  const mapEmail = async (
    raw: JmapEmail,
    accountId: string,
    current: JmapSession,
  ): Promise<MailMessage> => {
    messageAccounts.set(raw.id, accountId);
    const values = raw.bodyValues ?? {};
    const htmlPartId = raw.htmlBody?.find((part) => part.partId)?.partId;
    const textPartId = raw.textBody?.find((part) => part.partId)?.partId;
    const htmlValue = htmlPartId ? values[htmlPartId]?.value : undefined;
    const textValue = textPartId ? values[textPartId]?.value : undefined;
    const keywords = raw.keywords ?? {};
    const extraKeywords = Object.keys(keywords).filter(
      (key) => !key.startsWith("$") && keywords[key],
    );
    const attachments: MailAttachment[] = [];
    for (const rawPart of raw.attachments ?? []) {
      const href = await attachmentUrl(current, accountId, rawPart);
      attachments.push({
        id: rawPart.blobId ?? `att-${attachments.length}`,
        blobId: rawPart.blobId ?? undefined,
        name: rawPart.name ?? "attachment",
        size: rawPart.size ?? undefined,
        mime: rawPart.type ?? undefined,
        href,
        cid: rawPart.cid?.replace(/^<|>$/g, ""),
        inline: rawPart.disposition === "inline",
        status: "done",
      });
    }
    return {
      id: raw.id,
      accountId,
      mailboxIds: Object.keys(raw.mailboxIds ?? {}).filter(
        (id) => raw.mailboxIds?.[id],
      ),
      threadId: raw.threadId,
      from: toMailAddresses(raw.from),
      to: toMailAddresses(raw.to),
      cc: toMailAddresses(raw.cc),
      bcc: toMailAddresses(raw.bcc),
      replyTo: toMailAddresses(raw.replyTo),
      subject: raw.subject ?? "",
      preview: raw.preview ?? undefined,
      bodyHtml: htmlValue ?? undefined,
      bodyText: textValue ?? htmlValue ?? undefined,
      sentAt: raw.sentAt ?? undefined,
      receivedAt: raw.receivedAt ?? raw.sentAt ?? undefined,
      flags: {
        read: Boolean(keywords.$seen),
        flagged: Boolean(keywords.$flagged),
        answered: Boolean(keywords.$answered),
        forwarded: Boolean(keywords.$forwarded),
        draft: Boolean(keywords.$draft),
        urgent: Boolean(keywords.$urgent),
      },
      keywords: extraKeywords.length ? extraKeywords : undefined,
      attachments: attachments.length ? attachments : undefined,
      inReplyTo: raw.inReplyTo?.[0],
      references: raw.references ?? undefined,
      size: raw.size,
    };
  };

  const mapQueryFilter = (query: MailListQuery): Record<string, unknown> => {
    const filter: Record<string, unknown> = {};
    if (query.mailboxId) filter.inMailbox = query.mailboxId;
    if (query.unreadOnly) filter.notKeyword = "$seen";
    if (query.flaggedOnly) filter.hasKeyword = "$flagged";
    if (query.hasAttachment) filter.hasAttachment = true;
    if (query.from) filter.from = query.from;
    if (query.to) filter.to = query.to;
    if (query.subject) filter.subject = query.subject;
    if (query.text) filter.text = query.text;
    if (query.after != null) {
      const time = new Date(query.after).getTime();
      if (!Number.isNaN(time)) filter.after = new Date(time).toISOString();
    }
    if (query.before != null) {
      const time = new Date(query.before).getTime();
      if (!Number.isNaN(time)) filter.before = new Date(time).toISOString();
    }
    return filter;
  };

  const emailProperties = [
    "id",
    "threadId",
    "mailboxIds",
    "keywords",
    "from",
    "to",
    "cc",
    "bcc",
    "replyTo",
    "subject",
    "sentAt",
    "receivedAt",
    "preview",
    "size",
    "inReplyTo",
    "references",
    "textBody",
    "htmlBody",
    "attachments",
  ];

  const createEmailBody = (
    normalized: ReturnType<typeof mailNormalizeDraft>,
    from: { name?: string; email: string },
    mailboxIds: Record<string, boolean>,
  ): Record<string, unknown> => {
    const bodyValues: Record<string, { value: string }> = {};
    const create: Record<string, unknown> = {
      mailboxIds,
      keywords: { $draft: true },
      from: [from],
      to: normalized.to,
      cc: normalized.cc,
      bcc: normalized.bcc,
      subject: normalized.subject,
    };
    const text = normalized.bodyText ?? mailPlainText(normalized.bodyHtml);
    if (normalized.bodyHtml) {
      create.htmlBody = [{ partId: "html", type: "text/html" }];
      bodyValues.html = { value: normalized.bodyHtml };
    }
    if (text || !normalized.bodyHtml) {
      create.textBody = [{ partId: "text", type: "text/plain" }];
      bodyValues.text = { value: text };
    }
    create.bodyValues = bodyValues;
    if (normalized.inReplyTo) create.inReplyTo = [normalized.inReplyTo];
    if (normalized.references?.length) create.references = normalized.references;
    const attachments = (normalized.attachments ?? [])
      .filter((attachment) => attachment.blobId)
      .map((attachment) => ({
        blobId: attachment.blobId,
        name: attachment.name,
        type: attachment.mime ?? "application/octet-stream",
        disposition: "attachment",
      }));
    if (attachments.length) create.attachments = attachments;
    return create;
  };

  const resolveIdentity = async (
    accountId: string,
    draft: ReturnType<typeof mailNormalizeDraft>,
  ): Promise<{ identityId?: string; from: { name?: string; email: string } }> => {
    const identities = await identitiesFor(accountId);
    const preferred =
      identities.find((identity) => identity.id === draft.identityId) ??
      identities.find(
        (identity) =>
          draft.from?.email &&
          identity.email.toLowerCase() === draft.from.email.toLowerCase(),
      ) ??
      identities[0];
    if (preferred) {
      return {
        identityId: preferred.id,
        from: { name: preferred.name, email: preferred.email },
      };
    }
    if (draft.from?.email) return { from: draft.from };
    throw new Error("No sender identity available for this account");
  };

  const accountForDraft = async (
    draft: ReturnType<typeof mailNormalizeDraft>,
  ): Promise<string> =>
    draft.accountId && draft.accountId !== "all"
      ? draft.accountId
      : defaultAccountId();

  const gateway: MailGateway = {
    capabilities,
    async listAccounts() {
      const current = await session();
      const entries = Object.entries(current.accounts ?? {}).filter(
        ([, account]) =>
          !account.accountCapabilities ||
          MAIL_CAP in account.accountCapabilities ||
          Object.keys(account.accountCapabilities).length === 0,
      );
      return Promise.all(
        entries.map(async ([id, account]) => {
          let identities: MailIdentity[] = [];
          try {
            identities = await identitiesFor(id);
          } catch {
            identities = [];
          }
          return {
            id,
            name: account.name || identities[0]?.email || id,
            email: identities[0]?.email,
            identities: identities.length ? identities : undefined,
          } satisfies MailAccount;
        }),
      );
    },
    async listMailboxes(accountId) {
      return (await mailboxesFor(accountId)).map((box) => ({ ...box }));
    },
    async listMessages(accountId, query = {}) {
      const current = await session();
      const target =
        accountId && accountId !== "all"
          ? accountId
          : query.accountId && query.accountId !== "all"
            ? query.accountId
            : await defaultAccountId();
      const limit = Math.max(1, query.limit ?? 50);
      const position = Math.max(0, Number.parseInt(query.cursor ?? "0", 10) || 0);
      const sortField =
        query.sort === "subject"
          ? "subject"
          : query.sort === "size"
            ? "size"
            : query.sort === "sender"
              ? "from"
              : "receivedAt";
      const direction = query.direction === "asc" ? "asc" : "desc";
      const queryResult = await one("Email/query", {
        accountId: target,
        filter: mapQueryFilter({ ...query, accountId: target }),
        sort: [{ property: sortField, direction }],
        position,
        limit,
        calculateTotal: true,
      });
      const ids = ((queryResult.ids as string[] | undefined) ?? []).filter(Boolean);
      const total =
        typeof queryResult.total === "number" ? queryResult.total : ids.length;
      if (!ids.length) {
        return { messages: [], total, nextCursor: null } satisfies MailMessagePage;
      }
      const getResult = await one("Email/get", {
        accountId: target,
        ids,
        properties: emailProperties,
        fetchTextBodyValues: true,
        fetchHTMLBodyValues: true,
        maxBodyValueBytes: MAX_BODY_BYTES,
      });
      const rawList = (getResult.list as JmapEmail[] | undefined) ?? [];
      const byId = new Map(rawList.map((raw) => [raw.id, raw]));
      const messages: MailMessage[] = [];
      for (const id of ids) {
        const raw = byId.get(id);
        if (!raw) continue;
        messages.push(await mapEmail(raw, target, current));
      }
      const next = position + ids.length < total ? String(position + ids.length) : null;
      return { messages, total, nextCursor: next };
    },
    async getMessage(accountId, messageId) {
      const current = await session();
      try {
        const result = await one("Email/get", {
          accountId,
          ids: [messageId],
          properties: emailProperties,
          fetchTextBodyValues: true,
          fetchHTMLBodyValues: true,
          maxBodyValueBytes: MAX_BODY_BYTES,
        });
        const raw = (result.list as JmapEmail[] | undefined)?.[0];
        return raw ? mapEmail(raw, accountId, current) : null;
      } catch {
        return null;
      }
    },
    async setFlags(messageIds, flags) {
      if (!messageIds.length) return;
      const groups = await groupAccounts(messageIds);
      for (const [accountId, ids] of groups) {
        const update: Record<string, Record<string, boolean | null>> = {};
        for (const id of ids) {
          const patch: Record<string, boolean | null> = {};
          for (const [flag, keyword] of Object.entries(flagKeyword) as Array<
            [keyof MailMessageFlags, string]
          >) {
            const value = flags[flag];
            if (value === undefined) continue;
            patch[`keywords/${keyword}`] = value ? true : null;
          }
          if (Object.keys(patch).length) update[id] = patch;
        }
        if (!Object.keys(update).length) continue;
        await one("Email/set", { accountId, update });
      }
    },
    async move(messageIds, toMailboxId, fromMailboxId) {
      if (!messageIds.length) return;
      const groups = await groupAccounts(messageIds);
      for (const [accountId, ids] of groups) {
        const update: Record<string, Record<string, unknown>> = {};
        for (const id of ids) {
          update[id] = fromMailboxId
            ? {
                [`mailboxIds/${fromMailboxId}`]: null,
                [`mailboxIds/${toMailboxId}`]: true,
              }
            : { mailboxIds: { [toMailboxId]: true } };
        }
        await one("Email/set", { accountId, update });
      }
    },
    async remove(messageIds, permanent = true) {
      if (!messageIds.length) return;
      const groups = await groupAccounts(messageIds);
      for (const [accountId, ids] of groups) {
        if (!permanent) {
          const boxes = await mailboxesFor(accountId);
          const trash = boxes.find((box) => box.role === "trash");
          if (trash) {
            const update: Record<string, { mailboxIds: Record<string, boolean> }> = {};
            for (const id of ids) update[id] = { mailboxIds: { [trash.id]: true } };
            await one("Email/set", { accountId, update });
            continue;
          }
        }
        await one("Email/set", { accountId, destroy: ids });
      }
    },
    async uploadAttachment(accountId, file) {
      const current = await session();
      if (!current.uploadUrl) throw new Error("JMAP server does not advertise uploadUrl");
      const url = replaceTemplate(current.uploadUrl, { accountId });
      const headers = await resolveHeaders(false);
      headers["content-type"] = file.type || "application/octet-stream";
      const response = await fetcher(url, {
        method: "POST",
        headers,
        credentials: withCredentials ? "include" : "same-origin",
        body: file,
      });
      if (!response.ok) {
        throw new Error(`JMAP upload failed (${response.status})`);
      }
      const data = (await response.json()) as {
        blobId?: string;
        type?: string;
        size?: number;
      };
      if (!data.blobId) throw new Error("JMAP upload returned no blobId");
      return {
        id: data.blobId,
        blobId: data.blobId,
        name: file.name,
        size: data.size ?? file.size,
        mime: data.type ?? file.type,
        status: "done",
      } satisfies MailAttachment;
    },
    async saveDraft(draft) {
      const normalized = mailNormalizeDraft(draft);
      const accountId = await accountForDraft(normalized);
      const { from } = await resolveIdentity(accountId, normalized);
      const boxes = await mailboxesFor(accountId);
      const draftsBox = boxes.find((box) => box.role === "drafts");
      if (!draftsBox) throw new Error("Account has no Drafts mailbox");
      const result = await one("Email/set", {
        accountId,
        create: {
          draft: createEmailBody(normalized, from, { [draftsBox.id]: true }),
        },
      });
      const created = (
        result.created as Record<string, { id?: string }> | undefined
      )?.draft;
      if (!created?.id) throw new Error("JMAP did not return the saved draft");
      if (normalized.id && normalized.id !== created.id) {
        try {
          await one("Email/set", { accountId, destroy: [normalized.id] });
        } catch {
          // The previous draft id may be local; keep the new draft.
        }
      }
      return { ...normalized, id: created.id };
    },
    async discardDraft(draftId) {
      const accountId = await accountFor(draftId);
      await one("Email/set", { accountId, destroy: [draftId] });
    },
    async send(draft): Promise<MailSendResult> {
      const normalized = mailNormalizeDraft(draft);
      const accountId = await accountForDraft(normalized);
      const { identityId, from } = await resolveIdentity(accountId, normalized);
      const boxes = await mailboxesFor(accountId);
      const draftsBox = boxes.find((box) => box.role === "drafts");
      const sentBox = boxes.find((box) => box.role === "sent");
      const mailbox =
        draftsBox ?? boxes.find((box) => box.role !== "trash") ?? boxes[0];
      if (!mailbox) throw new Error("Account has no mailbox to send from");
      let createdId = "";
      try {
        const createResult = await one("Email/set", {
          accountId,
          create: {
            message: createEmailBody(normalized, from, { [mailbox.id]: true }),
          },
        });
        createdId =
          (createResult.created as Record<string, { id?: string }> | undefined)
            ?.message?.id ?? "";
        if (!createdId) throw new Error("JMAP did not return the created email");
        if (!identityId) throw new Error("No JMAP submission identity available");
        const submissionResult = await one(
          "EmailSubmission/set",
          {
            accountId,
            create: {
              submission: {
                emailId: createdId,
                identityId,
                envelope: {
                  mailFrom: { email: from.email, parameters: null },
                  rcptTo: [
                    ...normalized.to,
                    ...normalized.cc,
                    ...normalized.bcc,
                  ].map((address) => ({ email: address.email, parameters: null })),
                },
              },
            },
          },
          [CORE_CAP, SUBMISSION_CAP],
        );
        const submissionId = (
          submissionResult.created as Record<string, { id?: string }> | undefined
        )?.submission?.id;
        const patch: Record<string, unknown> = {
          "keywords/$draft": null,
          "keywords/$seen": true,
        };
        if (sentBox) {
          patch[`mailboxIds/${mailbox.id}`] = null;
          patch[`mailboxIds/${sentBox.id}`] = true;
        }
        await one("Email/set", {
          accountId,
          update: { [createdId]: patch },
        });
        if (normalized.id && normalized.id !== createdId) {
          try {
            await one("Email/set", {
              accountId,
              destroy: [normalized.id],
            });
          } catch {
            // Old local draft id; ignore.
          }
        }
        return { messageId: createdId, submissionId };
      } catch (error) {
        if (createdId) {
          try {
            await one("Email/set", { accountId, destroy: [createdId] });
          } catch {
            // Best-effort cleanup.
          }
        }
        throw error;
      }
    },
    subscribe(accountId, onEvent) {
      if (typeof EventSource === "undefined") return () => {};
      let disposed = false;
      let source: EventSource | null = null;
      void session()
        .then((current) => {
          if (disposed || !current.eventSourceUrl) return;
          let url = replaceTemplate(current.eventSourceUrl, {
            accountId,
            types: "Email,Mailbox,Identity,EmailSubmission",
          });
          if (!/[?&]types=/.test(url)) {
            url += `${url.includes("?") ? "&" : "?"}types=Email,Mailbox,Identity,EmailSubmission`;
          }
          source = new EventSource(url, {
            withCredentials,
          });
          const onPush = (): void => {
            onEvent({ type: "mail:refresh", accountId });
          };
          source.addEventListener("message", onPush);
          source.addEventListener("state", onPush);
        })
        .catch(() => {
          // Push is optional; polling/refresh still works.
        });
      return () => {
        disposed = true;
        source?.close();
      };
    },
  };
  return gateway;
}

/** Convenience factory with common Stalwart defaults. */
export function createStalwartJmapGateway(
  baseUrl: string,
  options: JmapGatewayOptions = {},
): MailGateway {
  const origin = baseUrl.replace(/\/+$/, "");
  return createJmapGateway({
    ...options,
    sessionUrl: options.sessionUrl ?? `${origin}/.well-known/jmap`,
  });
}

export type { MailQuery };
