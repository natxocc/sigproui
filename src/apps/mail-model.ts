import { fold } from "../core/text.ts";
import { sameDay } from "../core/dates.ts";
import type { FileItem } from "../components/_file-chip.ts";

/* ------------------------------------------------------------------ types */

/** Date values accepted by the mail model (Date, ISO string or timestamp). */
export type MailDate = Date | string | number;

export interface MailAddress {
  name?: string;
  email: string;
}

export type MailFolderRole =
  | "inbox"
  | "drafts"
  | "sent"
  | "archive"
  | "junk"
  | "trash"
  | "outbox"
  | "custom";

export interface MailIdentity {
  id: string;
  accountId: string;
  name: string;
  email: string;
  replyTo?: MailAddress;
  /** HTML signature appended to new messages and replies. */
  signature?: string;
}

export interface MailAccount {
  id: string;
  name: string;
  email?: string;
  color?: string;
  avatar?: string;
  identities?: MailIdentity[];
}

export interface MailMailbox {
  id: string;
  accountId: string;
  name: string;
  role: MailFolderRole;
  parentId?: string;
  color?: string;
  unreadCount?: number;
  totalCount?: number;
  sortOrder?: number;
  shared?: boolean;
  readOnly?: boolean;
}

export interface MailAttachment extends FileItem {
  id?: string;
  /** Content id used by inline `cid:` images. */
  cid?: string;
  inline?: boolean;
  /** Server blob identifier (JMAP blobId, IMAP bridge attachment id). */
  blobId?: string;
  /** Gateway-specific metadata kept opaque by the UI. */
  data?: unknown;
}

export interface MailMessageFlags {
  read: boolean;
  flagged: boolean;
  answered: boolean;
  forwarded: boolean;
  draft: boolean;
  urgent?: boolean;
}

export interface MailMessage {
  id: string;
  accountId: string;
  mailboxIds: string[];
  /** Conversation/thread id. Falls back to references when absent. */
  threadId?: string;
  from: MailAddress[];
  to: MailAddress[];
  cc?: MailAddress[];
  bcc?: MailAddress[];
  replyTo?: MailAddress[];
  subject: string;
  /** Short plain-text preview shown in lists. */
  preview?: string;
  bodyHtml?: string;
  bodyText?: string;
  sentAt?: MailDate;
  receivedAt?: MailDate;
  flags: MailMessageFlags;
  keywords?: string[];
  attachments?: MailAttachment[];
  inReplyTo?: string;
  references?: string[];
  size?: number;
  /** Server-side extras kept untouched by the UI. */
  data?: unknown;
}

export interface MailDraft {
  /** Existing draft message id when editing. */
  id?: string;
  accountId: string;
  identityId?: string;
  from?: MailAddress;
  to: MailAddress[];
  cc: MailAddress[];
  bcc: MailAddress[];
  subject: string;
  bodyHtml?: string;
  bodyText?: string;
  attachments?: MailAttachment[];
  inReplyTo?: string;
  references?: string[];
  /** Message being replied to/forwarded (for threading and discard). */
  replyToMessageId?: string;
}

export type MailSortField = "date" | "sender" | "subject" | "size";

export interface MailQuery {
  accountId?: string | "all";
  mailboxId?: string;
  text?: string;
  from?: string;
  to?: string;
  subject?: string;
  unreadOnly?: boolean;
  flaggedOnly?: boolean;
  hasAttachment?: boolean;
  after?: MailDate;
  before?: MailDate;
  sort?: MailSortField;
  direction?: "asc" | "desc";
}

export type MailView = "all" | "unread" | "flagged" | "attachments";

export type MailClientEvent =
  | { type: "mail:send"; draft: MailDraft }
  | { type: "mail:save-draft"; draft: MailDraft }
  | { type: "mail:discard-draft"; draftId?: string; replyToMessageId?: string }
  | {
      type: "mail:set-flags";
      messageIds: string[];
      flags: Partial<MailMessageFlags>;
    }
  | {
      type: "mail:move";
      messageIds: string[];
      mailboxId: string;
      fromMailboxId?: string;
    }
  | { type: "mail:delete"; messageIds: string[]; permanent?: boolean }
  | { type: "mail:archive"; messageIds: string[] }
  | { type: "mail:select-mailbox"; accountId: string; mailboxId: string }
  | { type: "mail:search"; query: MailQuery }
  | { type: "mail:refresh"; accountId?: string; mailboxId?: string };

export interface MailCapabilities {
  /** Server groups messages into threads (JMAP). When false, the client groups by references. */
  threads: boolean;
  /** Mailboxes can contain a message at the same time (JMAP mailboxIds). */
  multipleMailboxes: boolean;
  keywords: boolean;
  push: boolean;
  fullTextSearch: boolean;
  drafts: boolean;
  submission: boolean;
  /** Server-side filters (Sieve). */
  sieve: boolean;
  quota: boolean;
  maxAttachmentSize?: number;
  maxRecipients?: number;
}

/* ------------------------------------------------------- date & address -- */

export function mailTime(value?: MailDate): number {
  if (value == null) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function mailDate(value?: MailDate): Date {
  return new Date(mailTime(value));
}

export function mailMessageDate(message: MailMessage): number {
  return mailTime(message.receivedAt ?? message.sentAt);
}

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

/** True when the string is a plain, valid email address. */
export function isMailAddress(value: string): boolean {
  const v = value.trim();
  return v.length <= 320 && EMAIL_RE.test(v);
}

/** Parse `Name <email>` or a bare email. Returns null when invalid. */
export function parseMailAddress(input: string): MailAddress | null {
  const raw = input.trim();
  if (!raw) return null;
  const angle = raw.match(/^(.*)<([^<>]+)>\s*$/);
  if (angle) {
    const email = angle[2]!.trim();
    if (!isMailAddress(email)) return null;
    let name = angle[1]!.trim();
    if ((name.startsWith('"') && name.endsWith('"')) || (name.startsWith("'") && name.endsWith("'"))) {
      name = name.slice(1, -1);
    }
    return { email, ...(name ? { name } : {}) };
  }
  if (!isMailAddress(raw)) return null;
  return { email: raw };
}

/** Split a comma/semicolon list into addresses, respecting quotes and angle brackets. */
export function parseMailAddressList(input: string): MailAddress[] {
  const out: MailAddress[] = [];
  let current = "";
  let quoted = false;
  let angle = 0;
  const push = (): void => {
    const parsed = parseMailAddress(current);
    if (parsed) out.push(parsed);
    current = "";
  };
  for (const ch of input) {
    if (ch === '"') quoted = !quoted;
    if (!quoted) {
      if (ch === "<") angle += 1;
      else if (ch === ">" && angle > 0) angle -= 1;
      else if ((ch === "," || ch === ";") && angle === 0) {
        push();
        continue;
      }
    }
    current += ch;
  }
  push();
  return out;
}

export function mailAddressLabel(address: MailAddress): string {
  return address.name?.trim() || address.email;
}

/** Format as `Name <email>` with the display name quoted when needed. */
export function formatMailAddress(address: MailAddress): string {
  const name = address.name?.trim();
  if (!name) return address.email;
  const needsQuote = /[",;<>()@\\]/.test(name);
  const safeName = needsQuote ? `"${name.replace(/"/g, '\\"')}"` : name;
  return `${safeName} <${address.email}>`;
}

export function formatMailAddressList(addresses: MailAddress[] | undefined): string {
  return (addresses ?? []).map(formatMailAddress).join(", ");
}

export function mailAddressKey(address: MailAddress): string {
  return address.email.trim().toLowerCase();
}

/** Remove duplicates (case-insensitive email) keeping the first occurrence. */
export function uniqueMailAddresses(addresses: MailAddress[]): MailAddress[] {
  const seen = new Set<string>();
  const out: MailAddress[] = [];
  for (const address of addresses) {
    const key = mailAddressKey(address);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(address);
  }
  return out;
}

/* ----------------------------------------------------------- formatting -- */

const REPLY_PREFIX = /^\s*(re|aw|sv)\s*:\s*/i;
const FORWARD_PREFIX = /^\s*(fwd?|rv|tr)\s*:\s*/i;

export function mailReplySubject(subject: string): string {
  const base = subject.trim();
  return REPLY_PREFIX.test(base) ? base : `Re: ${base}`;
}

export function mailForwardSubject(subject: string): string {
  const base = subject.trim();
  return FORWARD_PREFIX.test(base) ? base : `Fwd: ${base}`;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Strip tags and collapse whitespace from an HTML snippet. */
export function mailPlainText(html: string | undefined): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** One-line preview for the message list. */
export function mailMessagePreview(message: MailMessage, max = 120): string {
  const raw = message.preview ?? message.bodyText ?? mailPlainText(message.bodyHtml);
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function mailSenderName(message: MailMessage): string {
  const from = message.from[0];
  return from ? mailAddressLabel(from) : "(unknown)";
}

export function mailMessageDateLabel(message: MailMessage): string {
  const date = new Date(mailMessageDate(message));
  return date.toLocaleString();
}

/* --------------------------------------------------------------- drafts -- */

export function mailNewDraft(
  accountId: string,
  identity?: MailIdentity,
): MailDraft {
  return {
    accountId,
    identityId: identity?.id,
    from: identity ? { name: identity.name, email: identity.email } : undefined,
    to: [],
    cc: [],
    bcc: [],
    subject: "",
    bodyHtml: identity?.signature ? `<p></p>${identity.signature}` : "",
    attachments: [],
  };
}

export function mailQuoteHtml(message: MailMessage): string {
  const when = mailMessageDate(message)
    ? new Date(mailMessageDate(message)).toLocaleString()
    : "";
  const header = `On ${when}, ${escapeHtml(mailSenderName(message))} wrote:`;
  const body = message.bodyHtml ?? (message.bodyText ? `<pre>${escapeHtml(message.bodyText)}</pre>` : "");
  return `<blockquote><p>${header}</p>${body}</blockquote>`;
}

/** Forwarded block with the original envelope headers and body. */
export function mailForwardHtml(message: MailMessage): string {
  const when = mailMessageDate(message)
    ? new Date(mailMessageDate(message)).toLocaleString()
    : "";
  const header =
    `<p>---------- Forwarded message ----------<br/>` +
    `From: ${escapeHtml(formatMailAddressList(message.from))}<br/>` +
    `Date: ${escapeHtml(when)}<br/>` +
    `Subject: ${escapeHtml(message.subject)}<br/>` +
    `To: ${escapeHtml(formatMailAddressList(message.to))}</p>`;
  const body = message.bodyHtml ?? (message.bodyText ? `<pre>${escapeHtml(message.bodyText)}</pre>` : "");
  return `${header}${body}`;
}

/** Plain-text version of the forwarded block. */
export function mailForwardText(message: MailMessage): string {
  const when = mailMessageDate(message)
    ? new Date(mailMessageDate(message)).toLocaleString()
    : "";
  const header = [
    "---------- Forwarded message ----------",
    `From: ${formatMailAddressList(message.from)}`,
    `Date: ${when}`,
    `Subject: ${message.subject}`,
    `To: ${formatMailAddressList(message.to)}`,
  ].join("\n");
  const body = message.bodyText ?? mailPlainText(message.bodyHtml);
  return `${header}\n\n${body}`;
}

export function mailQuoteText(message: MailMessage): string {
  const when = mailMessageDate(message)
    ? new Date(mailMessageDate(message)).toLocaleString()
    : "";
  const header = `On ${when}, ${mailSenderName(message)} wrote:`;
  const body = message.bodyText ?? mailPlainText(message.bodyHtml);
  return `${header}\n${body.split("\n").map((line) => `> ${line}`).join("\n")}`;
}

export type MailReplyMode = "reply" | "reply-all" | "forward";

export interface MailReplyOptions {
  accountId?: string;
  identityId?: string;
  /** Identities used to exclude your own addresses in reply-all. */
  identities?: MailIdentity[];
  /** Include quoted body. Default true. */
  quote?: boolean;
}

/** Recipients for reply / reply-all, excluding your own identity addresses. */
export function mailReplyRecipients(
  message: MailMessage,
  mode: MailReplyMode,
  identities: MailIdentity[] = [],
): { to: MailAddress[]; cc: MailAddress[] } {
  if (mode === "forward") return { to: [], cc: [] };
  const own = new Set(identities.map((i) => i.email.trim().toLowerCase()));
  const fromOthers = message.from.filter((a) => !own.has(mailAddressKey(a)));
  if (mode === "reply") {
    return { to: uniqueMailAddresses(fromOthers.length ? fromOthers : message.from), cc: [] };
  }
  const to = uniqueMailAddresses([
    ...(fromOthers.length ? fromOthers : message.from),
    ...(message.to ?? []).filter((a) => !own.has(mailAddressKey(a))),
  ]);
  const toKeys = new Set(to.map(mailAddressKey));
  const cc = uniqueMailAddresses(
    (message.cc ?? []).filter(
      (a) => !own.has(mailAddressKey(a)) && !toKeys.has(mailAddressKey(a)),
    ),
  );
  return { to, cc };
}

/** Create a reply, reply-all or forward draft from a message. */
export function mailReplyDraft(
  message: MailMessage,
  mode: MailReplyMode,
  identity: MailIdentity | undefined,
  options: MailReplyOptions = {},
): MailDraft {
  const identities = options.identities ?? (identity ? [identity] : []);
  const recipients = mailReplyRecipients(message, mode, identities);
  const accountId = options.accountId ?? message.accountId;
  const signature = identity?.signature ? `<p></p>${identity.signature}` : "";
  const forwarded = mode === "forward";
  const quoted = forwarded
    ? mailForwardHtml(message)
    : options.quote !== false
      ? mailQuoteHtml(message)
      : message.bodyHtml ?? "";
  let subject = message.subject;
  if (mode === "forward") subject = mailForwardSubject(subject);
  else subject = mailReplySubject(subject);

  return {
    accountId,
    identityId: options.identityId ?? identity?.id,
    from: identity ? { name: identity.name, email: identity.email } : undefined,
    to: recipients.to,
    cc: recipients.cc,
    bcc: [],
    subject,
    bodyHtml: `${signature}${quoted}`,
    bodyText: forwarded ? mailForwardText(message) : mailQuoteText(message),
    attachments: mode === "forward"
      ? [...(message.attachments ?? [])].map(({ href, ...rest }) => ({ ...rest }))
      : [],
    inReplyTo: mode === "forward" ? undefined : message.id,
    references: mode === "forward"
      ? undefined
      : [...(message.references ?? []), message.id],
    replyToMessageId: message.id,
  };
}

/* ------------------------------------------------------------ threading -- */

export function mailThreadKey(message: MailMessage): string {
  return message.threadId
    ?? message.references?.[0]
    ?? message.inReplyTo
    ?? message.id;
}

/** Messages in a thread sorted oldest → newest. */
export function mailThreadMessages(messages: MailMessage[], threadKey: string): MailMessage[] {
  return messages
    .filter((m) => mailThreadKey(m) === threadKey || m.id === threadKey)
    .slice()
    .sort((a, b) => mailMessageDate(a) - mailMessageDate(b));
}

/** Latest message of each thread (for conversation view list rows). */
export function mailThreadSummaries(messages: MailMessage[]): Array<{
  threadKey: string;
  messages: MailMessage[];
  latest: MailMessage;
  unreadCount: number;
}> {
  const groups = new Map<string, MailMessage[]>();
  for (const message of messages) {
    const key = mailThreadKey(message);
    const list = groups.get(key);
    if (list) list.push(message);
    else groups.set(key, [message]);
  }
  return Array.from(groups, ([threadKey, list]) => {
    list.sort((a, b) => mailMessageDate(a) - mailMessageDate(b));
    return {
      threadKey,
      messages: list,
      latest: list[list.length - 1]!,
      unreadCount: list.filter((m) => !m.flags.read).length,
    };
  }).sort((a, b) => mailMessageDate(b.latest) - mailMessageDate(a.latest));
}

/* ---------------------------------------------------------------- query -- */

/** Parse Gmail-style operators (`from:`, `to:`, `subject:`, `has:attachment`, `is:unread`, `after:`…) into a MailQuery. */
export function parseMailSearchQuery(input: string): MailQuery {
  const query: MailQuery = {};
  const free: string[] = [];
  const tokens = input.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
  for (const token of tokens) {
    const pair = token.match(/^([a-z]+):(.+)$/i);
    if (pair) {
      const key = pair[1]!.toLowerCase();
      const value = pair[2]!.replace(/^"|"$/g, "");
      if (key === "from") { query.from = value; continue; }
      if (key === "to") { query.to = value; continue; }
      if (key === "subject") { query.subject = value; continue; }
      if (key === "text" || key === "body") { query.text = value; continue; }
      if (key === "has" && /^(attachment|attachments|file)$/i.test(value)) { query.hasAttachment = true; continue; }
      if (key === "is" && /^(unread)$/i.test(value)) { query.unreadOnly = true; continue; }
      if (key === "is" && /^(read)$/i.test(value)) { query.unreadOnly = false; continue; }
      if (key === "is" && /^(flagged|starred)$/i.test(value)) { query.flaggedOnly = true; continue; }
      if (key === "after" || key === "before") {
        const time = mailTime(value);
        if (time) {
          if (key === "after") query.after = value;
          else query.before = value;
          continue;
        }
      }
    }
    free.push(token.replace(/^"|"$/g, ""));
  }
  const text = free.join(" ").trim();
  if (text) query.text = query.text ? `${query.text} ${text}` : text;
  return query;
}

const includesFold = (haystack: string, needle: string): boolean =>
  fold(haystack).includes(fold(needle));

export function mailMessageMatchesQuery(message: MailMessage, query: MailQuery = {}): boolean {
  if (query.accountId && query.accountId !== "all" && message.accountId !== query.accountId) return false;
  if (query.mailboxId && !message.mailboxIds.includes(query.mailboxId)) return false;
  if (query.unreadOnly && message.flags.read) return false;
  if (query.flaggedOnly && !message.flags.flagged) return false;
  if (query.hasAttachment && !(message.attachments?.length)) return false;
  if (query.from) {
    const hay = message.from.map((a) => `${a.name ?? ""} ${a.email}`).join(" ");
    if (!includesFold(hay, query.from)) return false;
  }
  if (query.to) {
    const hay = [...message.to, ...(message.cc ?? []), ...(message.bcc ?? [])]
      .map((a) => `${a.name ?? ""} ${a.email}`).join(" ");
    if (!includesFold(hay, query.to)) return false;
  }
  if (query.subject && !includesFold(message.subject, query.subject)) return false;
  if (query.text) {
    const hay = [
      message.subject,
      mailSenderName(message),
      formatMailAddressList(message.to),
      formatMailAddressList(message.cc),
      message.preview ?? "",
      message.bodyText ?? "",
      mailPlainText(message.bodyHtml),
    ].join("\n");
    for (const word of query.text.split(/\s+/).filter(Boolean)) {
      if (!includesFold(hay, word)) return false;
    }
  }
  if (query.after != null) {
    const t = mailTime(query.after);
    if (t && mailMessageDate(message) < t) return false;
  }
  if (query.before != null) {
    const t = mailTime(query.before);
    if (t && mailMessageDate(message) > t) return false;
  }
  return true;
}

/** Filter and sort messages according to a MailQuery. */
export function queryMailMessages(messages: MailMessage[], query: MailQuery = {}): MailMessage[] {
  const field = query.sort ?? "date";
  const dir = query.direction ?? (field === "date" ? "desc" : "asc");
  const factor = dir === "asc" ? 1 : -1;
  const value = (m: MailMessage): number | string => {
    if (field === "sender") return fold(mailSenderName(m));
    if (field === "subject") return fold(m.subject);
    if (field === "size") return m.size ?? 0;
    return mailMessageDate(m);
  };
  return messages
    .filter((m) => mailMessageMatchesQuery(m, query))
    .slice()
    .sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * factor;
      return String(va).localeCompare(String(vb)) * factor;
    });
}

export function mailUnreadCount(messages: MailMessage[], mailboxId?: string): number {
  return messages.filter(
    (m) => !m.flags.read && (mailboxId == null || m.mailboxIds.includes(mailboxId)),
  ).length;
}

export function mailMailboxCounts(
  messages: MailMessage[],
  mailboxId: string,
): { unread: number; total: number } {
  let unread = 0;
  let total = 0;
  for (const message of messages) {
    if (!message.mailboxIds.includes(mailboxId)) continue;
    total += 1;
    if (!message.flags.read) unread += 1;
  }
  return { unread, total };
}

/* ----------------------------------------------------------- date buckets */

export type MailDateBucket = "today" | "yesterday" | "week" | "month" | "older";

export function mailDateBucket(value: MailDate | undefined, now: Date = new Date()): MailDateBucket {
  const date = new Date(mailTime(value));
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const time = date.getTime();
  if (sameDay(date, now)) return "today";
  if (time >= start - 24 * 60 * 60 * 1000) return "yesterday";
  if (time >= start - 7 * 24 * 60 * 60 * 1000) return "week";
  if (time >= start - 30 * 24 * 60 * 60 * 1000) return "month";
  return "older";
}

export function mailGroupByDate(
  messages: MailMessage[],
  now: Date = new Date(),
): Array<{ key: MailDateBucket; messages: MailMessage[] }> {
  const order: MailDateBucket[] = ["today", "yesterday", "week", "month", "older"];
  const buckets = new Map<MailDateBucket, MailMessage[]>();
  for (const message of messages) {
    const key = mailDateBucket(message.receivedAt ?? message.sentAt, now);
    const list = buckets.get(key);
    if (list) list.push(message);
    else buckets.set(key, [message]);
  }
  return order
    .filter((key) => buckets.has(key))
    .map((key) => ({ key, messages: buckets.get(key)! }));
}

/* ------------------------------------------------------- immutable edits */

export function mailPatchFlags(
  messages: MailMessage[],
  ids: string[],
  patch: Partial<MailMessageFlags>,
): MailMessage[] {
  const set = new Set(ids);
  return messages.map((message) =>
    set.has(message.id)
      ? { ...message, flags: { ...message.flags, ...patch } }
      : message,
  );
}

export function mailMoveMessages(
  messages: MailMessage[],
  ids: string[],
  mailboxId: string,
  fromMailboxId?: string,
): MailMessage[] {
  const set = new Set(ids);
  return messages.map((message) => {
    if (!set.has(message.id)) return message;
    const mailboxIds = fromMailboxId
      ? message.mailboxIds.map((id) => (id === fromMailboxId ? mailboxId : id))
      : [mailboxId];
    return { ...message, mailboxIds: Array.from(new Set(mailboxIds)) };
  });
}

export function mailRemoveMessages(messages: MailMessage[], ids: string[]): MailMessage[] {
  const set = new Set(ids);
  return messages.filter((message) => !set.has(message.id));
}

/** Compute reply/follow-up metadata for sending a draft (references, inReplyTo). */
export function mailDraftReferences(draft: MailDraft): {
  inReplyTo?: string;
  references?: string[];
} {
  return {
    inReplyTo: draft.inReplyTo,
    references: draft.references,
  };
}

export function mailDraftRecipientCount(draft: MailDraft): number {
  return draft.to.length + draft.cc.length + draft.bcc.length;
}

/** Build a sent message from a draft (for optimistic local updates). */
export function mailSentMessageFromDraft(
  draft: MailDraft,
  id: string,
  sentMailboxId: string,
  identity?: MailIdentity,
): MailMessage {
  const from: MailAddress = draft.from ?? (identity
    ? { name: identity.name, email: identity.email }
    : { email: "unknown@localhost" });
  return {
    id,
    accountId: draft.accountId,
    mailboxIds: [sentMailboxId],
    threadId: draft.references?.[0] ?? draft.inReplyTo ?? id,
    from: [from],
    to: draft.to,
    cc: draft.cc,
    bcc: draft.bcc,
    subject: draft.subject,
    preview: mailPlainText(draft.bodyHtml ?? draft.bodyText),
    bodyHtml: draft.bodyHtml,
    bodyText: draft.bodyText,
    sentAt: new Date(),
    receivedAt: new Date(),
    flags: { read: true, flagged: false, answered: false, forwarded: false, draft: false },
    attachments: draft.attachments,
    inReplyTo: draft.inReplyTo,
    references: draft.references,
  };
}

/** Normalize a partial draft (from composer state) into a complete MailDraft. */
export function mailNormalizeDraft(input: Partial<MailDraft> & { accountId: string }): MailDraft {
  return {
    id: input.id,
    accountId: input.accountId,
    identityId: input.identityId,
    from: input.from,
    to: input.to ?? [],
    cc: input.cc ?? [],
    bcc: input.bcc ?? [],
    subject: input.subject ?? "",
    bodyHtml: input.bodyHtml,
    bodyText: input.bodyText,
    attachments: input.attachments ?? [],
    inReplyTo: input.inReplyTo,
    references: input.references,
    replyToMessageId: input.replyToMessageId,
  };
}
