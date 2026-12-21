import { h, signal } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import { onCleanup } from "../primitives/dom.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { sameDay, toISO } from "../core/dates.ts";
import { formatFileSize } from "../core/format.ts";
import { relativeTime } from "../core/time.ts";
import { formatWith } from "../lang/format.ts";
import { t } from "../lang/index.ts";
import { AspectRatio } from "./aspect-ratio.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarPresence, AvatarProps } from "./avatar.ts";
import { Button } from "./button.ts";
import { Dialog } from "./dialog.ts";
import { EmojiPicker } from "./emoji-picker.ts";
import { Fab } from "./fab.ts";
import { Icon } from "./icon.ts";
import { Textarea } from "./input.ts";
import { List } from "./list.ts";
import type { ListItem } from "./list.ts";
import { messageNode } from "./message.ts";
import type {
  MessageFile,
  MessageFormat,
  MessageItem,
  MessageReply,
} from "./message.ts";
import { Popover } from "./popover.ts";
import { Spinner } from "./spinner.ts";

export type ChatPresence = AvatarPresence;

/** Author metadata resolved by `authors[item.author]`. */
export interface ChatAuthor {
  name?: Child;
  avatar?: AvatarProps | Child;
  presence?: PropValue<ChatPresence>;
  lastSeen?: PropValue<Date | string | number>;
}

/** A conversation/channel shown in the sidebar. */
export interface ChatChannel {
  id: string;
  kind?: "dm" | "group" | "channel";
  name?: Child;
  /** For DMs, links to `authors` for avatar/presence fallback. */
  author?: string;
  avatar?: AvatarProps | Child;
  presence?: PropValue<ChatPresence>;
  lastSeen?: PropValue<Date | string | number>;
  description?: Child;
  time?: Child;
  unread?: PropValue<number>;
  muted?: PropValue<boolean>;
}

/** One message of a Chat conversation: a MessageItem plus identity and date. */
export interface ChatItem extends MessageItem {
  /** Stable id for the message. */
  id: string;
  /** Sender id; compared with `me` to pick the side and group consecutive
   * messages from the same author. */
  author?: string;
  /** Timestamp used for day separators and the default time label. */
  createdAt?: Date | string | number;
  /** Optional channel/conversation id for filtering when `channels` is used. */
  channelId?: string;
  /** User ids who read this message (group read receipts). */
  readBy?: PropValue<string[]>;
  /** Id of the quoted/replied message. */
  replyTo?: string | { id: string };
}

/** Payload passed to `onSend`. */
export interface ChatDraft {
  text: string;
  files?: File[];
  replyTo?: string;
}

/** Convenience shape for the chat header bar. Pass any Child as `header` instead
 * when you need a completely custom bar. */
export interface ChatHeader {
  avatar?: AvatarProps | Child;
  title?: Child;
  subtitle?: Child;
  actions?: Child | Child[];
}

export interface ChatProps {
  /** The conversation (controlled). Chat never mutates this list. */
  items?: PropValue<ChatItem[]>;
  /** Id of the current user. Items authored by `me` align to the end. */
  me?: PropValue<string>;
  /** Author registry used to resolve names, avatars and presence. */
  authors?: PropValue<Record<string, ChatAuthor>>;
  /** Channel/conversation list rendered in a left sidebar. */
  channels?: PropValue<ChatChannel[]>;
  /** Active channel id (controlled). */
  activeChannel?: PropValue<string | null>;
  onSelectChannel?: (id: string) => void;
  /** Called when the active conversation should be marked as read. */
  onMarkRead?: (channelId?: string) => void;
  /** Optional header bar: a `{ avatar, title, subtitle, actions }` object or
   * any custom node. When channels are used and no header is provided, Chat
   * builds one from the active channel. */
  header?: ChatHeader | Child;
  /** Typing row under the message list: `true` shows dots, a string shows dots + text. */
  typing?: PropValue<boolean | string>;
  /** Distance (px) from the bottom that still counts as "pinned". Default: 64. */
  threshold?: PropValue<number>;
  /** How string message content is rendered. Default "plain". */
  format?: PropValue<MessageFormat>;
  /** Composer placeholder. */
  placeholder?: PropValue<string>;
  /** Render the composer. Default true. */
  editable?: PropValue<boolean>;
  /** Disable the composer controls while keeping them visible. */
  disabled?: PropValue<boolean>;
  /** Show day separators when items carry `createdAt`. Default true. */
  showDaySeparators?: PropValue<boolean>;
  /** Show avatars derived from `author` / `avatar`. Default true. */
  showAvatars?: PropValue<boolean>;
  /** Show the attachment button and file drop. Default false. */
  attachments?: PropValue<boolean>;
  /** Show the emoji picker button. Default false. */
  emoji?: PropValue<boolean>;
  /** Show a shared-files toggle in the header when there are files. Default true. */
  sharedFiles?: PropValue<boolean>;
  /** Maximum composer length in characters. */
  maxLength?: number;
  /** Called when the user sends the composer draft. */
  onSend?: (draft: ChatDraft) => void | Promise<void>;
  /** Notified when the draft goes from empty to non-empty and back. */
  onTyping?: (typing: boolean) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

interface PendingEntry {
  id: number;
  text: string;
  files: File[];
  replyTo?: string;
  status: "sending" | "error";
}

const isHeaderConfig = (value: unknown): value is ChatHeader =>
  value != null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  !(typeof Node !== "undefined" && value instanceof Node) &&
  ("title" in value || "avatar" in value || "subtitle" in value || "actions" in value);

const toDate = (value: unknown): Date | null => {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value as string | number);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dayLabel = (date: Date): string => {
  const today = new Date();
  if (sameDay(date, today)) return t("sp.today")();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, yesterday)) return t("sp.yesterday")();
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  if (date.getFullYear() !== today.getFullYear()) opts.year = "numeric";
  return formatWith(date, opts);
};

const replyIdOf = (replyTo: ChatItem["replyTo"]): string | undefined =>
  typeof replyTo === "string" ? replyTo : replyTo?.id;

const textOf = (content: unknown): string => {
  if (typeof content === "string") return content;
  if (typeof content === "number") return String(content);
  if (Array.isArray(content)) return content.map(textOf).join(" ").trim();
  return "";
};

const snippet = (content: unknown, max = 80): string => {
  const text = textOf(content).replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

const presenceLabel = (presence: ChatPresence | undefined, lastSeen: unknown): string => {
  if (presence === "online") return t("sp.online")();
  if (presence === "away") return t("sp.away")();
  const d = toDate(lastSeen);
  if (d) return `${t("sp.lastSeen")()} ${relativeTime(d)}`;
  return "";
};

const authorName = (author: ChatAuthor | undefined, fallback: string): Child =>
  author?.name ?? fallback;

const authorAvatar = (
  author: ChatAuthor | undefined,
  fallback: string,
  presence?: ChatPresence,
): AvatarProps | Child => {
  if (author?.avatar != null) {
    if (isChildArg(author.avatar)) return author.avatar as Child;
    return { ...(author.avatar as AvatarProps), presence: presence ?? readProp(author.presence) };
  }
  const text = typeof author?.name === "string" ? author.name : fallback;
  return { text: text.slice(0, 2).toUpperCase(), alt: String(text), presence };
};

const fileKind = (file: File | MessageFile): string => {
  const type = "type" in file ? file.type : "";
  const name = "name" in file ? file.name : "";
  if (type?.startsWith("image/")) return "image";
  if (/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name)) return "image";
  return "file";
};

const fileUrl = (file: File | MessageFile): string | undefined => {
  if (file instanceof File) return URL.createObjectURL(file);
  return (file as { url?: string; href?: string }).url ?? (file as { href?: string }).href;
};

const renderHeader = (header: ChatHeader | Child, extraActions?: Child[]): Element => {
  if (!isHeaderConfig(header)) {
    return h("div", { class: "sp-chat-header sp-chat-header--custom" }, header as Child);
  }
  const avatar =
    header.avatar != null && header.avatar !== false
      ? h(
          "div",
          { class: "sp-chat-header-avatar" },
          isChildArg(header.avatar)
            ? (header.avatar as Child)
            : Avatar(header.avatar as AvatarProps),
        )
      : null;
  const meta = h("div", { class: "sp-chat-header-meta" }, [
    header.title != null ? h("div", { class: "sp-chat-header-title" }, header.title) : null,
    header.subtitle != null && header.subtitle !== false && header.subtitle !== ""
      ? h("div", { class: "sp-chat-header-subtitle" }, header.subtitle)
      : null,
  ]);
  const actionsChildren = [
    ...(extraActions ?? []),
    ...(header.actions == null ? [] : Array.isArray(header.actions) ? header.actions : [header.actions]),
  ].filter((x) => x != null && x !== false);
  const actions = actionsChildren.length > 0 ? h("div", { class: "sp-chat-header-actions" }, actionsChildren) : null;
  return h("div", { class: "sp-chat-header" }, [avatar, meta, actions]);
};

/**
 * Chat — a complete, controlled conversation component: optional channel sidebar,
 * header with presence, message list (day separators, grouping, reply/quote,
 * read receipts), shared-files panel, drag-and-drop attachments, and composer.
 */
export function Chat(props: ChatProps = {}): Element {
  const {
    items,
    me,
    authors,
    channels,
    activeChannel,
    onSelectChannel,
    onMarkRead,
    header,
    typing,
    threshold,
    format,
    placeholder,
    editable,
    disabled,
    showDaySeparators,
    showAvatars,
    attachments,
    emoji,
    sharedFiles,
    maxLength,
    onSend,
    onTyping,
    class: cls,
    ...rest
  } = props as ChatProps;

  const getItems = (): ChatItem[] => {
    const value = readProp(items);
    return Array.isArray(value) ? value : [];
  };
  const authorMap = (): Record<string, ChatAuthor> => readProp(authors) ?? {};
  const channelList = (): ChatChannel[] => {
    const v = readProp(channels);
    return Array.isArray(v) ? v : [];
  };
  const hasChannels = () => channelList().length > 0 || channels !== undefined;
  const activeId = () => {
    const v = readProp(activeChannel);
    if (v !== undefined) return v ?? null;
    return internalActive();
  };
  const internalActive = signal<string | null>(null);
  const setActive = (id: string) => {
    if (readProp(activeChannel) === undefined) internalActive(id);
    onSelectChannel?.(id);
    onMarkRead?.(id);
  };

  const visibleItems = () => {
    const list = getItems();
    const cid = activeId();
    const useFilter = hasChannels() && cid != null && list.some((m) => m.channelId != null);
    return useFilter ? list.filter((m) => m.channelId === cid) : list;
  };

  const getThreshold = () => Math.max(0, readProp(threshold, 64));
  const getFormat = () => readProp(format, "plain");
  const allowDaySeparators = () => readProp(showDaySeparators, true);
  const allowAvatars = () => readProp(showAvatars, true);
  const allowAttachments = () => readProp(attachments, false);
  const allowEmoji = () => readProp(emoji, false);
  const allowFilesPanel = () => readProp(sharedFiles, true);
  const isEditable = () => readProp(editable, true);
  const isDisabled = () => readProp(disabled, false);

  const isAtBottom = signal(true);
  const unread = signal(0);
  const draft = signal("");
  const files = signal<File[]>([]);
  const pending = signal<PendingEntry[]>([]);
  const replyingTo = signal<ChatItem | null>(null);
  const filesPanelOpen = signal(false);
  const dragOver = signal(false);
  const lightbox = signal<{ images: { src: string; alt: string }[]; index: number } | null>(null);
  let pendingSeq = 0;
  let wasTyping = false;
  let lastLength = 0;
  let lastChannelSeen: string | null = null;
  let area: HTMLElement | undefined;
  let inputEl: HTMLTextAreaElement | undefined;

  const emitTyping = (next: boolean): void => {
    if (next === wasTyping) return;
    wasTyping = next;
    onTyping?.(next);
  };

  const distanceToBottom = (el: HTMLElement): number =>
    el.scrollHeight - el.scrollTop - el.clientHeight;

  const pinState = (el: HTMLElement): void => {
    const atBottom = distanceToBottom(el) <= getThreshold();
    isAtBottom(atBottom);
    if (atBottom) unread(0);
  };

  const scrollToLatest = (behavior: ScrollBehavior = "smooth"): void => {
    if (!area) return;
    unread(0);
    if (behavior === "smooth") {
      area.scrollTo({ top: area.scrollHeight, behavior: "smooth" });
      return;
    }
    area.scrollTop = area.scrollHeight;
  };

  const resizeInput = (): void => {
    if (!inputEl) return;
    inputEl.style.height = "auto";
    const next = Math.min(inputEl.scrollHeight, 160);
    inputEl.style.height = `${next}px`;
    inputEl.style.overflowY = inputEl.scrollHeight > 160 ? "auto" : "hidden";
  };

  const syncDraft = (value: string): void => {
    draft(value);
    emitTyping(value.trim().length > 0);
    requestAnimationFrame(resizeInput);
  };

  const insertEmoji = (char: string): void => {
    if (!inputEl) {
      syncDraft(draft() + char);
      return;
    }
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? start;
    const raw = inputEl.value.slice(0, start) + char + inputEl.value.slice(end);
    const next = maxLength != null ? raw.slice(0, maxLength) : raw;
    draft(next);
    inputEl.value = next;
    emitTyping(next.trim().length > 0);
    requestAnimationFrame(() => {
      if (!inputEl) return;
      const caret = Math.min(start + char.length, next.length);
      inputEl.focus();
      inputEl.setSelectionRange(caret, caret);
      resizeInput();
    });
  };

  const addFiles = (list: FileList | File[] | null): void => {
    if (!list || list.length === 0) return;
    files([...files(), ...Array.from(list)]);
  };

  const removeFile = (index: number): void => {
    files(files().filter((_, i) => i !== index));
  };

  const resolveAuthor = (id: string | undefined): ChatAuthor | undefined =>
    id ? authorMap()[id] : undefined;

  const resolveName = (id: string | undefined): string => {
    if (!id) return "";
    const a = resolveAuthor(id);
    return typeof a?.name === "string" ? a.name : id;
  };

  const resolveReply = (item: ChatItem): MessageReply | undefined => {
    const id = replyIdOf(item.replyTo);
    if (!id) return undefined;
    const target = getItems().find((m) => m.id === id);
    if (!target) return { content: t("sp.messageUnavailable")() };
    const who = target.author && target.author === readProp(me) ? t("sp.you")() : resolveName(target.author);
    const text = snippet(target.content) || (target.file ? t("sp.attachment")() : "");
    return {
      author: who,
      content: text,
      onClick: () => scrollToMessage(id),
    };
  };

  const scrollToMessage = (id: string): void => {
    if (!area) return;
    const node = area.querySelector<HTMLElement>(`[data-chat-id="${CSS.escape(id)}"]`);
    if (!node) return;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    node.classList.add("sp-chat-message--flash");
    setTimeout(() => node.classList.remove("sp-chat-message--flash"), 900);
  };

  const openLightbox = (images: { src: string; alt: string }[], index: number): void => {
    lightbox({ images, index });
  };
  const closeLightbox = (): void => lightbox(null);
  const stepLightbox = (delta: number): void => {
    const lb = lightbox();
    if (!lb) return;
    const len = lb.images.length;
    lightbox({ ...lb, index: (lb.index + delta + len) % len });
  };

  const sharedEntries = () => {
    const out: { kind: "image" | "file"; name: string; url?: string; size?: number; file?: File | MessageFile }[] = [];
    for (const item of visibleItems()) {
      const filesList = item.file == null ? [] : Array.isArray(item.file) ? item.file : [item.file];
      for (const f of filesList) {
        const k = fileKind(f);
        out.push({ kind: k === "image" ? "image" : "file", name: f.name, url: fileUrl(f), size: f.size, file: f });
      }
      if (item.image != null) {
        const img = typeof item.image === "string" ? { src: item.image, alt: "" } : item.image;
        out.push({ kind: "image", name: img.alt || "image", url: img.src });
      }
    }
    return out;
  };

  const buildReadBy = (item: ChatItem): Child => {
    const ids = readProp(item.readBy);
    const meId = readProp(me);
    if (!Array.isArray(ids) || ids.length === 0) return null;
    const others = ids.filter((id) => id && id !== meId);
    if (others.length === 0) return null;
    const names = others.map((id) => resolveName(id));
    const label = others.length === 1 ? t("sp.readByOne", { name: (names[0] ?? '') })() : t("sp.readByCount", { count: String(others.length) })();
    const trigger = h(
      "button",
      { type: "button", class: "sp-chat-readby", "aria-label": t("sp.readBy")() },
      label,
    );
    return Popover(
      { trigger },
      h(
        "div",
        { class: "sp-chat-readby-list" },
        others.map((id) => {
          const a = resolveAuthor(id);
          const p = readProp(a?.presence);
          return h("div", { class: "sp-chat-readby-row" }, [
            h("span", { class: "sp-chat-readby-avatar" }, isChildArg(a?.avatar) ? (a?.avatar as Child) : Avatar({ ...(a?.avatar as AvatarProps ?? { text: resolveName(id).slice(0, 2).toUpperCase(), alt: resolveName(id) }), size: "sm", presence: p })),
            h("span", { class: "sp-chat-readby-name" }, resolveName(id)),
          ]);
        }),
      ),
    );
  };

  const updatePending = (change: (list: PendingEntry[]) => PendingEntry[]): void => {
    pending(change(pending()));
  };

  const markPendingError = (id: number): void => {
    updatePending((list) => list.map((entry) => (entry.id === id ? { ...entry, status: "error" } : entry)));
  };

  const runSend = (entry: PendingEntry): void => {
    if (!onSend) return;
    const payload: ChatDraft = { text: entry.text };
    if (entry.files.length > 0) payload.files = entry.files;
    if (entry.replyTo) payload.replyTo = entry.replyTo;
    const finish = (): void => {
      updatePending((list) => list.filter((p) => p.id !== entry.id));
    };
    try {
      const result = onSend(payload);
      if (result && typeof (result as Promise<void>).then === "function") {
        (result as Promise<void>).then(finish, () => markPendingError(entry.id));
      } else {
        finish();
      }
    } catch {
      markPendingError(entry.id);
    }
  };

  const submit = (): void => {
    if (!onSend || isDisabled() || !isEditable()) return;
    const text = draft().trim();
    const selectedFiles = files();
    if (!text && selectedFiles.length === 0) return;
    const reply = replyingTo();
    const entry: PendingEntry = {
      id: ++pendingSeq,
      text,
      files: selectedFiles,
      replyTo: reply?.id,
      status: "sending",
    };
    draft("");
    files([]);
    replyingTo(null);
    if (inputEl) inputEl.value = "";
    emitTyping(false);
    resizeInput();
    pending([...pending(), entry]);
    runSend(entry);
  };

  const retry = (id: number): void => {
    const entry = pending().find((p) => p.id === id);
    if (!entry || entry.status !== "error") return;
    updatePending((list) => list.map((p) => (p.id === id ? { ...p, status: "sending" } : p)));
    runSend(entry);
  };

  const onComposerKeydown = (e: KeyboardEvent): void => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    submit();
  };

  let lastMarked: string | null | undefined = undefined;
  const markReadIfNeeded = (id: string | null): void => {
    if (!id || !onMarkRead) return;
    if (lastMarked === id) return;
    lastMarked = id;
    onMarkRead(id);
  };

  const renderMessages = (): Element[] => {
    const next: Element[] = [];
    const all = getItems();
    const visible = visibleItems();
    const fmt = getFormat();
    const meId = readProp(me);
    const showDays = allowDaySeparators();
    const showAvatar = allowAvatars();
    const cid = activeId();
    const isGroup = (() => {
      if (!cid) return visible.some((m) => !!m.author && m.author !== meId);
      const ch = channelList().find((c) => c.id === cid);
      if (ch?.kind) return ch.kind === "group" || ch.kind === "channel";
      const authorsSeen = new Set(visible.map((m) => m.author).filter(Boolean));
      return authorsSeen.size > 2;
    })();

    let lastDay: string | undefined;
    let lastAuthor: string | undefined;
    let lastTime: number | undefined;

    visible.forEach((item, index) => {
      const date = toDate(item.createdAt);
      const day = date ? toISO(date) : undefined;
      if (showDays && day && day !== lastDay) {
        next.push(h("div", { class: "sp-chat-day" }, h("span", { class: "sp-chat-day-label" }, dayLabel(date!))));
        lastAuthor = undefined;
        lastTime = undefined;
      }
      lastDay = day ?? lastDay;

      const itemAuthor = item.author;
      const mine = !!meId && itemAuthor === meId;
      const align = item.align ?? (mine ? "end" : "start");
      const ts = date?.getTime();
      const continued =
        !showDays || (itemAuthor != null && itemAuthor === lastAuthor && lastTime != null && ts != null && Math.abs(ts - lastTime) < 5 * 60 * 1000);
      // but don't continue across day separator
      const prev = index > 0 ? visible[index - 1] : undefined;
      const prevDay = prev ? toDate(prev.createdAt) : null;
      const sameDayAsPrev = !showDays || !date || !prevDay ? true : sameDay(date, prevDay);
      const isContinuation = !!continued && sameDayAsPrev && itemAuthor != null && itemAuthor === lastAuthor;

      const a = resolveAuthor(itemAuthor);
      const presence = readProp(a?.presence);
      const avatar = showAvatar && !mine && itemAuthor
        ? (item.avatar ?? (isContinuation ? undefined : authorAvatar(a, itemAuthor, presence)))
        : item.avatar;
      // hide avatar on continuation but keep spacing? we rely on CSS grouping; easier to pass null when continuation
      const avatarValue = isContinuation && !item.avatar ? null : avatar;
      const showName = isGroup && !mine && !isContinuation && itemAuthor;
      const headerName = showName ? (item.header ?? authorName(a, itemAuthor!)) : item.header;
      const time = item.time ?? (date ? formatWith(date, { hour: "2-digit", minute: "2-digit" }) : undefined);

      const reply = resolveReply(item);
      const readBy = mine ? buildReadBy(item) : null;
      const footerChildren = [
        ...((item.footer == null ? [] : Array.isArray(item.footer) ? item.footer : [item.footer]).filter(Boolean) as Child[]),
        ...(readBy ? [readBy] : []),
      ];

      const msg = messageNode(
        {
          ...item,
          align,
          avatar: avatarValue as any,
          header: headerName,
          time,
          reply,
          footer: footerChildren.length > 0 ? footerChildren : item.footer,
        },
        fmt,
      );
      msg.setAttribute("data-chat-id", item.id);
      if (isContinuation) msg.setAttribute("data-continued", "true");
      if (mine) msg.classList.add("sp-chat-message--mine");

      // reply action
      const row = h("div", { class: "sp-chat-message-row" }, [
        msg,
        isEditable() && onSend
          ? h(
              "div",
              { class: "sp-chat-message-actions" },
              Button(
                {
                  variant: "ghost",
                  size: "icon",
                  class: "sp-chat-message-action",
                  "aria-label": t("sp.reply")(),
                  onclick: (e: Event) => {
                    e.preventDefault();
                    replyingTo(item);
                    requestAnimationFrame(() => inputEl?.focus());
                  },
                },
                Icon({ name: "corner-up-left", size: 16 }),
              ),
            )
          : null,
      ]);
      next.push(row);

      lastAuthor = itemAuthor;
      lastTime = ts ?? lastTime;
    });

    // pending
    for (const entry of pending()) {
      const avatarValue = showAvatar ? authorAvatar(resolveAuthor(readProp(me)), readProp(me) ?? "me") : undefined;
      const content: Child[] = [];
      if (entry.text) content.push(entry.text);
      if (entry.files.length > 0) {
        content.push(
          h(
            "div",
            { class: "sp-chat-pending-files" },
            entry.files.map((f) => h("span", { class: "sp-chat-pending-file" }, f.name)),
          ),
        );
      }
      const msg = messageNode(
        {
          align: "end",
          avatar: avatarValue as any,
          variant: "muted",
          content: content.length === 1 ? content[0] : content,
          footer:
            entry.status === "error"
              ? h("span", { class: "sp-chat-pending-status sp-chat-pending-error" }, [
                  h("span", {}, t("sp.sendFailed")()),
                  h(
                    "button",
                    { type: "button", class: "sp-chat-retry", onclick: () => retry(entry.id) },
                    t("sp.retry")(),
                  ),
                ])
              : h("span", { class: "sp-chat-pending-status" }, [
                  Spinner({ size: "sm" }),
                  h("span", {}, t("sp.sending")()),
                ]),
        },
        "plain",
      );
      msg.classList.add("sp-chat-message--pending");
      next.push(h("div", { class: "sp-chat-message-row" }, [msg]));
    }

    const cidNow = activeId();
    const atBottom = isAtBottom();
    if (area) {
      if (atBottom) {
        requestAnimationFrame(() => {
          if (!area) return;
          area.scrollTop = area.scrollHeight;
        });
      } else {
        const delta = visible.length - lastLength;
        if (delta > 0 && lastChannelSeen === cidNow) unread(unread() + delta);
      }
    }
    if (atBottom) markReadIfNeeded(cidNow);
    if (lastChannelSeen !== cidNow) {
      unread(0);
      requestAnimationFrame(() => scrollToLatest("auto"));
    }
    lastLength = visible.length;
    lastChannelSeen = cidNow;
    return next;
  };

  // channel sidebar
  const channelItems = (): ListItem[] =>
    channelList().map((ch) => {
      const a = resolveAuthor(ch.author);
      const presence = readProp(ch.presence ?? a?.presence);
      const ls = ch.lastSeen ?? a?.lastSeen;
      const avatar = ch.avatar ?? a?.avatar ?? (ch.author ? { text: String(ch.author).slice(0, 2).toUpperCase(), alt: String(ch.author) } : undefined);
      const avatarValue = isChildArg(avatar)
        ? avatar
        : ({ ...(avatar as AvatarProps), presence: presence ?? readProp((avatar as AvatarProps)?.presence) } as AvatarProps);
      const unreadCount = readProp(ch.unread) ?? 0;
      return {
        id: ch.id,
        avatar: avatarValue as any,
        title: ch.name ?? a?.name ?? ch.id,
        description: ch.description,
        time: ch.time ?? (ls ? relativeTime(readProp(ls) as any) : undefined),
        icons: readProp(ch.muted) ? Icon({ name: "eye-off", size: 14 }) : undefined,
        unread: unreadCount > 0,
        trailing:
          unreadCount > 0
            ? h("span", { class: "sp-chat-channel-badge" }, unreadCount > 99 ? "99+" : String(unreadCount))
            : undefined,
      };
    });

  const sidebarEl = h("aside", { class: "sp-chat-sidebar", hidden: () => !hasChannels() }, [
    h("div", { class: "sp-chat-sidebar-header" }, () => t("sp.channels")()),
    List({
      class: "sp-chat-channel-list",
      items: channelItems,
      selected: () => activeId(),
      onSelect: (id) => setActive(id),
    }),
  ]);

  // header
  const buildAutoHeader = (): ChatHeader | Child | null => {
    if (header != null) return header as ChatHeader | Child;
    const cid = activeId();
    if (!cid) return null;
    const ch = channelList().find((c) => c.id === cid);
    if (!ch) return null;
    const a = resolveAuthor(ch.author);
    const presence = readProp(ch.presence ?? a?.presence);
    const ls = readProp(ch.lastSeen ?? a?.lastSeen);
    const avatar = ch.avatar ?? a?.avatar ?? (ch.author ? { text: String(ch.author).slice(0, 2).toUpperCase(), alt: String(ch.author) } : undefined);
    const avatarValue = isChildArg(avatar)
      ? avatar
      : ({ ...(avatar as AvatarProps), presence } as AvatarProps);
    const subtitle = () => {
      const p = readProp(ch.presence ?? a?.presence);
      const last = readProp(ch.lastSeen ?? a?.lastSeen);
      const label = presenceLabel(p, last);
      return label || (ch.description ?? "");
    };
    return {
      avatar: avatarValue as any,
      title: ch.name ?? a?.name ?? cid,
      subtitle,
    };
  };

  const extraHeaderActions = (): Child[] => {
    const actions: Child[] = [];
    if (allowFilesPanel()) {
      actions.push(
        Button(
          {
            variant: "ghost",
            size: "icon",
            "aria-label": t("sp.sharedFiles")(),
            "aria-pressed": () => filesPanelOpen(),
            onclick: () => filesPanelOpen(!filesPanelOpen()),
          },
          Icon({ name: "paperclip", size: 18 }),
        ),
      );
    }
    return actions;
  };

  const headerNode = () => {
    const hdef = buildAutoHeader();
    if (!hdef) {
      const extras = extraHeaderActions();
      return extras.length > 0 ? h("div", { class: "sp-chat-header" }, [h("div", { class: "sp-chat-header-meta" }), h("div", { class: "sp-chat-header-actions" }, extras)]) : null;
    }
    return renderHeader(hdef, extraHeaderActions());
  };

  // shared files panel
  const filesPanel = () =>
    h("div", { class: "sp-chat-files", hidden: () => !filesPanelOpen() }, () => {
      const entries = sharedEntries();
      if (entries.length === 0) return h("div", { class: "sp-chat-empty" }, t("sp.noSharedFiles")());
      const images = entries.filter((e) => e.kind === "image" && e.url);
      const docs = entries.filter((e) => e.kind !== "image");
      return h("div", { class: "sp-chat-files-body" }, [
        images.length > 0
          ? h("div", { class: "sp-chat-files-section" }, [
              h("div", { class: "sp-chat-files-title" }, t("sp.media")()),
              h(
                "div",
                { class: "sp-chat-files-grid" },
                images.map((img, i) =>
                  h(
                    "button",
                    {
                      type: "button",
                      class: "sp-chat-files-thumb",
                      onclick: () => openLightbox(images.map((x) => ({ src: x.url!, alt: x.name })), i),
                    },
                    AspectRatio({ ratio: 1 }, h("img", { src: img.url, alt: img.name, loading: "lazy" })),
                  ),
                ),
              ),
            ])
          : null,
        docs.length > 0
          ? h("div", { class: "sp-chat-files-section" }, [
              h("div", { class: "sp-chat-files-title" }, t("sp.files")()),
              h(
                "div",
                { class: "sp-chat-files-list" },
                docs.map((f) =>
                  h("a", { class: "sp-chat-file-row", href: f.url, target: "_blank", rel: "noopener noreferrer" }, [
                    Icon({ name: "file", size: 16 }),
                    h("span", { class: "sp-chat-file-name" }, f.name),
                    f.size != null ? h("span", { class: "sp-chat-file-size" }, formatFileSize(f.size)) : null,
                  ]),
                ),
              ),
            ])
          : null,
      ]);
    });

  // messages view
  const list = h("div", { class: "sp-chat-list", role: "log", "aria-live": "polite", "aria-relevant": "additions" }, () => renderMessages());

  const onScroll = (e: Event): void => {
    pinState(e.currentTarget as HTMLElement);
  };

  const jumpBtn = Fab({
    icon: "chevron-down",
    "aria-label": t("sp.scrollToLatest")(),
    variant: "secondary",
    size: "sm",
    hidden: () => isAtBottom(),
    onclick: () => scrollToLatest("smooth"),
  });
  jumpBtn.append(
    h("span", { class: "sp-chat-count", hidden: () => unread() <= 0 }, () => (unread() > 99 ? "99+" : String(unread()))),
  );

  const areaEl = h("div", { class: "sp-chat-area", onscroll: onScroll }, [list]);
  area = areaEl as HTMLElement;

  const typingRow = h("div", { class: "sp-chat-typing", hidden: () => !readProp(typing) }, [
    h("span", { class: "sp-typing-dots", "aria-hidden": "true" }, [
      h("span", { class: "sp-typing-dot" }),
      h("span", { class: "sp-typing-dot" }),
      h("span", { class: "sp-typing-dot" }),
    ]),
    h("span", { class: "sp-chat-typing-text" }, () => {
      const v = readProp(typing);
      return typeof v === "string" && v ? v : "";
    }),
  ]);

  const dropOverlay = h("div", { class: "sp-chat-drop", hidden: () => !dragOver() }, [
    Icon({ name: "upload", size: 22 }),
    h("span", {}, t("sp.dropFilesHere")()),
  ]);

  // composer
  const fileInput = h("input", {
    type: "file",
    multiple: true,
    hidden: true,
    tabindex: -1,
    onchange: (e: Event) => {
      const input = e.currentTarget as HTMLInputElement;
      addFiles(input.files);
      input.value = "";
    },
  }) as HTMLInputElement;

  const replyPreview = () =>
    h("div", { class: "sp-chat-replying", hidden: () => !replyingTo() }, () => {
      const r = replyingTo();
      if (!r) return null;
      return [
        h("div", { class: "sp-chat-replying-body" }, [
          h("span", { class: "sp-chat-replying-label" }, t("sp.replyingTo", { name: resolveName(r.author) })()),
          h("span", { class: "sp-chat-replying-text" }, snippet(r.content) || (r.file ? t("sp.attachment")() : "")),
        ]),
        Button(
          { variant: "ghost", size: "icon", "aria-label": t("sp.cancelReply")(), onclick: () => replyingTo(null) },
          Icon({ name: "x", size: 16 }),
        ),
      ];
    });

  const attachmentList = () =>
    h("div", { class: "sp-chat-attachments", hidden: () => files().length === 0 }, () =>
      files().map((file, index) =>
        h("div", { class: "sp-chat-attachment" }, [
          Icon({ name: "paperclip", size: 14 }),
          h("span", { class: "sp-chat-attachment-name" }, file.name),
          h("span", { class: "sp-chat-attachment-size" }, formatFileSize(file.size)),
          h(
            "button",
            {
              type: "button",
              class: "sp-chat-attachment-remove",
              "aria-label": t("sp.removeFile")(),
              onclick: () => removeFile(index),
            },
            Icon({ name: "x", size: 14 }),
          ),
        ]),
      ),
    );

  const canSend = () => !isDisabled() && (draft().trim().length > 0 || files().length > 0);

  const composerRow = h("div", { class: "sp-chat-composer-row" }, [
    allowAttachments()
      ? Button(
          {
            variant: "ghost",
            size: "icon",
            "aria-label": t("sp.attachFiles")(),
            disabled: () => isDisabled(),
            onclick: () => fileInput.click(),
          },
          Icon({ name: "paperclip", size: 18 }),
        )
      : null,
    Textarea({
      class: "sp-chat-input",
      rows: 1,
      placeholder: placeholder ?? t("sp.typeMessage")(),
      maxLength,
      disabled: () => isDisabled(),
      oninput: (e: Event) => syncDraft((e.target as HTMLTextAreaElement).value),
      onkeydown: onComposerKeydown,
      onblur: () => {
        if (!draft().trim()) emitTyping(false);
      },
    }),
    allowEmoji()
      ? EmojiPicker({
          trigger: Button(
            { variant: "ghost", size: "icon", "aria-label": t("sp.emoji")(), disabled: () => isDisabled() },
            Icon({ name: "smile", size: 18 }),
          ),
          onSelect: insertEmoji,
        })
      : null,
    Button(
      {
        variant: "default",
        size: "icon",
        "aria-label": t("sp.sendMessage")(),
        disabled: () => !canSend(),
        onclick: submit,
      },
      Icon({ name: "send", size: 18 }),
    ),
  ]);

  const composer = h("div", { class: "sp-chat-composer", hidden: () => !isEditable() }, [
    fileInput,
    replyPreview(),
    attachmentList(),
    composerRow,
  ]);

  requestAnimationFrame(() => {
    inputEl = composer.querySelector<HTMLTextAreaElement>(".sp-chat-input") ?? undefined;
    resizeInput();
  });

  const onDragOver = (e: DragEvent): void => {
    if (!isEditable() || isDisabled()) return;
    if (!e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    dragOver(true);
  };
  const onDragLeave = (e: DragEvent): void => {
    const next = e.relatedTarget as Node | null;
    if (next && (e.currentTarget as HTMLElement).contains(next)) return;
    dragOver(false);
  };
  const onDrop = (e: DragEvent): void => {
    if (!isEditable() || isDisabled()) return;
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    dragOver(false);
    addFiles(e.dataTransfer.files);
  };

  const view = h("div", { class: "sp-chat-view" }, [areaEl, dropOverlay, jumpBtn]);

  const main = h(
    "div",
    {
      class: "sp-chat-main",
      ondragover: onDragOver,
      ondragleave: onDragLeave,
      ondrop: onDrop,
    },
    [() => headerNode(), filesPanel(), view, typingRow, composer],
  );

  // lightbox
  const lightboxDialog = Dialog(
    {
      open: () => !!lightbox(),
      onOpenChange: (v) => { if (!v) closeLightbox(); },
      title: () => {
        const lb = lightbox();
        return lb ? `${lb.index + 1} / ${lb.images.length}` : "";
      },
    },
    () => {
      const lb = lightbox();
      if (!lb) return null;
      const img = lb.images[lb.index];
      if (!img) return null;
      return h("div", { class: "sp-chat-lightbox" }, [
        h("img", { src: img.src, alt: img.alt, class: "sp-chat-lightbox-img" }),
        lb.images.length > 1
          ? h("div", { class: "sp-chat-lightbox-nav" }, [
              Button({ variant: "outline", size: "icon", "aria-label": t("sp.previous")(), onclick: () => stepLightbox(-1) }, Icon({ name: "chevron-left", size: 18 })),
              Button({ variant: "outline", size: "icon", "aria-label": t("sp.next")(), onclick: () => stepLightbox(1) }, Icon({ name: "chevron-right", size: 18 })),
            ])
          : null,
      ]);
    },
  );

  // initial mark-read
  queueMicrotask(() => markReadIfNeeded(activeId()));

  const root = h("div", { ...rest, class: mergeClass(() => cn("sp-chat", hasChannels() && "sp-chat--with-channels"), cls) }, [
    sidebarEl,
    main,
    lightboxDialog,
  ]);

  // keep scroll pinned when content grows
  const ro = typeof ResizeObserver !== "undefined" && area
    ? new ResizeObserver(() => { if (isAtBottom()) scrollToLatest("auto"); })
    : null;
  if (ro && area) ro.observe(area);
  onCleanup(root, () => ro?.disconnect());

  return root;
}
