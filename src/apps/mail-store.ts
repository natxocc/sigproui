import { signal } from "ignajs";
import type {
  MailAccount,
  MailAttachment,
  MailClientEvent,
  MailDraft,
  MailMailbox,
  MailMessage,
  MailMessageFlags,
} from "./mail-model.ts";
import {
  mailMessageMatchesQuery,
  mailMoveMessages,
  mailPatchFlags,
  mailRemoveMessages,
} from "./mail-model.ts";
import type {
  MailGateway,
  MailGatewayCapabilities,
  MailListQuery,
  MailSendResult,
} from "./mail-gateway.ts";

export interface MailStoreOptions {
  /** Initial account id; defaults to the first account. */
  accountId?: string | null;
  /** Initial mailbox id; defaults to the account inbox. */
  mailboxId?: string | null;
  /** Initial filter/sort. */
  query?: MailListQuery;
  /** Page size passed to the gateway (default 50). */
  pageSize?: number;
  /** Load accounts/mailboxes/messages immediately (default true). */
  autoLoad?: boolean;
  /** Subscribe to gateway push events for the active account (default true). */
  autoSubscribe?: boolean;
  /** Called for every remote push event received from the gateway. */
  onEvent?: (event: MailClientEvent) => void;
  /** Called for failed store operations. */
  onError?: (error: Error) => void;
}

export interface MailStore {
  readonly capabilities: MailGatewayCapabilities;
  accounts(): MailAccount[];
  mailboxes(): MailMailbox[];
  messages(): MailMessage[];
  accountId(): string | null;
  mailboxId(): string | null;
  query(): MailListQuery;
  loading(): boolean;
  loadingMore(): boolean;
  error(): string | null;
  cursor(): string | null;
  hasMore(): boolean;
  init(): Promise<void>;
  selectAccount(id: string | null): Promise<void>;
  selectMailbox(id: string | null): Promise<void>;
  setQuery(patch: Partial<MailListQuery>): Promise<void>;
  refresh(): Promise<void>;
  loadMore(): Promise<void>;
  setFlags(ids: string[], flags: Partial<MailMessageFlags>): Promise<void>;
  move(ids: string[], toMailboxId: string, fromMailboxId?: string): Promise<void>;
  remove(ids: string[], permanent?: boolean): Promise<void>;
  send(draft: MailDraft): Promise<MailSendResult>;
  saveDraft(draft: MailDraft): Promise<MailDraft>;
  discardDraft(draftId: string): Promise<void>;
  uploadAttachment(accountId: string, file: File): Promise<MailAttachment>;
  /** Apply an event emitted by `Mail` (or a host action) to gateway + signals. */
  applyClientEvent(event: MailClientEvent): Promise<void>;
  dispose(): void;
}

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/**
 * Reactive store for `Mail`. Loads accounts/mailboxes/messages through a
 * `MailGateway`, paginates, applies optimistic edits and subscribes to push
 * events. Use its getters as controlled props on `Mail` and forward
 * `Mail`'s `onEvent` to `applyClientEvent`:
 *
 *   const store = createMailStore(gateway);
 *   Mail({
 *     accounts: () => store.accounts(),
 *     mailboxes: () => store.mailboxes(),
 *     messages: () => store.messages(),
 *     selectedAccountId: () => store.accountId(),
 *     selectedMailboxId: () => store.mailboxId(),
 *     onEvent: (event) => store.applyClientEvent(event),
 *   })
 */
export function createMailStore(
  gateway: MailGateway,
  options: MailStoreOptions = {},
): MailStore {
  const pageSize = Math.max(1, options.pageSize ?? 50);

  const accounts = signal<MailAccount[]>([]);
  const mailboxes = signal<MailMailbox[]>([]);
  const messages = signal<MailMessage[]>([]);
  const accountId = signal<string | null>(options.accountId ?? null);
  const mailboxId = signal<string | null>(options.mailboxId ?? null);
  const queryState = signal<MailListQuery>({ ...(options.query ?? {}) });
  const loading = signal(false);
  const loadingMore = signal(false);
  const error = signal<string | null>(null);
  const cursor = signal<string | null>(null);
  const hasMore = signal(false);

  let disposed = false;
  let initPromise: Promise<void> | null = null;
  let unsubscribePush: (() => void) | null = null;
  let reloadToken = 0;

  const reportError = (cause: unknown): void => {
    const err = toError(cause);
    error(err.message);
    options.onError?.(err);
  };

  const effectiveQuery = (): MailListQuery => {
    const { accountId: _account, mailboxId: _mailbox, ...rest } = queryState();
    return {
      ...rest,
      mailboxId: mailboxId() ?? undefined,
    };
  };

  const loadMailboxes = async (targetAccountId: string | null): Promise<void> => {
    if (!targetAccountId) {
      mailboxes([]);
      return;
    }
    const list = await gateway.listMailboxes(targetAccountId);
    if (disposed) return;
    mailboxes(list);
    const current = mailboxId();
    if (!current || !list.some((box) => box.id === current)) {
      const preferred =
        list.find((box) => box.role === "inbox") ??
        list.find((box) => box.role !== "trash") ??
        list[0];
      mailboxId(preferred?.id ?? null);
    }
  };

  const reload = async (append = false): Promise<void> => {
    const targetAccount = accountId() ?? accounts()[0]?.id ?? null;
    if (!targetAccount) {
      messages([]);
      hasMore(false);
      cursor(null);
      return;
    }
    const requestId = ++reloadToken;
    if (append) loadingMore(true);
    else loading(true);
    try {
      const page = await gateway.listMessages(
        targetAccount,
        append
          ? { ...effectiveQuery(), limit: pageSize, cursor: cursor() ?? undefined }
          : { ...effectiveQuery(), limit: pageSize },
      );
      if (disposed || requestId !== reloadToken) return;
      if (append) {
        const seen = new Set(messages().map((message) => message.id));
        messages([...messages(), ...page.messages.filter((m) => !seen.has(m.id))]);
      } else {
        messages(page.messages);
      }
      cursor(page.nextCursor ?? null);
      hasMore(Boolean(page.nextCursor));
      error(null);
    } catch (cause) {
      if (requestId === reloadToken) reportError(cause);
    } finally {
      if (requestId === reloadToken) {
        loading(false);
        loadingMore(false);
      }
    }
  };

  const subscribeAccount = (targetAccountId: string | null): void => {
    unsubscribePush?.();
    unsubscribePush = null;
    if (disposed || options.autoSubscribe === false || !targetAccountId || !gateway.subscribe) {
      return;
    }
    unsubscribePush = gateway.subscribe(targetAccountId, (event) => {
      if (disposed) return;
      options.onEvent?.(event);
      if (event.type === "mail:refresh") void reload(false);
      else if (event.type === "mail:search" || event.type === "mail:select-mailbox") {
        void store.applyClientEvent(event);
      } else {
        // Server-side mutations are already applied; reload the active view.
        void reload(false);
      }
    });
  };

  const store: MailStore = {
    get capabilities() {
      return gateway.capabilities;
    },
    accounts: () => accounts(),
    mailboxes: () => mailboxes(),
    messages: () => messages(),
    accountId: () => accountId(),
    mailboxId: () => mailboxId(),
    query: () => effectiveQuery(),
    loading: () => loading(),
    loadingMore: () => loadingMore(),
    error: () => error(),
    cursor: () => cursor(),
    hasMore: () => hasMore(),
    init() {
      if (!initPromise) {
        initPromise = (async () => {
          try {
            const list = await gateway.listAccounts();
            if (disposed) return;
            accounts(list);
            let selected = accountId();
            if (!selected || !list.some((account) => account.id === selected)) {
              selected = options.accountId && list.some((a) => a.id === options.accountId)
                ? options.accountId
                : list[0]?.id ?? null;
              accountId(selected);
            }
            await loadMailboxes(selected);
            subscribeAccount(selected);
            await reload(false);
          } catch (cause) {
            reportError(cause);
          }
        })();
      }
      return initPromise;
    },
    async selectAccount(id) {
      accountId(id);
      try {
        await loadMailboxes(id);
        subscribeAccount(id);
        await reload(false);
      } catch (cause) {
        reportError(cause);
      }
    },
    async selectMailbox(id) {
      mailboxId(id);
      try {
        await reload(false);
      } catch (cause) {
        reportError(cause);
      }
    },
    async setQuery(patch) {
      const { accountId: _account, mailboxId: nextMailbox, ...rest } = patch;
      queryState({ ...queryState(), ...rest });
      if (nextMailbox !== undefined && nextMailbox !== mailboxId()) {
        mailboxId(nextMailbox ?? null);
      }
      await reload(false);
    },
    async refresh() {
      try {
        const list = await gateway.listAccounts();
        if (!disposed) accounts(list);
        await loadMailboxes(accountId());
        await reload(false);
      } catch (cause) {
        reportError(cause);
      }
    },
    async loadMore() {
      if (loading() || loadingMore() || !hasMore()) return;
      await reload(true);
    },
    async setFlags(ids, flags) {
      if (!ids.length) return;
      messages(mailPatchFlags(messages(), ids, flags));
      try {
        await gateway.setFlags(ids, flags);
        error(null);
      } catch (cause) {
        reportError(cause);
        await reload(false);
      }
    },
    async move(ids, toMailboxId, fromMailboxId) {
      if (!ids.length) return;
      try {
        await gateway.move(ids, toMailboxId, fromMailboxId);
        const currentBox = mailboxId();
        let next = mailMoveMessages(messages(), ids, toMailboxId, fromMailboxId);
        if (currentBox) {
          next = next.filter((message) => message.mailboxIds.includes(currentBox));
        } else {
          next = next.filter((message) =>
            mailMessageMatchesQuery(message, effectiveQuery()),
          );
        }
        messages(next);
        error(null);
      } catch (cause) {
        reportError(cause);
      }
    },
    async remove(ids, permanent = true) {
      if (!ids.length) return;
      try {
        await gateway.remove(ids, permanent);
        messages(mailRemoveMessages(messages(), ids));
        error(null);
      } catch (cause) {
        reportError(cause);
      }
    },
    async send(draft) {
      try {
        const result = await gateway.send(draft);
        if (disposed) return result as MailSendResult;
        if (result && typeof result === "object" && "id" in result && "subject" in result) {
          const message = result as MailMessage;
          return { messageId: message.id, message };
        }
        await reload(false);
        return result as MailSendResult;
      } catch (cause) {
        reportError(cause);
        throw cause;
      }
    },
    async saveDraft(draft) {
      try {
        const saved = await gateway.saveDraft(draft);
        if (!disposed) {
          const exists = messages().some((message) => message.id === saved.id);
          if (!exists) await reload(false);
        }
        return saved;
      } catch (cause) {
        reportError(cause);
        throw cause;
      }
    },
    async discardDraft(draftId) {
      try {
        if (gateway.discardDraft) await gateway.discardDraft(draftId);
        else await gateway.remove([draftId], true);
        if (!disposed) {
          messages(mailRemoveMessages(messages(), [draftId]));
        }
      } catch (cause) {
        reportError(cause);
      }
    },
    async uploadAttachment(targetAccountId, file) {
      if (!gateway.uploadAttachment) {
        const href =
          typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
            ? URL.createObjectURL(file)
            : undefined;
        return {
          id: `local-${Date.now()}`,
          name: file.name,
          size: file.size,
          mime: file.type,
          href,
          status: "done",
        };
      }
      return gateway.uploadAttachment(targetAccountId, file);
    },
    async applyClientEvent(event) {
      if (disposed) return;
      switch (event.type) {
        case "mail:set-flags":
          await store.setFlags(event.messageIds, event.flags);
          break;
        case "mail:move":
          await store.move(event.messageIds, event.mailboxId, event.fromMailboxId);
          break;
        case "mail:delete": {
          if (event.permanent) {
            await store.remove(event.messageIds, true);
            break;
          }
          const account = accountId();
          const trash = mailboxes().find(
            (box) => box.accountId === account && box.role === "trash",
          );
          if (trash) await store.move(event.messageIds, trash.id, mailboxId() ?? undefined);
          else await store.remove(event.messageIds, true);
          break;
        }
        case "mail:archive": {
          const account = accountId();
          const archive = mailboxes().find(
            (box) => box.accountId === account && box.role === "archive",
          );
          if (archive) await store.move(event.messageIds, archive.id, mailboxId() ?? undefined);
          else await store.remove(event.messageIds, true);
          break;
        }
        case "mail:send":
          try {
            await store.send(event.draft);
          } catch {
            // Error already surfaced through onError.
          }
          break;
        case "mail:save-draft":
          try {
            await store.saveDraft(event.draft);
          } catch {
            // Error already surfaced through onError.
          }
          break;
        case "mail:discard-draft":
          if (event.draftId) await store.discardDraft(event.draftId);
          else await reload(false);
          break;
        case "mail:select-mailbox":
          if (event.accountId && event.accountId !== accountId()) {
            await store.selectAccount(event.accountId);
          }
          await store.selectMailbox(event.mailboxId);
          break;
        case "mail:search": {
          // A search event carries the full query snapshot: clear filters the
          // new query omits (e.g. an empty search after a previous one).
          const cleared: Partial<MailListQuery> = {
            text: undefined,
            from: undefined,
            to: undefined,
            subject: undefined,
            unreadOnly: undefined,
            flaggedOnly: undefined,
            hasAttachment: undefined,
            after: undefined,
            before: undefined,
          };
          await store.setQuery({ ...cleared, ...event.query });
          break;
        }
        case "mail:refresh":
          await reload(false);
          break;
      }
    },
    dispose() {
      disposed = true;
      unsubscribePush?.();
      unsubscribePush = null;
    },
  };

  if (options.autoLoad !== false) {
    void store.init();
  }
  return store;
}
