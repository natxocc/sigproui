import { h, signal } from "sigpro";
import { readProp } from "../core/props.ts";
import { onCleanup } from "../primitives/dom.ts";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { sameDay, toISO } from "../core/dates.ts";
import { formatFileSize } from "../core/format.ts";
import { formatWith } from "../lang/format.ts";
import { t } from "../lang/index.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Button } from "./button.ts";
import { EmojiPicker } from "./emoji-picker.ts";
import { Fab } from "./fab.ts";
import { Icon } from "./icon.ts";
import { Textarea } from "./input.ts";
import { messageNode } from "./message.ts";
import type {
  MessageAlign,
  MessageFormat,
  MessageItem,
  MessageVariant,
} from "./message.ts";
import { Spinner } from "./spinner.ts";

/** One message of a Chat conversation: a MessageItem plus identity and date. */
export interface ChatItem extends MessageItem {
  /** Stable id for the message. */
  id: string;
  /** Sender id; compared with `me` to pick the side and group consecutive
   * messages from the same author. */
  author?: string;
  /** Timestamp used for day separators and the default time label. */
  createdAt?: Date | string | number;
}

/** Payload passed to `onSend`. `files` is only present when attachments were added. */
export interface ChatDraft {
  text: string;
  files?: File[];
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
  /** The conversation (controlled). Chat never mutates this list: add the sent
   * message yourself from `onSend` (or update it when the server replies). */
  items?: PropValue<ChatItem[]>;
  /** Id of the current user. Items authored by `me` align to the end. */
  me?: PropValue<string>;
  /** Optional header bar: a `{ avatar, title, subtitle, actions }` object or
   * any custom node. */
  header?: ChatHeader | Child;
  /** Typing row under the message list: `true` shows the bouncing dots, a
   * string shows dots + that text ("Ana is typing…"). */
  typing?: PropValue<boolean | string>;
  /** Distance (px) from the bottom that still counts as "pinned". Default: 64. */
  threshold?: PropValue<number>;
  /** How string message content is rendered: "plain" (default) or "markdown". */
  format?: PropValue<MessageFormat>;
  /** Composer placeholder. Defaults to the translated "Type a message…". */
  placeholder?: PropValue<string>;
  /** Render the composer. Set false for a read-only transcript. Default true. */
  editable?: PropValue<boolean>;
  /** Disable the composer controls while keeping them visible. */
  disabled?: PropValue<boolean>;
  /** Show day separators when items carry `createdAt`. Default true. */
  showDaySeparators?: PropValue<boolean>;
  /** Show avatars derived from `author` / `avatar`. Default true. */
  showAvatars?: PropValue<boolean>;
  /** Show the attachment button and include `files` in `onSend`. Default false. */
  attachments?: PropValue<boolean>;
  /** Show the emoji picker button. Default false. */
  emoji?: PropValue<boolean>;
  /** Maximum composer length in characters. */
  maxLength?: number;
  /** Called when the user sends the composer draft. Return a Promise to keep a
   * pending bubble visible until it settles; a rejection marks it as failed
   * with a retry action. */
  onSend?: (draft: ChatDraft) => void | Promise<void>;
  /** Notified when the draft goes from empty to non-empty (true) and back (false). */
  onTyping?: (typing: boolean) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

interface PendingEntry {
  id: number;
  text: string;
  files: File[];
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

const renderHeader = (header: ChatHeader | Child): Element => {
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
    header.subtitle != null
      ? h("div", { class: "sp-chat-header-subtitle" }, header.subtitle)
      : null,
  ]);
  const actions =
    header.actions != null
      ? h("div", { class: "sp-chat-header-actions" }, header.actions)
      : null;
  return h("div", { class: "sp-chat-header" }, [avatar, meta, actions]);
};

/**
 * Chat — a complete, controlled conversation component: header, message list
 * (with day separators and same-author grouping), stick-to-bottom scrolling, a
 * jump-to-latest button with an unread counter, typing row and composer.
 *
 *   const items = signal<ChatItem[]>([
 *     { id: "1", author: "ana", createdAt: Date.now(), content: "Hi!" },
 *   ]);
 *   Chat({
 *     items,
 *     me: "you",
 *     header: { title: "Ana", subtitle: "Online" },
 *     onSend: async ({ text }) => {
 *       items([...items(), { id: String(Date.now()), author: "you", createdAt: new Date(), content: text }]);
 *     },
 *   })
 */
export function Chat(props: ChatProps = {}): Element {
  const {
    items,
    me,
    header,
    typing,
    threshold = 64,
    format,
    placeholder,
    editable,
    disabled,
    showDaySeparators = true,
    showAvatars = true,
    attachments,
    emoji,
    maxLength,
    onSend,
    onTyping,
    class: cls,
    ...rest
  } = props;

  const atBottom = signal(true);
  const unread = signal(0);
  const draft = signal("");
  const files = signal<File[]>([]);
  const pending = signal<PendingEntry[]>([]);
  let pendingSeq = 0;
  let inputEl: HTMLTextAreaElement | null = null;
  let el!: Element;

  const thresholdOf = (): number => readProp(threshold);
  const typingValue = (): boolean | string | undefined => readProp(typing);
  const isEditable = (): boolean => readProp(editable, true) !== false;
  const isDisabled = (): boolean => readProp(disabled, false) === true;
  const allowAttachments = (): boolean => readProp(attachments, false) === true;
  const allowEmoji = (): boolean => readProp(emoji, false) === true;
  const showDays = (): boolean => readProp(showDaySeparators, true) !== false;
  const showAvatarsOf = (): boolean => readProp(showAvatars, true) !== false;
  const formatOf = (): MessageFormat => readProp(format, "plain");
  const meOf = (): string | undefined => readProp(me);

  const currentItems = (): ChatItem[] => {
    const value = readProp(items);
    return Array.isArray(value) ? value : [];
  };

  const hasDraft = (): boolean => draft().trim().length > 0 || files().length > 0;

  const emitTyping = (value: boolean): void => {
    if (value === lastTyping) return;
    lastTyping = value;
    onTyping?.(value);
  };
  let lastTyping = false;

  const resizeInput = (): void => {
    const elInput = inputEl;
    if (!elInput) return;
    elInput.style.height = "auto";
    const max = 160;
    const height = Math.min(elInput.scrollHeight, max);
    elInput.style.height = `${height}px`;
    elInput.style.overflowY = elInput.scrollHeight > max ? "auto" : "hidden";
  };

  const onDraftInput = (value: string): void => {
    draft(value);
    emitTyping(value.trim().length > 0);
    resizeInput();
  };

  const addFiles = (incoming: File[]): void => {
    if (!incoming.length || isDisabled()) return;
    files([...files(), ...incoming]);
  };

  const removeFile = (index: number): void => {
    files(files().filter((_, i) => i !== index));
  };

  const insertEmoji = (value: string): void => {
    if (isDisabled()) return;
    const elInput = inputEl;
    const current = draft();
    if (!elInput) {
      onDraftInput(`${current}${value}`);
      return;
    }
    const start = elInput.selectionStart ?? current.length;
    const end = elInput.selectionEnd ?? start;
    const raw = `${current.slice(0, start)}${value}${current.slice(end)}`;
    const next = maxLength != null ? raw.slice(0, maxLength) : raw;
    draft(next);
    elInput.value = next;
    emitTyping(next.trim().length > 0);
    requestAnimationFrame(() => {
      elInput.focus();
      const pos = Math.min(start + value.length, next.length);
      elInput.setSelectionRange(pos, pos);
      resizeInput();
    });
  };

  /* ---- message list ------------------------------------------------------ */

  const prepareItem = (item: ChatItem, continued: boolean, date: Date | null): MessageItem => {
    const mine = meOf();
    const align: MessageAlign =
      item.align != null
        ? readProp(item.align)
        : mine != null && item.author != null
          ? item.author === mine
            ? "end"
            : "start"
          : "start";
    const variant: MessageVariant =
      item.variant != null
        ? readProp(item.variant)
        : align === "end"
          ? "default"
          : "secondary";
    let avatar: MessageItem["avatar"] = item.avatar;
    if (!showAvatarsOf() || continued) avatar = false;
    else if (avatar === undefined && item.author != null) {
      avatar = { alt: item.author, size: "sm" };
    }
    let headerValue: MessageItem["header"] = item.header;
    if (headerValue === undefined && !continued && align === "start" && item.author != null) {
      headerValue = item.author;
    }
    let time: MessageItem["time"] = item.time;
    if (time === undefined && date && !continued) {
      time = formatWith(date, { hour: "2-digit", minute: "2-digit" });
    }
    return { ...item, align, variant, avatar, header: headerValue, time };
  };

  const pendingNode = (entry: PendingEntry, fmt: MessageFormat): Element => {
    const footer: Child[] =
      entry.status === "sending"
        ? [
            h("span", { class: "sp-chat-pending-status" }, [
              Spinner({ size: "sm", label: t("sp.sending") }),
              t("sp.sending"),
            ]),
          ]
        : [
            h("span", { class: "sp-chat-pending-error" }, t("sp.sendFailed")),
            Button(
              {
                size: "sm",
                variant: "link",
                onclick: () => retry(entry.id),
              },
              t("sp.retry"),
            ),
          ];
    const message: MessageItem = {
      align: "end",
      content: entry.text,
      file: entry.files.length
        ? entry.files.map((file) => ({ name: file.name, size: file.size, mime: file.type }))
        : undefined,
      footer,
    };
    const node = messageNode(message, fmt);
    node.classList.add("sp-message--pending");
    node.setAttribute("data-pending", entry.status);
    return node;
  };

  const renderItems = (): Child[] => {
    const list = currentItems();
    const fmt = formatOf();
    const out: Child[] = [];
    let prevDay: string | null = null;
    let prevAuthor: string | undefined;
    let prevAlign: MessageAlign | undefined;

    for (const item of list) {
      const date = toDate(item.createdAt);
      const day = date ? toISO(date) : null;
      if (showDays() && date && day !== prevDay) {
        out.push(
          h(
            "div",
            { class: "sp-chat-day", role: "separator" },
            h("span", {}, dayLabel(date)),
          ),
        );
      }
      const mine = meOf();
      const align: MessageAlign =
        item.align != null
          ? readProp(item.align)
          : mine != null && item.author != null
            ? item.author === mine
              ? "end"
              : "start"
            : "start";
      const continued =
        item.author != null &&
        item.author === prevAuthor &&
        align === prevAlign &&
        day === prevDay;
      const node = messageNode(prepareItem(item, continued, date), fmt);
      if (continued) node.setAttribute("data-continued", "true");
      out.push(node);
      prevDay = day;
      prevAuthor = item.author;
      prevAlign = align;
    }

    for (const entry of pending()) out.push(pendingNode(entry, fmt));
    if (out.length === 0) {
      out.push(h("div", { class: "sp-chat-empty" }, t("sp.noMessages")));
    }
    return out;
  };

  const area = h(
    "div",
    {
      class: "sp-chat-area",
      role: "log",
      "aria-live": "polite",
      "aria-relevant": "additions",
      "aria-label": t("sp.messages"),
    },
    h("div", { class: "sp-chat-list" }, () => renderItems()),
  ) as HTMLElement;

  /* ---- scrolling & pending sends ---------------------------------------- */

  let autoScrolling = false;
  let stickPending = false;

  const jumpToLatest = (smooth = true): void => {
    unread(0);
    atBottom(true);
    if (!smooth) {
      requestAnimationFrame(() => {
        area.scrollTop = area.scrollHeight;
      });
      return;
    }
    autoScrolling = true;
    const reduce =
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    area.scrollTo({ top: area.scrollHeight, behavior: reduce ? "auto" : "smooth" });
    setTimeout(() => {
      autoScrolling = false;
    }, 1200);
  };

  const updatePending = (change: (list: PendingEntry[]) => PendingEntry[]): void => {
    pending(change(pending()));
  };

  const markPendingError = (id: number): void => {
    updatePending((list) =>
      list.map((entry) => (entry.id === id ? { ...entry, status: "error" } : entry)),
    );
  };

  const runSend = (entry: PendingEntry): void => {
    if (!onSend) return;
    const payload: ChatDraft =
      entry.files.length > 0 ? { text: entry.text, files: entry.files } : { text: entry.text };
    const finish = (): void => {
      updatePending((list) => list.filter((p) => p.id !== entry.id));
    };
    try {
      const result = onSend(payload);
      if (result && typeof (result as PromiseLike<void>).then === "function") {
        (result as Promise<void>).then(finish, () => markPendingError(entry.id));
      } else {
        finish();
      }
    } catch {
      markPendingError(entry.id);
    }
  };

  const retry = (id: number): void => {
    const entry = pending().find((p) => p.id === id);
    if (!entry || entry.status !== "error") return;
    updatePending((list) =>
      list.map((p) => (p.id === id ? { ...p, status: "sending" } : p)),
    );
    runSend(entry);
  };

  const submit = (): void => {
    if (!isEditable() || isDisabled() || !onSend) return;
    const text = draft().trim();
    const attached = files();
    if (!text && attached.length === 0) return;
    const entry: PendingEntry = {
      id: ++pendingSeq,
      text,
      files: attached,
      status: "sending",
    };
    draft("");
    files([]);
    if (inputEl) inputEl.value = "";
    emitTyping(false);
    resizeInput();
    pending([...pending(), entry]);
    jumpToLatest(false);
    runSend(entry);
  };

  const fileInput = h("input", {
    type: "file",
    multiple: true,
    hidden: true,
    onchange: (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.files) addFiles(Array.from(target.files));
      target.value = "";
    },
  }) as HTMLInputElement;

  const attachmentsRow = h(
    "div",
    { class: "sp-chat-attachments", hidden: () => files().length === 0 },
    () =>
      files().map((file, index) =>
        h("span", { class: "sp-chat-attachment" }, [
          h("span", { class: "sp-chat-attachment-name", title: file.name }, file.name),
          h("span", { class: "sp-chat-attachment-size" }, formatFileSize(file.size)),
          h(
            "button",
            {
              type: "button",
              class: "sp-chat-attachment-remove",
              "aria-label": t("sp.removeFile", { name: file.name }),
              disabled: () => isDisabled(),
              onclick: () => removeFile(index),
            },
            Icon({ name: "x", size: 14 }),
          ),
        ]),
      ),
  );

  const inputKeydown = (e: Event): void => {
    const ke = e as KeyboardEvent;
    if (ke.key !== "Enter" || ke.shiftKey) return;
    if (ke.isComposing || ke.keyCode === 229) return;
    ke.preventDefault();
    submit();
  };

  const composerRow = h("div", { class: "sp-chat-composer-row" }, [
    Button(
      {
        variant: "ghost",
        size: "icon",
        hidden: () => !allowAttachments(),
        "aria-label": t("sp.attachFiles"),
        disabled: () => isDisabled(),
        onclick: () => fileInput.click(),
      },
      Icon({ name: "paperclip", size: 18 }),
    ),
    Textarea({
      class: "sp-chat-input",
      rows: 1,
      placeholder: placeholder ?? t("sp.typeMessage"),
      maxLength,
      disabled: () => isDisabled(),
      ref: (node: Element) => {
        inputEl = node as HTMLTextAreaElement;
        requestAnimationFrame(resizeInput);
      },
      oninput: (e: Event) => onDraftInput((e.target as HTMLTextAreaElement).value),
      onkeydown: inputKeydown,
      onblur: () => emitTyping(false),
    }),
    EmojiPicker({
      trigger: Button(
        {
          variant: "ghost",
          size: "icon",
          hidden: () => !allowEmoji(),
          "aria-label": t("sp.emoji"),
          disabled: () => isDisabled(),
        },
        Icon({ name: "smile", size: 18 }),
      ),
      onSelect: insertEmoji,
    }),
    Button(
      {
        size: "icon",
        "aria-label": t("sp.sendMessage"),
        disabled: () => isDisabled() || !onSend || !hasDraft(),
        onclick: () => submit(),
      },
      Icon({ name: "send", size: 18 }),
    ),
  ]);

  const composer = h(
    "div",
    { class: "sp-chat-composer", hidden: () => !isEditable() },
    [fileInput, attachmentsRow, composerRow],
  );

  /* ---- view + jump button ------------------------------------------------ */

  const count = h(
    "span",
    { class: "sp-chat-count", hidden: () => unread() === 0 },
    () => String(unread()),
  );

  const jump = Fab(
    {
      direction: "down",
      visible: () => !atBottom(),
      label: t("sp.scrollToLatest"),
      onclick: () => jumpToLatest(true),
    },
    count,
  );

  const view = h("div", { class: "sp-chat-view" }, [area, jump]);

  const typingRow = h(
    "span",
    { class: "sp-chat-typing", hidden: () => !typingValue() },
    [
      Spinner({
        variant: "typing",
        label: () =>
          typeof typingValue() === "string" ? (typingValue() as string) : t("sp.typing")(),
      }),
      () =>
        typeof typingValue() === "string"
          ? h("span", {}, typingValue() as string)
          : null,
    ],
  );

  el = h(
    "div",
    { ...rest, class: mergeClass("sp-chat", cls) },
    [
      header != null ? renderHeader(header) : null,
      view,
      typingRow,
      composer,
    ],
  );

  if (typeof window !== "undefined") {
    const onScroll = (): void => {
      const dist = area.scrollHeight - area.scrollTop - area.clientHeight;
      if (dist <= thresholdOf()) {
        atBottom(true);
        unread(0);
        autoScrolling = false;
      } else if (!autoScrolling) {
        atBottom(false);
      }
    };
    const cancelAuto = (): void => {
      autoScrolling = false;
    };
    area.addEventListener("scroll", onScroll, { passive: true });
    area.addEventListener("wheel", cancelAuto, { passive: true });
    area.addEventListener("touchmove", cancelAuto, { passive: true });

    const messageCount = (node: Node): number => {
      if (node.nodeType !== 1) return 0;
      const element = node as Element;
      if (element.classList.contains("sp-message")) return 1;
      return element.querySelectorAll(".sp-message").length;
    };

    // Count messages added while the user is reading history; keep pinned to
    // the bottom otherwise (rAF-coalesced so bursts stick once). Lists are
    // re-rendered wholesale by the renderer (old nodes removed, all nodes
    // re-inserted), so count the net message delta per mutation target:
    // replacing 8 messages with 9 is +1 at the list container. Day separators
    // and other non-message nodes are ignored.
    const observer = new MutationObserver((mutations) => {
      const perTarget = new Map<Node, number>();
      let addedMessages = 0;
      for (const m of mutations) {
        let delta = perTarget.get(m.target) ?? 0;
        for (const node of m.addedNodes) {
          const n = messageCount(node);
          addedMessages += n;
          delta += n;
        }
        for (const node of m.removedNodes) delta -= messageCount(node);
        perTarget.set(m.target, delta);
      }
      let added = 0;
      for (const delta of perTarget.values()) if (delta > 0) added += delta;
      if (added === 0 && addedMessages === 0) return;
      if (!atBottom()) {
        if (added > 0) unread(unread() + added);
      } else if (!stickPending) {
        stickPending = true;
        requestAnimationFrame(() => {
          stickPending = false;
          area.scrollTop = area.scrollHeight;
        });
      }
    });
    observer.observe(area, { childList: true, subtree: true });

    // Seed state from whatever is already rendered (e.g. long history at top).
    requestAnimationFrame(onScroll);

    onCleanup(el, () => {
      area.removeEventListener("scroll", onScroll);
      area.removeEventListener("wheel", cancelAuto);
      area.removeEventListener("touchmove", cancelAuto);
      observer.disconnect();
    });
  }

  return el;
}
