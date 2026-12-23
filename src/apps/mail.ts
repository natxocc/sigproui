import { h, signal } from "ignajs";
import type { PropValue } from "ignajs";
import { readProp } from "../core/props.ts";
import { cn } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { sameDay } from "../core/dates.ts";
import { formatWith } from "../lang/format.ts";
import { addLang, t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Avatar } from "../components/avatar.ts";
import { Button } from "../components/button.ts";
import { Checkbox } from "../components/checkbox.ts";
import { Dialog } from "../components/dialog.ts";
import { Drawer } from "../components/sheet.ts";
import { Winbox } from "../components/winbox.ts";
import { DropdownMenu } from "../components/dropdown-menu.ts";
import { Editor } from "../components/editor.ts";
import { Empty } from "../components/empty.ts";
import { Field } from "../components/field.ts";
import { FileList } from "../components/file-list.ts";
import { FileUpload } from "../components/file-upload.ts";
import { HtmlContent } from "../components/html-content.ts";
import { Icon } from "../components/icon.ts";
import { Input } from "../components/input.ts";
import { List } from "../components/list.ts";
import type { ListItem, ListSection } from "../components/list.ts";
import { Resizable } from "../components/resizable.ts";
import { Select } from "../components/select.ts";
import { Spinner } from "../components/spinner.ts";
import { Switch } from "../components/switch.ts";
import { Tag } from "../components/tag.ts";
import { toast } from "../components/toast.ts";
import { TokenInput } from "../components/token-input.ts";
import { Toolbar } from "../components/toolbar.ts";
import { Tooltip } from "../components/tooltip.ts";
import { Tree } from "../components/tree.ts";
import type { TreeItem } from "../components/tree.ts";
import { mailLang } from "./mail-lang.ts";
import {
  formatMailAddress,
  formatMailAddressList,
  mailAddressKey,
  mailDateBucket,
  mailDraftRecipientCount,
  mailGroupByDate,
  mailMailboxCounts,
  mailMessageDate,
  mailMessagePreview,
  mailMoveMessages,
  mailNewDraft,
  mailNormalizeDraft,
  mailPatchFlags,
  mailPlainText,
  mailRemoveMessages,
  mailReplyDraft,
  mailReplySubject,
  mailForwardSubject,
  mailSentMessageFromDraft,
  mailSenderName,
  mailThreadKey,
  mailThreadMessages,
  parseMailAddress,
  parseMailAddressList,
  parseMailSearchQuery,
  queryMailMessages,
} from "./mail-model.ts";
import type {
  MailAccount,
  MailAddress,
  MailAttachment,
  MailClientEvent,
  MailDate,
  MailDraft,
  MailIdentity,
  MailMailbox,
  MailMessage,
  MailMessageFlags,
  MailQuery,
  MailReplyMode,
  MailView,
} from "./mail-model.ts";

addLang(mailLang);

export interface MailProps {
  /** Mail accounts available in the workspace. */
  accounts: PropValue<MailAccount[]>;
  /** Folder/mailbox tree for every account. */
  mailboxes: PropValue<MailMailbox[]>;
  /** Loaded messages across accounts/folders. */
  messages: PropValue<MailMessage[]>;
  /** Identities/aliases for composing. Falls back to account emails. */
  identities?: PropValue<MailIdentity[]>;
  /** Contact directory for recipient autocomplete. */
  contacts?: PropValue<MailAddress[]>;
  /** Controlled active account (getter) or initial seed. */
  selectedAccountId?: PropValue<string | null>;
  onAccountChange?: (accountId: string | null) => void;
  /** Controlled active mailbox or initial seed. */
  selectedMailboxId?: PropValue<string | null>;
  onMailboxChange?: (mailboxId: string | null) => void;
  /** Controlled active message or initial seed. */
  selectedMessageId?: PropValue<string | null>;
  onMessageChange?: (messageId: string | null) => void;
  /** Transport-agnostic outgoing events: connect them to JMAP/IMAP or local state. */
  onEvent?: (event: MailClientEvent) => void;
  /** Optional attachment upload hook. Without it files get a local object URL. */
  uploadFile?: (
    file: File,
    context: { accountId: string },
  ) => Promise<MailAttachment | string> | MailAttachment | string;
  /** Accept filter passed to the upload picker. */
  accept?: string;
  /** Group messages by conversation. Default true. */
  threaded?: PropValue<boolean>;
  /** Show a loading spinner in the message list while the host fetches. */
  loading?: PropValue<boolean>;
  /** Fill the container height (default true) or let it size to 42rem. */
  fill?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

type SortKey = "dateDesc" | "dateAsc" | "sender" | "subject";
type ComposeMode = "new" | "reply" | "reply-all" | "forward" | "edit";

const L = (key: string, vars?: Record<string, string | number>): string => t(key, vars)();

const ROLE_ORDER: Record<string, number> = {
  inbox: 0,
  drafts: 1,
  outbox: 2,
  sent: 3,
  archive: 4,
  junk: 5,
  trash: 6,
  custom: 7,
};

const roleIcon = (role: string): string => {
  if (role === "inbox") return "inbox";
  if (role === "drafts") return "file-text";
  if (role === "sent") return "send";
  if (role === "archive") return "archive";
  if (role === "junk") return "ban";
  if (role === "trash") return "trash-2";
  if (role === "outbox") return "clock";
  return "folder";
};

const initialsOf = (text: string): string =>
  text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("") || "?";

const hasRemoteImages = (html?: string): boolean =>
  Boolean(html && /\bsrc\s*=\s*["']https?:/i.test(html));

const fullDate = (value?: MailDate): string => {
  const time = value == null ? 0 : (value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value));
  if (!time) return "";
  return formatWith(new Date(time), { dateStyle: "medium", timeStyle: "short" });
};

const listDate = (value?: MailDate): string => {
  const time = value == null ? 0 : (value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value));
  if (!time) return "";
  const date = new Date(time);
  const now = new Date();
  if (sameDay(date, now)) return formatWith(date, { hour: "2-digit", minute: "2-digit" });
  if (date.getFullYear() === now.getFullYear()) return formatWith(date, { month: "short", day: "numeric" });
  return formatWith(date, { dateStyle: "short" });
};

const BUCKET_KEY: Record<string, string> = {
  today: "ig.mail.today",
  yesterday: "ig.mail.yesterday",
  week: "ig.mail.thisWeek",
  month: "ig.mail.thisMonth",
  older: "ig.mail.older",
};

let draftCounter = 0;

/**
 * Mail — complete email client workspace: multiple accounts and identities,
 * folder tree, threaded message list with filters/search, reading pane,
 * reply / reply-all / forward, composer with attachments, flags, move,
 * archive, delete and keyboard shortcuts.
 *
 * It is transport-agnostic: pass reactive accounts, mailboxes and messages and
 * forward `onEvent` to your gateway (JMAP for Stalwart, or an IMAP bridge).
 */
export function Mail(props: MailProps): Element {
  const {
    accounts: accountsProp,
    mailboxes: mailboxesProp,
    messages: messagesProp,
    identities,
    contacts,
    selectedAccountId,
    onAccountChange,
    selectedMailboxId,
    onMailboxChange,
    selectedMessageId,
    onMessageChange,
    onEvent,
    uploadFile,
    accept,
    threaded = true,
    loading = false,
    fill = true,
    class: cls,
    ...rest
  } = props;

  const accountsState = useStateValue<MailAccount[]>(accountsProp, []);
  const mailboxesState = useStateValue<MailMailbox[]>(mailboxesProp, []);
  const messagesState = useStateValue<MailMessage[]>(messagesProp, []);
  const accountState = useStateValue<string | null>(selectedAccountId, null, onAccountChange);
  const mailboxState = useStateValue<string | null>(selectedMailboxId, null, onMailboxChange);
  const messageState = useStateValue<string | null>(selectedMessageId, null, onMessageChange);

  const getAccounts = (): MailAccount[] => accountsState.read() ?? [];
  const getMailboxes = (): MailMailbox[] => mailboxesState.read() ?? [];
  const getMessages = (): MailMessage[] => messagesState.read() ?? [];

  const emit = (event: MailClientEvent): void => onEvent?.(event);

  /* --------------------------- UI state (signals) -------------------------- */
  const searchText = signal("");
  const view = signal<MailView>("all");
  const sortKey = signal<SortKey>("dateDesc");
  const selectedIds = signal<string[]>([]);
  const draft = signal<MailDraft | null>(null);
  // Dedicated boolean drives the composer window: reading `draft()` directly
  // in its open getter would rebuild the portal on every draft edit.
  const composeOpen = signal(false);
  const setDraft = (next: MailDraft | null): void => {
    draft(next);
    composeOpen(next !== null);
  };
  const composeMode = signal<ComposeMode>("new");
  const composeError = signal("");
  const showCc = signal(false);
  const showBcc = signal(false);
  const foldersOpen = signal(false);
  const allowImages = signal(false);
  const messageWindowOpen = signal(false);
  const messageWindowId = signal<string | null>(null);
  const discardConfirmOpen = signal(false);
  interface PendingDelete {
    ids: string[];
    permanent: boolean;
    subject?: string;
  }
  const pendingDelete = signal<PendingDelete | null>(null);
  const expandedFolders = signal<string[]>(
    getMailboxes().filter((m) => m.parentId).map((m) => m.parentId!),
  );

  /* ------------------------------- identity -------------------------------- */
  const allIdentities = (): MailIdentity[] => {
    const explicit = identities !== undefined ? readProp(identities, []) : [];
    if (Array.isArray(explicit) && explicit.length) return explicit;
    const out: MailIdentity[] = [];
    for (const account of getAccounts()) {
      if (account.identities?.length) out.push(...account.identities);
      else if (account.email) {
        out.push({
          id: `${account.id}-default`,
          accountId: account.id,
          name: account.name,
          email: account.email,
        });
      }
    }
    return out;
  };

  const ownEmails = (): Set<string> =>
    new Set(allIdentities().map((i) => i.email.trim().toLowerCase()));

  const contactSuggestions = (): Array<{ value: string }> => {
    const seen = new Set<string>();
    const out: Array<{ value: string }> = [];
    const add = (address: MailAddress): void => {
      const key = mailAddressKey(address);
      if (!key || seen.has(key)) return;
      seen.add(key);
      out.push({ value: formatMailAddress(address) });
    };
    for (const contact of readProp(contacts, []) ?? []) add(contact);
    for (const message of getMessages()) {
      for (const address of [...message.from, ...message.to, ...(message.cc ?? [])]) add(address);
    }
    return out;
  };

  /* --------------------------- current selection --------------------------- */
  const currentAccount = (): MailAccount | undefined => {
    const selected = accountState.read();
    return getAccounts().find((a) => a.id === selected) ?? getAccounts()[0];
  };

  const currentMailbox = (): MailMailbox | undefined => {
    const account = currentAccount();
    if (!account) return undefined;
    const boxes = getMailboxes().filter((m) => m.accountId === account.id);
    const selected = mailboxState.read();
    return (
      boxes.find((m) => m.id === selected) ??
      boxes.find((m) => m.role === "inbox") ??
      boxes[0]
    );
  };

  const currentMailboxId = (): string | undefined => currentMailbox()?.id;

  const activeMessage = (): MailMessage | undefined => {
    const id = messageState.read();
    return id ? getMessages().find((m) => m.id === id) : undefined;
  };

  /* ------------------------------ message ops ------------------------------ */
  const expandActionIds = (ids: string[]): string[] => {
    if (!ids.length) return [];
    if (!readProp(threaded, true)) return ids;
    const box = currentMailboxId();
    const keys = new Set<string>();
    for (const id of ids) {
      const message = getMessages().find((m) => m.id === id);
      keys.add(message ? mailThreadKey(message) : id);
    }
    return getMessages()
      .filter((m) => {
        const inBox = box == null || m.mailboxIds.includes(box);
        return inBox && (keys.has(mailThreadKey(m)) || ids.includes(m.id));
      })
      .map((m) => m.id);
  };

  const updateFlags = (ids: string[], patch: Partial<MailMessageFlags>, expand = true): void => {
    const targets = expand ? expandActionIds(ids) : ids;
    if (!targets.length) return;
    messagesState.write(mailPatchFlags(getMessages(), targets, patch));
    emit({ type: "mail:set-flags", messageIds: targets, flags: patch });
  };

  const clearSelection = (): void => selectedIds([]);

  const openMessage = (id: string | null): void => {
    const changed = messageState.read() !== id;
    messageState.write(id);
    allowImages(false);
    if (!id || !changed) return;
    const message = getMessages().find((m) => m.id === id);
    if (message && !message.flags.read) {
      updateFlags([id], { read: true });
    }
  };

  const openMessageWindow = (id: string): void => {
    const message = getMessages().find((m) => m.id === id);
    if (!message) return;
    openMessage(id);
    messageWindowId(id);
    messageWindowOpen(true);
  };

  const selectMailbox = (id: string): void => {
    const box = getMailboxes().find((m) => m.id === id);
    if (!box) return;
    if (box.accountId !== currentAccount()?.id) accountState.write(box.accountId);
    mailboxState.write(id);
    clearSelection();
    openMessage(null);
    expandedFolders(
      Array.from(new Set([...expandedFolders(), id])),
    );
    emit({ type: "mail:select-mailbox", accountId: box.accountId, mailboxId: id });
  };

  const selectAccount = (id: string): void => {
    accountState.write(id);
    const boxes = getMailboxes().filter((m) => m.accountId === id);
    const target = boxes.find((m) => m.role === "inbox") ?? boxes[0];
    mailboxState.write(target?.id ?? null);
    clearSelection();
    openMessage(null);
  };

  const archiveMessages = (ids: string[]): void => {
    const targets = expandActionIds(ids);
    if (!targets.length) return;
    const box = currentMailbox();
    const archiveBox = getMailboxes().find(
      (m) => m.accountId === box?.accountId && m.role === "archive",
    );
    if (box && archiveBox && archiveBox.id !== box.id) {
      messagesState.write(mailMoveMessages(getMessages(), targets, archiveBox.id, box.id));
    } else {
      messagesState.write(mailRemoveMessages(getMessages(), targets));
    }
    emit({ type: "mail:archive", messageIds: targets });
    const active = messageState.read();
    if (active && targets.includes(active)) openMessage(null);
    clearSelection();
  };

  const deleteIsPermanent = (): boolean => {
    const box = currentMailbox();
    const trash = getMailboxes().find(
      (m) => m.accountId === box?.accountId && m.role === "trash",
    );
    return !trash || box?.role === "trash";
  };

  const requestDeleteMessages = (ids: string[]): void => {
    const targets = expandActionIds(ids);
    if (!targets.length) return;
    const first = getMessages().find((m) => m.id === targets[0]);
    pendingDelete({
      ids: targets,
      permanent: deleteIsPermanent(),
      subject: first?.subject || L("ig.mail.noSubject"),
    });
  };

  const deleteMessages = (ids: string[]): void => {
    const targets = expandActionIds(ids);
    if (!targets.length) return;
    const box = currentMailbox();
    const trash = getMailboxes().find(
      (m) => m.accountId === box?.accountId && m.role === "trash",
    );
    const permanent = !trash || box?.role === "trash";
    if (permanent) {
      messagesState.write(mailRemoveMessages(getMessages(), targets));
      emit({ type: "mail:delete", messageIds: targets, permanent: true });
    } else {
      messagesState.write(mailMoveMessages(getMessages(), targets, trash!.id, box?.id));
      emit({ type: "mail:delete", messageIds: targets });
    }
    const active = messageState.read();
    if (active && targets.includes(active)) openMessage(null);
    clearSelection();
  };

  const moveMessages = (ids: string[], targetMailboxId: string): void => {
    const targets = expandActionIds(ids);
    if (!targets.length) return;
    const from = currentMailboxId();
    messagesState.write(mailMoveMessages(getMessages(), targets, targetMailboxId, from));
    emit({ type: "mail:move", messageIds: targets, mailboxId: targetMailboxId, fromMailboxId: from });
    const active = messageState.read();
    if (active && targets.includes(active)) openMessage(null);
    clearSelection();
  };

  /* ------------------------------- filtering ------------------------------- */
  const buildQuery = (): MailQuery => {
    const parsed = parseMailSearchQuery(searchText());
    const key = sortKey();
    return {
      ...parsed,
      accountId: currentAccount()?.id,
      mailboxId: currentMailboxId(),
      unreadOnly: parsed.unreadOnly || view() === "unread" ? true : undefined,
      flaggedOnly: parsed.flaggedOnly || view() === "flagged" ? true : undefined,
      hasAttachment: parsed.hasAttachment || view() === "attachments" ? true : undefined,
      sort: key === "sender" ? "sender" : key === "subject" ? "subject" : "date",
      direction: key === "dateAsc" ? "asc" : key === "dateDesc" ? "desc" : "asc",
    };
  };

  const filteredMessages = (): MailMessage[] => queryMailMessages(getMessages(), buildQuery());

  interface MailRow {
    message: MailMessage;
    unread: number;
    count: number;
  }

  const listRows = (): MailRow[] => {
    const list = filteredMessages();
    if (!readProp(threaded, true)) {
      return list.map((message) => ({
        message,
        unread: message.flags.read ? 0 : 1,
        count: 1,
      }));
    }
    const map = new Map<string, MailRow>();
    for (const message of list) {
      const key = mailThreadKey(message);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (!message.flags.read) existing.unread += 1;
        // The list is already sorted: the first message is the newest one.
        if (mailMessageDate(message) > mailMessageDate(existing.message)) {
          existing.message = message;
        }
      } else {
        map.set(key, {
          message,
          unread: message.flags.read ? 0 : 1,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  };

  const threadMessagesFor = (message: MailMessage): MailMessage[] => {
    const sameThread = mailThreadMessages(
      getMessages().filter((m) => m.accountId === message.accountId),
      mailThreadKey(message),
    );
    return sameThread.length ? sameThread : [message];
  };

  const readerMessages = (): MailMessage[] => {
    const active = activeMessage();
    return active ? threadMessagesFor(active) : [];
  };

  const messageWindowMessage = (): MailMessage | undefined => {
    const id = messageWindowId();
    return id ? getMessages().find((m) => m.id === id) : undefined;
  };

  /* ------------------------------- compose --------------------------------- */
  const identityFor = (accountId: string, identityId?: string): MailIdentity | undefined => {
    const list = allIdentities().filter((i) => i.accountId === accountId);
    return list.find((i) => i.id === identityId) ?? list[0] ?? allIdentities()[0];
  };

  const updateDraft = (patch: Partial<MailDraft>): void => {
    const current = draft();
    if (!current) return;
    draft({ ...current, ...patch });
    composeOpen(true);
    composeError("");
  };

  const openNewDraft = (): void => {
    const account = currentAccount();
    if (!account) return;
    const identity = identityFor(account.id);
    composeMode("new");
    showCc(false);
    showBcc(false);
    composeError("");
    setDraft(mailNewDraft(account.id, identity));
  };

  const openReplyDraft = (message: MailMessage, mode: MailReplyMode): void => {
    const accountId = message.accountId;
    const list = allIdentities().filter((i) => i.accountId === accountId);
    const own = ownEmails();
    const sender = message.to.find((a) => own.has(mailAddressKey(a))) ?? message.from[0];
    const identity =
      list.find((i) => sender && i.email.toLowerCase() === sender.email.toLowerCase()) ??
      list[0] ??
      allIdentities()[0];
    composeMode(mode === "reply" ? "reply" : mode === "reply-all" ? "reply-all" : "forward");
    composeError("");
    setDraft(
      mailReplyDraft(message, mode, identity, {
        accountId,
        identities: list,
      }),
    );
    showCc(mode === "reply-all" && (draft()?.cc.length ?? 0) > 0);
    showBcc(false);
  };

  const openEditDraft = (message: MailMessage): void => {
    composeMode("edit");
    composeError("");
    setDraft({
      id: message.id,
      accountId: message.accountId,
      identityId: allIdentities().find(
        (i) => i.accountId === message.accountId && i.email.toLowerCase() === message.from[0]?.email.toLowerCase(),
      )?.id,
      from: message.from[0],
      to: message.to,
      cc: message.cc ?? [],
      bcc: message.bcc ?? [],
      subject: message.subject,
      bodyHtml: message.bodyHtml,
      bodyText: message.bodyText,
      attachments: message.attachments ?? [],
      inReplyTo: message.inReplyTo,
      references: message.references,
      replyToMessageId: message.inReplyTo,
    });
    showCc((message.cc?.length ?? 0) > 0);
    showBcc((message.bcc?.length ?? 0) > 0);
  };

  const draftHasContent = (d: MailDraft): boolean =>
    d.to.length + d.cc.length + d.bcc.length > 0 ||
    d.subject.trim() !== "" ||
    mailPlainText(d.bodyHtml ?? d.bodyText) !== "" ||
    (d.attachments?.length ?? 0) > 0;

  const saveDraft = (announce = true): void => {
    const current = draft();
    if (!current) return;
    const normalized = mailNormalizeDraft(current);
    if (!draftHasContent(normalized)) {
      setDraft(null);
      return;
    }
    emit({ type: "mail:save-draft", draft: normalized });
    const draftsBox = getMailboxes().find(
      (m) => m.accountId === normalized.accountId && m.role === "drafts",
    );
    const id = normalized.id ?? `draft-${Date.now()}-${++draftCounter}`;
    const identity = identityFor(normalized.accountId, normalized.identityId);
    const from = normalized.from ?? (identity ? { name: identity.name, email: identity.email } : undefined);
    const message: MailMessage = {
      id,
      accountId: normalized.accountId,
      mailboxIds: draftsBox ? [draftsBox.id] : [],
      threadId: normalized.references?.[0] ?? normalized.inReplyTo ?? id,
      from: from ? [from] : [],
      to: normalized.to,
      cc: normalized.cc,
      bcc: normalized.bcc,
      subject: normalized.subject,
      preview: mailPlainText(normalized.bodyHtml ?? normalized.bodyText),
      bodyHtml: normalized.bodyHtml,
      bodyText: normalized.bodyText,
      receivedAt: new Date(),
      flags: { read: true, flagged: false, answered: false, forwarded: false, draft: true },
      attachments: normalized.attachments,
      inReplyTo: normalized.inReplyTo,
      references: normalized.references,
    };
    const existing = getMessages().some((m) => m.id === id);
    messagesState.write(
      existing
        ? getMessages().map((m) => (m.id === id ? message : m))
        : [message, ...getMessages()],
    );
    setDraft(null);
    composeError("");
    if (announce) toast({ title: L("ig.mail.draftSaved"), variant: "success" });
  };

  const discardDraft = (): void => {
    const current = draft();
    if (!current) return;
    if (current.id) {
      messagesState.write(mailRemoveMessages(getMessages(), [current.id]));
    }
    emit({
      type: "mail:discard-draft",
      draftId: current.id,
      replyToMessageId: current.replyToMessageId,
    });
    setDraft(null);
    composeError("");
    discardConfirmOpen(false);
    toast({ title: L("ig.mail.draftDiscarded") });
  };

  const closeCompose = (): void => {
    const current = draft();
    if (!current) return;
    if (draftHasContent(current)) saveDraft(false);
    else setDraft(null);
  };

  const sendDraft = (): void => {
    const current = draft();
    if (!current) return;
    const normalized = mailNormalizeDraft(current);
    if (mailDraftRecipientCount(normalized) === 0) {
      composeError(L("ig.mail.recipientsRequired"));
      return;
    }
    const identity = identityFor(normalized.accountId, normalized.identityId);
    if (!normalized.from && identity) {
      normalized.from = { name: identity.name, email: identity.email };
    }
    const sentBox = getMailboxes().find(
      (m) => m.accountId === normalized.accountId && m.role === "sent",
    );
    let messages = getMessages();
    if (normalized.id) messages = mailRemoveMessages(messages, [normalized.id]);
    const sent = mailSentMessageFromDraft(
      normalized,
      `sent-${Date.now()}-${++draftCounter}`,
      sentBox?.id ?? "",
      identity,
    );
    messagesState.write([sent, ...messages]);
    emit({ type: "mail:send", draft: normalized });
    setDraft(null);
    composeError("");
    toast({ title: L("ig.mail.messageSent"), variant: "success" });
  };

  const pickFiles = (files: File[]): void => {
    const current = draft();
    if (!current) return;
    for (const file of files) {
      const id = `att-${Date.now()}-${++draftCounter}`;
      const attachment: MailAttachment = {
        id,
        name: file.name,
        size: file.size,
        mime: file.type,
        href: uploadFile ? undefined : URL.createObjectURL(file),
        status: uploadFile ? "uploading" : "done",
      };
      updateDraft({ attachments: [...(draft()?.attachments ?? []), attachment] });
      if (uploadFile) {
        Promise.resolve()
          .then(() => uploadFile(file, { accountId: current.accountId }))
          .then((result) => {
            const resolved: MailAttachment =
              typeof result === "string" ? { name: file.name, href: result } : result;
            updateDraft({
              attachments: (draft()?.attachments ?? []).map((a) =>
                a.id === id ? { ...a, ...resolved, status: "done" as const } : a,
              ),
            });
          })
          .catch((err: unknown) => {
            updateDraft({
              attachments: (draft()?.attachments ?? []).map((a) =>
                a.id === id
                  ? { ...a, status: "error" as const, error: err instanceof Error ? err.message : String(err) }
                  : a,
              ),
            });
          });
      }
    }
  };

  /* ------------------------------ toolbar data ----------------------------- */
  const viewItems = (): Array<{ value: string; label: string }> => [
    { value: "all", label: L("ig.mail.view.all") },
    { value: "unread", label: L("ig.mail.view.unread") },
    { value: "flagged", label: L("ig.mail.view.flagged") },
    { value: "attachments", label: L("ig.mail.view.attachments") },
  ];

  const sortItems = (): Array<{ value: string; label: string }> => [
    { value: "dateDesc", label: L("ig.mail.sort.dateDesc") },
    { value: "dateAsc", label: L("ig.mail.sort.dateAsc") },
    { value: "sender", label: L("ig.mail.sort.sender") },
    { value: "subject", label: L("ig.mail.sort.subject") },
  ];

  const moveTargets = (accountId: string | undefined, excludeId?: string): MailMailbox[] =>
    getMailboxes()
      .filter((m) => m.accountId === accountId && m.id !== excludeId && !m.readOnly)
      .slice()
      .sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9));

  const mailboxLabel = (box: MailMailbox): string =>
    box.role === "custom" ? box.name : L(`ig.mail.folder.${box.role}`);

  const moveMenuItems = (accountId: string | undefined, excludeId: string | undefined, onPick: (id: string) => void) =>
    moveTargets(accountId, excludeId).map((box) => ({
      label: mailboxLabel(box),
      onSelect: () => onPick(box.id),
    }));

  const markAllRead = (): void => {
    const ids = listRows().map((row) => row.message.id);
    if (ids.length) updateFlags(ids, { read: true });
  };

  /* ------------------------------- folder tree ----------------------------- */
  const buildFolderTree = (accountId: string | undefined): TreeItem[] => {
    if (!accountId) return [];
    const boxes = getMailboxes()
      .filter((m) => m.accountId === accountId)
      .slice()
      .sort((a, b) => {
        const order = (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9);
        if (order !== 0) return order;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name);
      });
    const nodes = new Map<string, TreeItem>();
    for (const box of boxes) {
      const counts = mailMailboxCounts(getMessages(), box.id);
      const loaded = getMessages().some((m) => m.mailboxIds.includes(box.id));
      const unread = loaded ? counts.unread : (box.unreadCount ?? 0);
      nodes.set(box.id, {
        id: box.id,
        label: mailboxLabel(box),
        icon: Icon({
          name: roleIcon(box.role),
          size: 16,
          class: box.role === "trash" ? "ig-mail-trash-icon" : undefined,
        }),
        badge: unread > 0 ? String(unread) : undefined,
        children: [],
      });
    }
    const roots: TreeItem[] = [];
    for (const box of boxes) {
      const node = nodes.get(box.id)!;
      const parent = box.parentId ? nodes.get(box.parentId) : undefined;
      if (parent) parent.children!.push(node);
      else roots.push(node);
    }
    for (const node of nodes.values()) {
      if (node.children && node.children.length === 0) delete node.children;
    }
    return roots;
  };

  const folderTree = (closeOnPick = false): Element =>
    Tree({
      items: () => buildFolderTree(currentAccount()?.id),
      selected: () => currentMailbox()?.id ?? null,
      onSelect: (id) => {
        selectMailbox(id);
        if (closeOnPick) foldersOpen(false);
      },
      expanded: expandedFolders,
      onExpandedChange: (ids) => expandedFolders(ids),
      searchable: false,
      class: "ig-mail-folders",
    });

  /* --------------------------------- icons --------------------------------- */
  const iconButton = (
    name: string,
    label: string,
    onclick: (e: MouseEvent) => void,
    options: {
      class?: string;
      active?: () => boolean;
      disabled?: () => boolean;
      tooltip?: boolean;
      danger?: boolean;
    } = {},
  ): Element => {
    const button = Button(
      {
        variant: "ghost",
        size: "icon",
        class: () =>
          cn(
            "ig-mail-icon-btn",
            options.class,
            options.active?.() && "is-active",
            options.danger && "ig-mail-danger",
          ),
        title: label,
        "aria-label": label,
        disabled: options.disabled,
        onclick,
      },
      Icon({ name, size: 16 }),
    );
    return options.tooltip
      ? Tooltip({ trigger: button, side: "top" }, label)
      : button;
  };

  const starButton = (message: MailMessage, ids?: string[]): Element =>
    Button(
      {
        variant: "ghost",
        size: "icon",
        class: () => cn("ig-mail-icon-btn ig-mail-star", message.flags.flagged && "is-active"),
        title: message.flags.flagged ? L("ig.mail.unflag") : L("ig.mail.flag"),
        "aria-label": message.flags.flagged ? L("ig.mail.unflag") : L("ig.mail.flag"),
        "aria-pressed": message.flags.flagged ? "true" : "false",
        onclick: (e: MouseEvent) => {
          e.stopPropagation();
          const targetIds = ids ?? [message.id];
          const allFlagged = targetIds.every(
            (id) => getMessages().find((m) => m.id === id)?.flags.flagged,
          );
          updateFlags(targetIds, { flagged: !allFlagged }, false);
        },
      },
      Icon({ name: "star", size: 16 }),
    );

  /* ------------------------------ list toolbar ----------------------------- */
  const visibleIds = (): string[] => listRows().map((row) => row.message.id);

  const selectionSet = (): Set<string> => new Set(selectedIds());

  const toggleAll = (checked: boolean): void => {
    const ids = visibleIds();
    if (checked) selectedIds(Array.from(new Set([...selectedIds(), ...ids])));
    else selectedIds(selectedIds().filter((id) => !ids.includes(id)));
  };

  const bulkBar = (): Element => {
    const count = selectedIds().length;
    const account = currentAccount();
    const current = currentMailbox();
    return Toolbar({ class: "ig-mail-bulk-bar", role: "toolbar", "aria-label": L("ig.mail.selected", { count }) }, [
      h("span", { class: "ig-mail-selected-count" }, t("ig.mail.selected", { count })),
      Toolbar({ group: true }, [
        Tooltip({ trigger: iconButton("check", L("ig.mail.markRead"), () => updateFlags(selectedIds(), { read: true })) }, t("ig.mail.markRead")),
        Tooltip({ trigger: iconButton("mail", L("ig.mail.markUnread"), () => updateFlags(selectedIds(), { read: false })) }, t("ig.mail.markUnread")),
        Tooltip({ trigger: iconButton("star", L("ig.mail.flag"), () => updateFlags(selectedIds(), { flagged: true }), { active: () => selectedIds().some((id) => getMessages().find((m) => m.id === id)?.flags.flagged) }) }, t("ig.mail.flag")),
        DropdownMenu({
          trigger: Button({ variant: "ghost", class: "ig-mail-move-btn" }, [Icon({ name: "folder", size: 16 }), t("ig.mail.moveTo")]),
          items: moveMenuItems(account?.id, current?.id, (target) => moveMessages(selectedIds(), target)),
        }),
        Tooltip({ trigger: iconButton("archive", L("ig.mail.archive"), () => archiveMessages(selectedIds())) }, t("ig.mail.archive")),
        Tooltip({ trigger: iconButton("trash-2", L("ig.mail.delete"), () => requestDeleteMessages(selectedIds()), { danger: true }) }, t("ig.mail.delete")),
        Button({ variant: "ghost", size: "sm", onclick: clearSelection }, t("ig.mail.clearSelection")),
      ]),
    ]);
  };

  const listToolbar = (): Element => {
    const account = currentAccount();
    const box = currentMailbox();
    const rows = listRows();
    const ids = rows.map((row) => row.message.id);
    const set = selectionSet();
    const allChecked = ids.length > 0 && ids.every((id) => set.has(id));
    const someChecked = ids.some((id) => set.has(id));
    return h("div", { class: "ig-mail-list-toolbar" }, [
      Checkbox({
        class: "ig-mail-select-all",
        checked: allChecked,
        indeterminate: someChecked && !allChecked,
        disabled: ids.length === 0,
        "aria-label": L("ig.mail.selectAll"),
        onCheckedChange: (checked) => toggleAll(checked),
      }),
      h("div", { class: "ig-mail-list-heading" }, [
        Button({
          variant: "ghost",
          size: "icon",
          class: "ig-mail-folder-toggle",
          "aria-label": L("ig.mail.toggleFolders"),
          onclick: () => foldersOpen(true),
        }, Icon({ name: "menu", size: 16 })),
        h("span", { class: "ig-mail-folder-name" }, box ? mailboxLabel(box) : L("ig.mail.title")),
      ]),
      Toolbar({ group: true, class: "ig-mail-list-tools" }, [
        Select({
          items: viewItems,
          value: view,
          onValueChange: (v) => view(v as MailView),
          size: "sm",
          class: "ig-mail-view-select",
          "aria-label": L("ig.mail.search"),
        }),
        Select({
          items: sortItems,
          value: sortKey,
          onValueChange: (v) => sortKey(v as SortKey),
          size: "sm",
          class: "ig-mail-sort-select",
          "aria-label": L("ig.mail.sort"),
        }),
        Tooltip({
          trigger: iconButton("rotate-cw", L("ig.mail.refresh"), () => {
            emit({ type: "mail:refresh", accountId: account?.id, mailboxId: box?.id });
          }),
        }, t("ig.mail.refresh")),
        Tooltip({
          trigger: iconButton("check", L("ig.mail.markRead"), () => markAllRead(), {
            disabled: () => ids.length === 0,
          }),
        }, t("ig.mail.markRead")),
      ]),
    ]);
  };

  /* ------------------------------- list rows ------------------------------- */
  const rowToItem = (row: MailRow): ListItem => {
    const message = row.message;
    const sender = mailSenderName(message);
    const own = ownEmails();
    const fromOwn = message.from.some((a) => own.has(mailAddressKey(a)));
    return {
      id: message.id,
      avatar: {
        text: initialsOf(sender),
        alt: sender,
        size: "sm",
      },
      title: fromOwn ? `${L("ig.mail.you")} → ${message.to[0] ? formatMailAddressList(message.to.slice(0, 1)) : ""}` : sender,
      subtitle: message.subject || L("ig.mail.noSubject"),
      description: mailMessagePreview(message),
      time: listDate(message.receivedAt ?? message.sentAt),
      unread: row.unread > 0,
      icons: message.attachments?.length
        ? Icon({ name: "paperclip", size: 14, class: "ig-mail-attach-icon" })
        : undefined,
      tags: row.count > 1 ? [{ label: String(row.count), variant: "secondary" }] : undefined,
      trailing: starButton(message, row.count > 1 ? [message.id] : undefined),
    };
  };

  const listSections = (): ListSection[] => {
    const rows = listRows();
    if (!rows.length) return [];
    if (sortKey() !== "dateDesc" && sortKey() !== "dateAsc") {
      return [{ items: rows.map(rowToItem) }];
    }
    const byMessage = new Map(rows.map((row) => [row.message.id, row]));
    const grouped = mailGroupByDate(rows.map((row) => row.message));
    const groups = sortKey() === "dateAsc" ? [...grouped].reverse() : grouped;
    const sections: ListSection[] = [];
    for (const group of groups) {
      const items = group.messages
        .map((m) => byMessage.get(m.id))
        .filter((row): row is MailRow => row != null)
        .map(rowToItem);
      if (!items.length) continue;
      sections.push({
        id: group.key,
        label: L(BUCKET_KEY[group.key] ?? "ig.mail.older"),
        items,
      });
    }
    // Keep any row that didn't map into a bucket (defensive).
    const placed = new Set(sections.flatMap((s) => s.items.map((i) => i.id)));
    const rest = rows.filter((row) => !placed.has(row.message.id));
    if (rest.length) sections.push({ items: rest.map(rowToItem) });
    return sections;
  };

  /* --------------------------------- reader -------------------------------- */
  const attachmentsFor = (message: MailMessage): MailAttachment[] =>
    (message.attachments ?? []).filter((a) => !a.inline);

  const messageArticle = (message: MailMessage): Element => {
    const sender = message.from[0];
    const attachments = attachmentsFor(message);
    const html = message.bodyHtml;
    const body = html
      ? HtmlContent({
          html,
          allowRemoteImages: allowImages,
          resolveImage: (src: string) => {
            const cid = src.replace(/^cid:/i, "").replace(/^<|>$/g, "");
            const file = message.attachments?.find(
              (a) => a.cid && a.cid.replace(/^<|>$/g, "") === cid,
            );
            return file?.href ?? null;
          },
          class: "ig-mail-body-html",
        })
      : message.bodyText
        ? h("pre", { class: "ig-mail-body-text" }, message.bodyText)
        : h("p", { class: "ig-mail-no-body" }, t("ig.mail.noBody"));
    const ccText = message.cc?.length ? ` · ${L("ig.mail.cc")}: ${formatMailAddressList(message.cc)}` : "";
    return h("article", { class: "ig-mail-message" }, [
      h("header", { class: "ig-mail-message-head" }, [
        Avatar({
          alt: mailSenderName(message),
          text: initialsOf(mailSenderName(message)),
          size: "default",
        }),
        h("div", { class: "ig-mail-message-meta" }, [
          h("div", { class: "ig-mail-message-from" }, [
            h("span", { class: "ig-mail-message-sender" }, mailSenderName(message)),
            sender ? h("span", { class: "ig-mail-message-address" }, `<${sender.email}>`) : null,
          ]),
          h(
            "div",
            { class: "ig-mail-message-recipients" },
            `${L("ig.mail.to")}: ${formatMailAddressList(message.to)}${ccText}`,
          ),
        ]),
        h("time", { class: "ig-mail-message-time" }, fullDate(message.receivedAt ?? message.sentAt)),
      ]),
      h("div", { class: "ig-mail-message-body" }, body),
      attachments.length
        ? h("div", { class: "ig-mail-message-attachments" }, [
            h("div", { class: "ig-mail-attachments-title" }, [
              Icon({ name: "paperclip", size: 14 }),
              t("ig.mail.attachments"),
            ]),
            FileList({ files: attachments, variant: "chips", class: "ig-mail-attachment-chips" }),
          ])
        : null,
    ]);
  };

  const remoteBar = (remote: boolean): Element | null =>
    remote
      ? Toolbar({ class: "ig-mail-remote-bar" }, [
          Icon({ name: "circle-info", size: 14 }),
          h("span", { class: "ig-mail-remote-text" }, () =>
            allowImages() ? L("ig.mail.showImages") : L("ig.mail.remoteImages"),
          ),
          Switch({
            checked: allowImages,
            onCheckedChange: (v) => allowImages(v),
            size: "sm",
            "aria-label": () =>
              allowImages() ? L("ig.mail.hideImages") : L("ig.mail.showImages"),
          }),
        ])
      : null;

  const readerView = (): Element => {
    const active = activeMessage();
    if (!active) {
      return h("div", { class: "ig-mail-reader-empty" }, [
        Empty({
          icon: Icon({ name: "mail", size: 32 }),
          title: t("ig.mail.selectMessage"),
          description: t("ig.mail.selectMessageHint"),
        }),
      ]);
    }
    const messages = readerMessages();
    const current = currentMailbox();
    const subject = active.subject || L("ig.mail.noSubject");
    const remote = messages.some((m) => hasRemoteImages(m.bodyHtml));
    const isDraft = active.flags.draft;
    const account = getAccounts().find((a) => a.id === active.accountId);
    return h("div", { class: "ig-mail-reader-view" }, [
      h("header", { class: "ig-mail-reader-head" }, [
        Button({
          variant: "ghost",
          size: "icon",
          class: "ig-mail-back",
          "aria-label": L("ig.mail.back"),
          title: L("ig.mail.back"),
          onclick: () => openMessage(null),
        }, Icon({ name: "chevron-left", size: 18 })),
        h("h2", { class: "ig-mail-subject" }, subject),
        Toolbar({ group: true, class: "ig-mail-reader-actions" }, [
          Tooltip({ trigger: starButton(active) }, active.flags.flagged ? t("ig.mail.unflag") : t("ig.mail.flag")),
          Tooltip({
            trigger: iconButton(active.flags.read ? "mail" : "inbox", active.flags.read ? L("ig.mail.markUnread") : L("ig.mail.markRead"), () =>
              updateFlags([active.id], { read: !active.flags.read }),
            ),
          }, active.flags.read ? t("ig.mail.markUnread") : t("ig.mail.markRead")),
          DropdownMenu({
            trigger: Button(
              { variant: "ghost", size: "icon", class: "ig-mail-icon-btn", title: L("ig.mail.moveTo"), "aria-label": L("ig.mail.moveTo") },
              Icon({ name: "folder", size: 16 }),
            ),
            items: moveMenuItems(account?.id, current?.id, (target) => moveMessages([active.id], target)),
          }),
          Tooltip({ trigger: iconButton("archive", L("ig.mail.archive"), () => archiveMessages([active.id])) }, t("ig.mail.archive")),
          Tooltip({ trigger: iconButton("trash-2", L("ig.mail.delete"), () => requestDeleteMessages([active.id]), { danger: true }) }, t("ig.mail.delete")),
        ]),
      ]),
      remoteBar(remote),
      h(
        "div",
        { class: "ig-mail-thread" },
        messages.map((message) => messageArticle(message)),
      ),
      h("footer", { class: "ig-mail-reader-footer" }, [
        Toolbar({ class: "ig-mail-reply-bar" }, [
          isDraft
            ? Button(
                { variant: "default", onclick: () => openEditDraft(active) },
                [Icon({ name: "pencil", size: 16 }), t("ig.mail.composeEdit")],
              )
            : null,
          Button(
            { variant: isDraft ? "outline" : "default", onclick: () => openReplyDraft(active, "reply") },
            [Icon({ name: "corner-up-left", size: 16 }), t("ig.mail.reply")],
          ),
          Button(
            { variant: "outline", onclick: () => openReplyDraft(active, "reply-all") },
            [Icon({ name: "users", size: 16 }), t("ig.mail.replyAll")],
          ),
          Button(
            { variant: "outline", onclick: () => openReplyDraft(active, "forward") },
            [Icon({ name: "corner-up-right", size: 16 }), t("ig.mail.forward")],
          ),
        ]),
      ]),
    ]);
  };

  /* ------------------------- detached message window ----------------------- */
  const messageWindowBody = (): Element => {
    const active = messageWindowMessage();
    if (!active) {
      return h("div", { class: "ig-mail-reader-empty" }, [
        Empty({
          icon: Icon({ name: "mail", size: 32 }),
          title: t("ig.mail.emptyFolder"),
        }),
      ]);
    }
    const messages = threadMessagesFor(active);
    const remote = messages.some((m) => hasRemoteImages(m.bodyHtml));
    return h("div", { class: "ig-mail-message-window" }, [
      remoteBar(remote),
      h(
        "div",
        { class: "ig-mail-thread" },
        messages.map((message) => messageArticle(message)),
      ),
    ]);
  };

  const messageWindowFooter = (): Element | null => {
    const active = messageWindowMessage();
    if (!active) return null;
    const isDraft = active.flags.draft;
    return Toolbar({ class: "ig-mail-reply-bar" }, [
      isDraft
        ? Button(
            { variant: "default", onclick: () => openEditDraft(active) },
            [Icon({ name: "pencil", size: 16 }), t("ig.mail.composeEdit")],
          )
        : null,
      Button(
        { variant: isDraft ? "outline" : "default", onclick: () => openReplyDraft(active, "reply") },
        [Icon({ name: "corner-up-left", size: 16 }), t("ig.mail.reply")],
      ),
      Button(
        { variant: "outline", onclick: () => openReplyDraft(active, "reply-all") },
        [Icon({ name: "users", size: 16 }), t("ig.mail.replyAll")],
      ),
      Button(
        { variant: "outline", onclick: () => openReplyDraft(active, "forward") },
        [Icon({ name: "corner-up-right", size: 16 }), t("ig.mail.forward")],
      ),
    ]);
  };

  const messageWindow = (): Element =>
    Winbox(
      {
        open: messageWindowOpen,
        onOpenChange: (open) => {
          if (!open) messageWindowOpen(false);
        },
        title: () => {
          const active = messageWindowMessage();
          return active ? active.subject || L("ig.mail.noSubject") : L("ig.mail.title");
        },
        icon: Icon({ name: "mail", size: 14 }),
        class: "ig-mail-message-dialog",
        defaultSize: { width: 720, height: 640 },
        minWidth: 320,
        minHeight: 300,
        footer: h("div", { class: "ig-mail-window-footer" }, [() => messageWindowFooter()]),
      },
      () => messageWindowBody(),
    );

  /* --------------------------------- compose ------------------------------- */
  const composeFields = (): Element => {
    const current = () => draft();
    const tokenField = (
      key: "to" | "cc" | "bcc",
      labelKey: string,
    ): Element =>
      Field(
        { label: t(labelKey), class: "ig-mail-compose-field" },
        TokenInput({
          value: () => (current()?.[key] ?? []).map(formatMailAddress),
          onValueChange: (values) =>
            updateDraft({ [key]: parseMailAddressList(values.join(", ")) } as Partial<MailDraft>),
          suggestions: () => contactSuggestions(),
          validate: (value) => (parseMailAddress(value) ? true : L("ig.tokenInvalid")),
          placeholder: () => L(labelKey),
          "aria-label": () => L(labelKey),
          class: "ig-mail-token-field",
        }),
      );

    const identityOptions = (): Array<{ value: string; label: string }> =>
      allIdentities()
        .filter((i) => i.accountId === current()?.accountId)
        .map((i) => ({ value: i.id, label: `${i.name} <${i.email}>` }));

    const fromSelect = Select({
      items: identityOptions,
      value: () => current()?.identityId ?? null,
      onValueChange: (id) => {
        const identity = allIdentities().find((i) => i.id === id);
        updateDraft({
          identityId: id,
          from: identity ? { name: identity.name, email: identity.email } : undefined,
        });
      },
      placeholder: L("ig.mail.from"),
      class: "ig-mail-identity-select",
      "aria-label": L("ig.mail.from"),
    });

    const subjectInput = Input({
      value: () => current()?.subject ?? "",
      placeholder: t("ig.mail.subject"),
      "aria-label": () => L("ig.mail.subject"),
      oninput: (e: Event) => updateDraft({ subject: (e.target as HTMLInputElement).value }),
    });

    const editor = Editor({
      value: () => current()?.bodyHtml ?? "",
      placeholder: L("ig.mail.message"),
      onValueChange: (html) =>
        updateDraft({ bodyHtml: html, bodyText: mailPlainText(html) }),
      class: "ig-mail-editor",
    });

    const files = FileList({
      files: () => current()?.attachments ?? [],
      variant: "rows",
      removable: true,
      onRemove: (_file, index) => {
        const list = [...(current()?.attachments ?? [])];
        list.splice(index, 1);
        updateDraft({ attachments: list });
      },
      class: "ig-mail-draft-files",
    });

    return h("div", { class: "ig-mail-compose" }, [
      h("div", { class: "ig-mail-compose-top" }, [
        Field({ label: t("ig.mail.from"), class: "ig-mail-compose-field ig-mail-compose-from" }, fromSelect),
        h("div", { class: "ig-mail-compose-links" }, [
          Button({ variant: "ghost", size: "sm", onclick: () => showCc(!showCc()) }, t("ig.mail.showCc")),
          Button({ variant: "ghost", size: "sm", onclick: () => showBcc(!showBcc()) }, t("ig.mail.showBcc")),
        ]),
      ]),
      tokenField("to", "ig.mail.to"),
      h("div", { class: "ig-mail-compose-cc", style: () => (showCc() ? undefined : { display: "none" }) }, [
        tokenField("cc", "ig.mail.cc"),
      ]),
      h("div", { class: "ig-mail-compose-bcc", style: () => (showBcc() ? undefined : { display: "none" }) }, [
        tokenField("bcc", "ig.mail.bcc"),
      ]),
      Field({ label: t("ig.mail.subject"), class: "ig-mail-compose-field" }, subjectInput),
      h("div", { class: "ig-mail-compose-body" }, editor),
      h("div", { class: "ig-mail-compose-attachments" }, [
        FileUpload({
          hideList: true,
          multiple: true,
          accept,
          label: L("ig.mail.attachFiles"),
          onPick: pickFiles,
          class: "ig-mail-attach",
        }),
        files,
      ]),
      h(
        "div",
        {
          class: "ig-mail-compose-error",
          role: "alert",
          style: () => (composeError() ? undefined : { display: "none" }),
        },
        () => composeError(),
      ),
    ]);
  };

  const composeTitle = (): string => {
    const key =
      composeMode() === "new"
        ? "ig.mail.composeNew"
        : composeMode() === "reply"
          ? "ig.mail.composeReply"
          : composeMode() === "reply-all"
            ? "ig.mail.composeReplyAll"
            : composeMode() === "forward"
              ? "ig.mail.composeForward"
              : "ig.mail.composeEdit";
    return L(key);
  };

  const composeDialog = (): Element =>
    Winbox(
      {
        open: composeOpen,
        onOpenChange: (open) => {
          if (!open) closeCompose();
        },
        title: composeTitle,
        icon: Icon({ name: "pencil", size: 14 }),
        class: "ig-mail-compose-dialog",
        defaultSize: { width: 680, height: 620 },
        minWidth: 320,
        minHeight: 300,
        footer: h("div", { class: "ig-mail-compose-footer" }, [
          Button(
            {
              variant: "ghost",
              class: "ig-mail-discard-btn",
              onclick: () => discardConfirmOpen(true),
            },
            t("ig.mail.discard"),
          ),
          Button({ variant: "outline", onclick: () => saveDraft() }, t("ig.mail.saveDraft")),
          Button({ variant: "default", onclick: sendDraft }, [
            Icon({ name: "send", size: 16 }),
            t("ig.mail.send"),
          ]),
        ]),
      },
      composeFields(),
    );

  /* ------------------------------ confirmations ---------------------------- */
  const deleteConfirmDialog = (): Element =>
    Dialog(
      {
        open: () => pendingDelete() !== null,
        onOpenChange: (open) => {
          if (!open) pendingDelete(null);
        },
        title: () => {
          const pending = pendingDelete();
          if (!pending) return "";
          return pending.ids.length === 1
            ? L("ig.mail.deleteConfirmSingle", {
                subject: pending.subject ?? L("ig.mail.noSubject"),
              })
            : L("ig.mail.deleteConfirmMany", { count: pending.ids.length });
        },
        description: () => {
          const pending = pendingDelete();
          if (!pending) return "";
          return pending.permanent ? L("ig.mail.deletePermanentDesc") : L("ig.mail.deleteTrashDesc");
        },
        footer: h("div", { class: "ig-mail-confirm-footer" }, [
          Button({ variant: "outline", onclick: () => pendingDelete(null) }, t("ig.cancel")),
          Button(
            {
              variant: "error",
              class: "ig-mail-delete-confirm",
              onclick: () => {
                const pending = pendingDelete();
                if (!pending) return;
                pendingDelete(null);
                deleteMessages(pending.ids);
              },
            },
            () => (pendingDelete()?.permanent ? t("ig.mail.deletePermanent")() : L("ig.mail.delete")),
          ),
        ]),
      },
      "",
    );

  const discardDraftDialog = (): Element =>
    Dialog(
      {
        open: discardConfirmOpen,
        onOpenChange: (open) => discardConfirmOpen(open),
        title: t("ig.mail.discardConfirmTitle"),
        description: t("ig.mail.discardConfirmDesc"),
        footer: h("div", { class: "ig-mail-confirm-footer" }, [
          Button({ variant: "outline", onclick: () => discardConfirmOpen(false) }, t("ig.cancel")),
          Button(
            {
              variant: "error",
              class: "ig-mail-discard-confirm",
              onclick: () => discardDraft(),
            },
            t("ig.mail.discard"),
          ),
        ]),
      },
      "",
    );

  /* ------------------------------- sidebar -------------------------------- */
  const folderDrawer = (): Element =>
    Drawer(
      {
        open: foldersOpen,
        onOpenChange: (v) => foldersOpen(v),
        title: t("ig.mail.folders"),
        class: "ig-mail-folder-drawer",
      },
      folderTree(true),
    );

  const sidebar = (): Element =>
    h("aside", { class: "ig-mail-sidebar", "aria-label": L("ig.mail.folders") }, [
      h("div", { class: "ig-mail-brand" }, [
        h("span", { class: "ig-mail-brand-title" }, t("ig.mail.title")),
        Button(
          {
            variant: "default",
            class: "ig-mail-compose-btn",
            disabled: () => getAccounts().length === 0,
            onclick: openNewDraft,
          },
          [Icon({ name: "pencil", size: 16 }), h("span", { class: "ig-mail-compose-btn-label" }, t("ig.mail.compose"))],
        ),
      ]),
      h("div", { class: "ig-mail-account-row" }, [
        Icon({ name: "at-sign", size: 14 }),
        Select({
          items: () => getAccounts().map((a) => ({ value: a.id, label: a.name })),
          value: () => currentAccount()?.id ?? null,
          onValueChange: (id) => selectAccount(id),
          placeholder: L("ig.mail.noAccounts"),
          size: "sm",
          class: "ig-mail-account-select",
          "aria-label": L("ig.mail.account"),
        }),
      ]),
      h("div", { class: "ig-mail-folder-scroll" }, [folderTree()]),
    ]);

  /* ------------------------------- automation ------------------------------ */
  const setSearchText = (value: string): void => {
    const hadQuery = searchText() !== "";
    searchText(value);
    // Clearing the field resets backend-side filters applied on Enter.
    if (hadQuery && value === "") emit({ type: "mail:search", query: buildQuery() });
  };

  const searchField = h("div", { class: "ig-mail-search" }, [
    Input({
      type: "search",
      value: () => searchText(),
      placeholder: L("ig.mail.search"),
      "aria-label": L("ig.mail.search"),
      oninput: (e: Event) => setSearchText((e.target as HTMLInputElement).value),
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "Escape" && searchText()) {
          e.preventDefault();
          setSearchText("");
          return;
        }
        if (e.key === "Enter") emit({ type: "mail:search", query: buildQuery() });
      },
    }),
    () =>
      searchText()
        ? Button(
            {
              variant: "ghost",
              size: "icon",
              class: "ig-mail-search-clear",
              "aria-label": L("ig.clear"),
              onclick: () => setSearchText(""),
            },
            Icon({ name: "x", size: 14 }),
          )
        : null,
  ]);

  /* -------------------------------- list pane ------------------------------ */
  const listPane = (): Element =>
    h("section", { class: "ig-mail-list-pane", "aria-label": L("ig.mail.title") }, [
      h("div", { class: "ig-mail-topbar" }, [
        searchField,
        Toolbar({ group: true, class: "ig-mail-topbar-tools" }, [
          Tooltip({
            trigger: iconButton("plus", L("ig.mail.compose"), openNewDraft, {
              class: "ig-mail-mobile-compose",
              disabled: () => getAccounts().length === 0,
            }),
          }, t("ig.mail.compose")),
        ]),
      ]),
      () => (selectedIds().length > 0 ? bulkBar() : listToolbar()),
      h(
        "div",
        { class: "ig-mail-list-body", role: "region", "aria-label": L("ig.mail.title") },
        () => {
          if (readProp(loading, false)) {
            return h(
              "div",
              { class: "ig-mail-list-loading", role: "status", "aria-busy": "true" },
              [Spinner({ label: L("ig.loading") })],
            );
          }
          const rows = listSections();
          if (!rows.length) {
            return Empty({
              icon: Icon({ name: "inbox", size: 32 }),
              title: t("ig.mail.emptyFolder"),
              description: t("ig.mail.emptyFolderHint"),
              action: Button({ variant: "outline", size: "sm", onclick: openNewDraft }, t("ig.mail.compose")),
            });
          }
          return h("div", { class: "ig-mail-list-wrap" }, [
            List({
              sections: listSections,
              selected: () => messageState.read(),
              onSelect: (id) => openMessage(id),
              onDoubleClick: (id) => openMessageWindow(id),
              selectedIds: selectedIds,
              onSelectionChange: (ids) => selectedIds(ids),
              class: "ig-mail-message-list",
            }),
          ]);
        },
      ),
    ]);

  /* ---------------------------------- root --------------------------------- */
  const body = (): Element =>
    Resizable({
      orientation: "horizontal",
      defaultSize: 38,
      min: 28,
      max: 68,
      class: "ig-mail-split",
      first: listPane(),
      second: h(
        "section",
        { class: "ig-mail-reader", "aria-label": L("ig.mail.message") },
        () => readerView(),
      ),
    });

  const root = h(
    "div",
    {
      ...rest,
      class: () => cn("ig-mail", fill && "ig-mail--fill", typeof cls === "function" ? cls() : cls),
      "data-has-message": () => (messageState.read() ? "true" : "false"),
      "aria-label": L("ig.mail.title"),
    },
    [sidebar(), h("div", { class: "ig-mail-body" }, body()), folderDrawer(), messageWindow(), composeDialog(), deleteConfirmDialog(), discardDraftDialog()],
  ) as HTMLElement;

  /* ------------------------- global keyboard shortcuts --------------------- */
  if (typeof document !== "undefined") {
    const isEditable = (el: Element | null): boolean =>
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement ||
      (el instanceof HTMLElement && el.isContentEditable);

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (draft()) return;
      if (!root.isConnected) return;
      const activeEl = document.activeElement;
      if (isEditable(activeEl)) return;
      if (activeEl && activeEl !== document.body && !root.contains(activeEl)) return;

      const message = activeMessage();
      const target = e.target as Element | null;
      if (target && isEditable(target)) return;
      const key = e.key;

      if (key === "/") {
        e.preventDefault();
        root.querySelector<HTMLInputElement>(".ig-mail-search input")?.focus();
        return;
      }
      if (key === "c") {
        e.preventDefault();
        openNewDraft();
        return;
      }
      if (key === "j" || key === "k") {
        const rows = listRows();
        if (!rows.length) return;
        e.preventDefault();
        const current = messageState.read();
        let index = rows.findIndex((row) => row.message.id === current);
        if (index < 0) index = key === "j" ? -1 : 0;
        const next = rows[(index + (key === "j" ? 1 : -1) + rows.length) % rows.length];
        if (next) openMessage(next.message.id);
        return;
      }
      if (!message) return;
      if (key === "u") {
        e.preventDefault();
        updateFlags([message.id], { read: !message.flags.read });
      } else if (key === "s") {
        e.preventDefault();
        updateFlags([message.id], { flagged: !message.flags.flagged });
      } else if (key === "e") {
        e.preventDefault();
        archiveMessages([message.id]);
      } else if (key === "Delete" || key === "#") {
        e.preventDefault();
        requestDeleteMessages([message.id]);
      } else if (key === "r") {
        e.preventDefault();
        openReplyDraft(message, "reply");
      } else if (key === "a") {
        e.preventDefault();
        openReplyDraft(message, "reply-all");
      } else if (key === "f") {
        e.preventDefault();
        openReplyDraft(message, "forward");
      }
    };
    document.addEventListener("keydown", onKeyDown);
    onCleanup(root, () => document.removeEventListener("keydown", onKeyDown));
  }

  return root;
}

/** Convenience messenger label helpers re-exported for app headers. */
export { mailReplySubject, mailForwardSubject };
