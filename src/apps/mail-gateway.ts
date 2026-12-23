import {
  mailMoveMessages,
  mailNormalizeDraft,
  mailPatchFlags,
  mailPlainText,
  mailRemoveMessages,
  mailSentMessageFromDraft,
  queryMailMessages,
} from "./mail-model.ts";
import type {
  MailAccount,
  MailAttachment,
  MailClientEvent,
  MailDraft,
  MailIdentity,
  MailMailbox,
  MailMessage,
  MailMessageFlags,
  MailQuery,
} from "./mail-model.ts";

/** Server capabilities advertised by a gateway. */
export type { MailCapabilities } from "./mail-model.ts";

export interface MailMessagePage {
  messages: MailMessage[];
  total?: number;
  /** Opaque cursor for the next page; null/undefined when exhausted. */
  nextCursor?: string | null;
}

export interface MailListQuery extends MailQuery {
  limit?: number;
  cursor?: string;
}

export interface MailSendResult {
  /** Server-assigned id of the submitted message. */
  messageId?: string;
  /** The message as stored in Sent, when the server returns it. */
  message?: MailMessage;
  submissionId?: string;
}

/**
 * Transport contract for `Mail`. Implementations live outside the UI:
 * `createJmapGateway` talks JMAP directly over HTTPS (Stalwart, Cyrus, …);
 * `createImapBridgeGateway` talks to an IMAP→REST bridge because browsers
 * cannot open raw IMAP sockets. `createMemoryMailGateway` is a local fixture.
 */
export interface MailGateway {
  /** Capabilities, filled synchronously when known or once the session loads. */
  capabilities: import("./mail-model.ts").MailCapabilities;
  listAccounts(): Promise<MailAccount[]>;
  listMailboxes(accountId: string): Promise<MailMailbox[]>;
  listMessages(accountId: string, query?: MailListQuery): Promise<MailMessagePage>;
  getMessage?(accountId: string, messageId: string): Promise<MailMessage | null>;
  setFlags(messageIds: string[], flags: Partial<MailMessageFlags>): Promise<void>;
  move(messageIds: string[], toMailboxId: string, fromMailboxId?: string): Promise<void>;
  remove(messageIds: string[], permanent?: boolean): Promise<void>;
  send(draft: MailDraft): Promise<MailSendResult | MailMessage>;
  saveDraft(draft: MailDraft): Promise<MailDraft>;
  discardDraft?(draftId: string): Promise<void>;
  uploadAttachment?(accountId: string, file: File): Promise<MailAttachment>;
  /** Subscribe to server changes. Returns an unsubscribe function. */
  subscribe?(accountId: string, onEvent: (event: MailClientEvent) => void): () => void;
}

export type MailGatewayCapabilities = import("./mail-model.ts").MailCapabilities;

/** Sensible defaults for gateways that do not advertise every capability. */
export function resolveMailCapabilities(
  partial: Partial<MailGatewayCapabilities> = {},
): MailGatewayCapabilities {
  return {
    threads: true,
    multipleMailboxes: true,
    keywords: true,
    push: false,
    fullTextSearch: false,
    drafts: true,
    submission: true,
    sieve: false,
    quota: false,
    ...partial,
  };
}

export interface MemoryMailGatewaySeed {
  accounts: MailAccount[];
  mailboxes: MailMailbox[];
  messages?: MailMessage[];
  identities?: MailIdentity[];
  capabilities?: Partial<MailGatewayCapabilities>;
}

export interface MemoryMailGatewayOptions extends MemoryMailGatewaySeed {
  /** Artificial latency in ms (default 0). Useful for spinner/skeleton demos. */
  latencyMs?: number;
  /** Local side-channel for events, e.g. to update a Mail `onEvent` handler. */
  onEvent?: (event: MailClientEvent) => void;
}

export interface MemoryMailGateway extends MailGateway {
  /** Current messages (live array; do not mutate directly). */
  readonly messages: MailMessage[];
  /** Dispatch an external incoming message, as a push server would. */
  deliver(message: Omit<MailMessage, "mailboxIds" | "flags"> & {
    mailboxIds?: string[];
    flags?: Partial<MailMessageFlags>;
  }): MailMessage;
  /** Subscribe to locally emitted events. */
  onEvent(listener: (event: MailClientEvent) => void): () => void;
}

let memoryDraftCounter = 0;

/**
 * In-memory gateway for demos, tests and offline prototypes. Implements the
 * same contract as real JMAP / IMAP-bridge gateways including pagination,
 * filtering, flags, moves, drafts and submission.
 */
export function createMemoryMailGateway(options: MemoryMailGatewayOptions): MemoryMailGateway {
  const latency = Math.max(0, options.latencyMs ?? 0);
  const wait = <T>(value: T): Promise<T> =>
    latency > 0 ? new Promise((resolve) => setTimeout(() => resolve(value), latency)) : Promise.resolve(value);

  let messages: MailMessage[] = (options.messages ?? []).map((message) => ({
    ...message,
    mailboxIds: [...message.mailboxIds],
    flags: { ...message.flags },
    attachments: message.attachments?.map((a) => ({ ...a })),
  }));
  const identities: MailIdentity[] = options.identities ?? [];
  const listeners = new Set<(event: MailClientEvent) => void>();
  const pushListeners = new Set<(event: MailClientEvent) => void>();
  if (options.onEvent) listeners.add(options.onEvent);
  const capabilities = resolveMailCapabilities({
    push: true,
    fullTextSearch: true,
    drafts: true,
    submission: true,
    ...options.capabilities,
  });

  const emit = (event: MailClientEvent): void => {
    for (const listener of [...listeners]) listener(event);
  };

  const gateway: MemoryMailGateway = {
    capabilities,
    get messages() {
      return messages;
    },
    onEvent(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    listAccounts() {
      return wait(options.accounts.map((a) => ({ ...a })));
    },
    listMailboxes(accountId) {
      return wait(
        options.mailboxes
          .filter((box) => box.accountId === accountId)
          .map((box) => ({ ...box })),
      );
    },
    listMessages(accountId, query = {}) {
      const limit = Math.max(1, query.limit ?? 50);
      const offset = Math.max(0, Number.parseInt(query.cursor ?? "0", 10) || 0);
      const all = queryMailMessages(
        messages.filter((m) => m.accountId === accountId),
        { ...query, accountId },
      );
      const page = all.slice(offset, offset + limit);
      const next = offset + page.length < all.length ? String(offset + page.length) : null;
      return wait({
        messages: page.map((m) => ({ ...m, mailboxIds: [...m.mailboxIds], flags: { ...m.flags } })),
        total: all.length,
        nextCursor: next,
      });
    },
    getMessage(_accountId, messageId) {
      return wait(messages.find((m) => m.id === messageId) ?? null);
    },
    setFlags(messageIds, flags) {
      messages = mailPatchFlags(messages, messageIds, flags);
      emit({ type: "mail:set-flags", messageIds: [...messageIds], flags });
      return wait(undefined);
    },
    move(messageIds, toMailboxId, fromMailboxId) {
      messages = mailMoveMessages(messages, messageIds, toMailboxId, fromMailboxId);
      emit({ type: "mail:move", messageIds: [...messageIds], mailboxId: toMailboxId, fromMailboxId });
      return wait(undefined);
    },
    remove(messageIds, permanent = true) {
      if (permanent) {
        messages = mailRemoveMessages(messages, messageIds);
      } else {
        const rest: string[] = [];
        const groups = new Map<string, { trashId: string; ids: string[] }>();
        for (const id of messageIds) {
          const message = messages.find((m) => m.id === id);
          const trash = options.mailboxes.find(
            (box) => box.accountId === message?.accountId && box.role === "trash",
          );
          if (message && trash) {
            const group = groups.get(trash.id) ?? { trashId: trash.id, ids: [] };
            group.ids.push(id);
            groups.set(trash.id, group);
          } else {
            rest.push(id);
          }
        }
        for (const group of groups.values()) {
          messages = mailMoveMessages(messages, group.ids, group.trashId);
        }
        if (rest.length) messages = mailRemoveMessages(messages, rest);
      }
      emit({ type: "mail:delete", messageIds: [...messageIds], permanent });
      return wait(undefined);
    },
    saveDraft(draft) {
      const normalized = mailNormalizeDraft(draft);
      const accountId = normalized.accountId;
      const draftsBox = options.mailboxes.find(
        (box) => box.accountId === accountId && box.role === "drafts",
      );
      const identity =
        identities.find((i) => i.id === normalized.identityId && i.accountId === accountId) ??
        identities.find((i) => i.accountId === accountId);
      const from =
        normalized.from ??
        (identity ? { name: identity.name, email: identity.email } : undefined);
      const id = normalized.id ?? `mem-draft-${Date.now()}-${++memoryDraftCounter}`;
      const bodyText = normalized.bodyText ?? mailPlainText(normalized.bodyHtml);
      const message: MailMessage = {
        id,
        accountId,
        mailboxIds: draftsBox ? [draftsBox.id] : [],
        threadId: normalized.references?.[0] ?? normalized.inReplyTo ?? id,
        from: from ? [from] : [],
        to: normalized.to,
        cc: normalized.cc,
        bcc: normalized.bcc,
        subject: normalized.subject,
        preview: bodyText,
        bodyHtml: normalized.bodyHtml,
        bodyText,
        receivedAt: new Date(),
        flags: { read: true, flagged: false, answered: false, forwarded: false, draft: true },
        attachments: normalized.attachments,
        inReplyTo: normalized.inReplyTo,
        references: normalized.references,
      };
      const exists = messages.some((m) => m.id === id);
      messages = exists
        ? messages.map((m) => (m.id === id ? message : m))
        : [message, ...messages];
      emit({ type: "mail:save-draft", draft: { ...normalized, id } });
      return wait({ ...normalized, id });
    },
    discardDraft(draftId) {
      messages = mailRemoveMessages(messages, [draftId]);
      emit({ type: "mail:discard-draft", draftId });
      return wait(undefined);
    },
    send(draft) {
      const normalized = mailNormalizeDraft(draft);
      const accountId = normalized.accountId;
      const identity =
        identities.find((i) => i.id === normalized.identityId && i.accountId === accountId) ??
        identities.find((i) => i.accountId === accountId);
      const from =
        normalized.from ??
        (identity ? { name: identity.name, email: identity.email } : undefined);
      if (!normalized.from && from) normalized.from = from;
      if (normalized.id) messages = mailRemoveMessages(messages, [normalized.id]);
      const sentBox = options.mailboxes.find(
        (box) => box.accountId === accountId && box.role === "sent",
      );
      const sent = mailSentMessageFromDraft(
        normalized,
        `mem-sent-${Date.now()}-${++memoryDraftCounter}`,
        sentBox?.id ?? "",
        identity,
      );
      messages = [sent, ...messages];
      emit({ type: "mail:send", draft: normalized });
      return wait({ messageId: sent.id, message: sent, submissionId: `${sent.id}-sub` });
    },
    uploadAttachment(_accountId, file) {
      const href =
        typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(file)
          : undefined;
      const attachment: MailAttachment = {
        id: `mem-att-${Date.now()}-${++memoryDraftCounter}`,
        name: file.name,
        size: file.size,
        mime: file.type,
        href,
        status: "done",
      };
      return wait(attachment);
    },
    subscribe(_accountId, onEvent) {
      pushListeners.add(onEvent);
      return () => pushListeners.delete(onEvent);
    },
    deliver(input) {
      const box =
        options.mailboxes.find(
          (b) => b.accountId === input.accountId && b.role === "inbox",
        ) ?? options.mailboxes.find((b) => b.accountId === input.accountId);
      const message: MailMessage = {
        ...input,
        mailboxIds: input.mailboxIds ?? (box ? [box.id] : []),
        flags: {
          read: false,
          flagged: false,
          answered: false,
          forwarded: false,
          draft: false,
          ...input.flags,
        },
      };
      messages = [message, ...messages];
      const refresh: MailClientEvent = { type: "mail:refresh", accountId: input.accountId };
      emit(refresh);
      for (const listener of [...pushListeners]) listener(refresh);
      return message;
    },
  };
  return gateway;
}
