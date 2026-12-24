import { effect, h, signal, untrack } from "ignajs";
import type { Child, PropValue, Signal } from "ignajs";
import { readProp } from "../core/props.ts";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { onCleanup } from "../primitives/dom.ts";
import { fold } from "../core/text.ts";
import { sameDay, toISO } from "../core/dates.ts";
import { formatWith } from "../lang/format.ts";
import { t } from "../lang/index.ts";
import { formatFileSize } from "../core/format.ts";
import { Button } from "../components/button.ts";
import { Input, Textarea } from "../components/input.ts";
import { Field } from "../components/field.ts";
import { Dialog } from "../components/dialog.ts";
import { Popover } from "../components/popover.ts";
import { DropdownMenu } from "../components/dropdown-menu.ts";
import type { MenuEntry } from "../components/menu.ts";
import { Tooltip } from "../components/tooltip.ts";
import { Avatar, AvatarGroup } from "../components/avatar.ts";
import type { AvatarProps } from "../components/avatar.ts";
import { Indicator } from "../components/indicator.ts";
import type { IndicatorVariant } from "../components/indicator.ts";
import { Badge } from "../components/badge.ts";
import { Tag } from "../components/tag.ts";
import { Tabs } from "../components/tabs.ts";
import { List } from "../components/list.ts";
import type { ListItem } from "../components/list.ts";
import { Item } from "../components/item.ts";
import { Empty } from "../components/empty.ts";
import { Icon } from "../components/icon.ts";
import { EmojiPicker } from "../components/emoji-picker.ts";
import { FileUpload } from "../components/file-upload.ts";
import { ToggleGroup } from "../components/toggle-group.ts";
import { Combobox } from "../components/combobox.ts";
import { Separator } from "../components/separator.ts";
import { Spinner } from "../components/spinner.ts";
import { Message } from "../components/message.ts";
import type { MessageItem, MessageImageInput, MessageReaction } from "../components/message.ts";
import type { FileItem } from "../components/_file-chip.ts";
import {
  addChatMembers,
  appendChatMessage,
  chatActiveCall,
  chatCallDuration,
  chatCallInvited,
  chatConversationAvatar,
  chatConversationMessages,
  chatConversationPresence,
  chatConversationTitle,
  chatDate,
  chatDirectCounterpart,
  chatLastSeenExact,
  chatMember,
  chatMembers,
  chatMessageMentions,
  chatMessagePreview,
  chatMentionsText,
  chatPermissions,
  chatPresenceText,
  chatReceiptSummary,
  chatSearchMessages,
  chatThreadReplies,
  chatThreadRoot,
  chatThreadSummary,
  chatTopLevelMessages,
  chatUnreadCount,
  chatUser,
  chatUserName,
  chatSystemText,
  chatTime,
  deleteChatMessage,
  emptyChatCallMediaState,
  filterChatConversations,
  findDirectConversation,
  isChatMessageReadBy,
  markChatRead,
  newChatId,
  removeChatMember,
  setChatMemberRole,
  setChatReaction,
  sortChatConversations,
  toggleChatPin,
  updateChatConversation,
  updateChatMessage,
  updateChatUser,
} from "./chat-model.ts";
import type {
  ChatCall,
  ChatCallConnection,
  ChatCallKind,
  ChatCallMediaFactory,
  ChatCallMediaState,
  ChatClientEvent,
  ChatConversation,
  ChatConversationFilter,
  ChatMemberRole,
  ChatMessage,
  ChatPresence,
  ChatReceiptSummary,
  ChatUploadContext,
  ChatUploadHandler,
  ChatUploadResult,
  ChatUser,
} from "./chat-model.ts";

export interface ChatProps {
  /** User directory with presence and last connection information. */
  users?: PropValue<ChatUser[]>;
  /** Conversations (direct and group chats). */
  conversations?: PropValue<ChatConversation[]>;
  /** All loaded messages; thread replies use `threadId`. */
  messages?: PropValue<ChatMessage[]>;
  /** Current authenticated user id. */
  currentUserId?: PropValue<string>;
  /** Active conversation (controlled getter or initial seed). */
  activeConversationId?: PropValue<string | null>;
  onActiveConversationChange?: (id: string | null) => void;
  /** Transport-agnostic outgoing events. Send them through WebSocket/HTTP and update the props. */
  onEvent?: (event: ChatClientEvent) => void;
  /** Automatically mark visible messages read for the current user. Default true. */
  autoMarkRead?: PropValue<boolean>;
  /** Show read confirmation ticks/details. Default true. */
  readReceipts?: PropValue<boolean>;
  /** Enter sends, Shift+Enter inserts a line break. Default true. */
  sendOnEnter?: PropValue<boolean>;
  /** Maximum attachment size in bytes passed to FileUpload. */
  maxAttachmentSize?: number;
  /** Optional accept filter passed to FileUpload (e.g. "image/*,.pdf"). */
  accept?: string;
  /**
   * Uploads a picked file and returns its download URL (and optional preview).
   * Receives `{ conversationId, threadId?, userId }`. Without this hook Chat
   * uses local blob URLs so attachments and image previews still work locally.
   */
  uploadFile?: ChatUploadHandler;
  /** Custom composer placeholder. */
  placeholder?: string;
  /** Show a "load older messages" action in the timeline. */
  hasMore?: PropValue<boolean>;
  /**
   * Calls for the loaded conversations (ringing, active or ended). Drives the
   * incoming-call prompt and the call overlay; backend updates this list.
   */
  calls?: PropValue<ChatCall[]>;
  /**
   * Creates the media connection when a call starts or is accepted (e.g. a
   * LiveKit adapter). Enables the call buttons in the header even without
   * `calls`; use `createSimulatedCallConnection` for demos and tests.
   */
  callMedia?: ChatCallMediaFactory;
  class?: PropValue<string>;
  [key: string]: unknown;
}

interface MentionMatch {
  query: string;
  start: number;
  end: number;
}

type PendingFileStatus = "uploading" | "done" | "error";

interface PendingFile {
  id: string;
  file: File;
  name: string;
  size: number;
  mime?: string;
  /** Server download URL or local object URL. */
  href?: string;
  /** Image thumbnail/preview URL. */
  preview?: string;
  /** Local object URL owned by this pending entry (revocable). */
  ownUrl?: string;
  status: PendingFileStatus;
  error?: string;
}

interface ComposerState {
  text: Signal<string>;
  reply: Signal<ChatMessage | null>;
  editing: Signal<string | null>;
  files: Signal<PendingFile[]>;
  mention: Signal<MentionMatch | null>;
  typingTimer?: ReturnType<typeof setTimeout>;
  typingSent: boolean;
}

const createComposerState = (): ComposerState => ({
  text: signal(""),
  reply: signal<ChatMessage | null>(null),
  editing: signal<string | null>(null),
  files: signal<PendingFile[]>([]),
  mention: signal<MentionMatch | null>(null),
  typingSent: false,
});

interface ScrollEntry {
  id?: string;
  authorId?: string;
}

interface AutoScrollOptions {
  getEntries: () => ScrollEntry[];
  getTypingCount?: () => number;
  getOwnId?: () => string;
}

/**
 * Keeps a Message-based scroll container pinned to the newest item only when
 * appropriate: new messages scroll when the user is at the bottom (or sent
 * them), older prepended history preserves the viewport, and edits/reactions
 * do not jump the scroll position.
 */
const attachAutoScroll = (el: HTMLElement, options: AutoScrollOptions): void => {
  if (typeof window === "undefined") return;
  let nearBottom = true;
  let prevEntries = -1;
  let prevTyping = 0;
  let prevLastId = "";
  let prevHeight = 0;
  let prevTop = 0;
  let raf = 0;

  const onScroll = (): void => {
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
    nearBottom = gap <= 80;
    prevTop = el.scrollTop;
    prevHeight = el.scrollHeight;
  };

  const stop = effect(() => {
    options.getEntries();
    options.getTypingCount?.();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const entries = options.getEntries();
      const typing = options.getTypingCount?.() ?? 0;
      const last = entries[entries.length - 1];
      const lastId = last?.id ?? "";
      const height = el.scrollHeight;
      const own = Boolean(last?.authorId) && last?.authorId === options.getOwnId?.();

      if (prevEntries < 0) {
        // First render of this timeline: show the newest messages.
        el.scrollTop = height;
        nearBottom = true;
      } else if (entries.length > prevEntries && lastId !== prevLastId) {
        // New message appended at the bottom.
        if (nearBottom || own) el.scrollTop = height;
      } else if (entries.length > prevEntries && lastId === prevLastId) {
        // Older messages prepended: keep the viewport anchored.
        el.scrollTop = prevTop + (height - prevHeight);
      } else if (typing > prevTyping) {
        // Typing row appeared at the bottom.
        if (nearBottom) el.scrollTop = height;
      } else if (nearBottom) {
        // Same list changed height (edit/reaction): stay pinned if already there.
        el.scrollTop = height;
      }

      prevEntries = entries.length;
      prevTyping = typing;
      prevLastId = lastId;
      prevHeight = el.scrollHeight;
      prevTop = el.scrollTop;
      const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
      nearBottom = gap <= 80;
    });
  });

  el.addEventListener("scroll", onScroll, { passive: true });
  onCleanup(el, () => {
    stop();
    cancelAnimationFrame(raf);
    el.removeEventListener("scroll", onScroll);
  });
};

const PRESENCE_ORDER: ChatPresence[] = ["online", "away", "busy", "dnd", "offline"];

const presenceIndicator = (presence: ChatPresence | undefined): IndicatorVariant => {
  switch (presence ?? "offline") {
    case "online":
      return "online";
    case "away":
    case "busy":
      return "warning";
    case "dnd":
      return "error";
    default:
      return "offline";
  }
};

const presenceKey = (presence: ChatPresence): string => {
  switch (presence) {
    case "online":
      return "ig.chat.online";
    case "away":
      return "ig.chat.away";
    case "busy":
      return "ig.chat.busy";
    case "dnd":
      return "ig.chat.dnd";
    default:
      return "ig.chat.offline";
  }
};

const formatClock = (value: ChatMessage["sentAt"]): string =>
  formatWith(chatDate(value), { hour: "2-digit", minute: "2-digit" });

const formatListTime = (value?: ChatMessage["sentAt"]): string => {
  if (value == null) return "";
  const date = chatDate(value);
  const now = new Date();
  if (sameDay(date, now)) return formatWith(date, { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, yesterday)) return t("ig.chat.yesterday")();
  if (date.getFullYear() === now.getFullYear()) {
    return formatWith(date, { month: "short", day: "numeric" });
  }
  return formatWith(date, { dateStyle: "short" });
};

const dayLabel = (value: ChatMessage["sentAt"]): string => {
  const date = chatDate(value);
  const now = new Date();
  if (sameDay(date, now)) return t("ig.chat.today")();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, yesterday)) return t("ig.chat.yesterday")();
  if (date.getFullYear() === now.getFullYear()) {
    return formatWith(date, { weekday: "long", month: "short", day: "numeric" });
  }
  return formatWith(date, { dateStyle: "medium" });
};

const userAvatar = (
  user: ChatUser,
  options: { presence?: boolean; size?: "sm" | "default" | "lg" } = {},
): AvatarProps => ({
  src: user.avatar,
  alt: user.name,
  size: options.size ?? "sm",
  presence: options.presence === false ? undefined : user.presence ?? "offline",
});

const mentionMatch = (text: string): MentionMatch | null => {
  const match = /(^|\s)@([\p{L}\p{N}._-]*)$/u.exec(text);
  if (!match) return null;
  const end = text.length;
  const query = match[2] ?? "";
  const start = end - query.length - 1;
  return { query, start, end };
};

const stopTimer = (state: ComposerState): void => {
  if (state.typingTimer) {
    clearTimeout(state.typingTimer);
    state.typingTimer = undefined;
  }
};

const resetComposer = (state: ComposerState): void => {
  stopTimer(state);
  state.typingSent = false;
  state.text("");
  state.reply(null);
  state.editing(null);
  state.files([]);
  state.mention(null);
};

/**
 * Chat — complete, transport-agnostic corporate chat workspace.
 *
 * Built on Message(), EmojiPicker, List, Avatar, Dialog, Tabs and the rest of
 * ignaui. Props are reactive: pass plain arrays for local state or getters
 * and feed them from your backend. Every user intent is emitted through
 * `onEvent` so you can forward it over WebSocket/HTTP.
 */
/** Highlight `@Name` tokens in message text using the user directory. */
export function chatContentWithMentions(
  content: string,
  users: ChatUser[],
  currentUserId?: string,
): Child {
  if (!content || !content.includes("@")) return content;
  const candidates = users
    .filter((user) => user.name && user.name.trim())
    .map((user) => ({ id: user.id, name: user.name }))
    .sort((a, b) => b.name.length - a.name.length);
  if (candidates.length === 0) return content;

  const parts: Child[] = [];
  let cursor = 0;
  let buffer = "";
  const flush = () => {
    if (buffer) {
      parts.push(buffer);
      buffer = "";
    }
  };
  while (cursor < content.length) {
    if (content[cursor] === "@") {
      const match = candidates.find((candidate) => {
        if (!content.startsWith(candidate.name, cursor + 1)) return false;
        const next = content[cursor + 1 + candidate.name.length];
        return !next || !/[\p{L}\p{N}_]/u.test(next);
      });
      if (match) {
        flush();
        parts.push(
          h(
            "span",
            {
              class: cn(
                "ig-chat-mention",
                match.id === currentUserId && "ig-chat-mention--me",
              ),
              "data-user-id": match.id,
            },
            `@${match.name}`,
          ),
        );
        cursor += 1 + match.name.length;
        continue;
      }
    }
    buffer += content[cursor];
    cursor++;
  }
  flush();
  return parts.length > 0 ? parts : content;
}

export function Chat(props: ChatProps = {}): Element {
  const {
    users: usersProp,
    conversations: conversationsProp,
    messages: messagesProp,
    currentUserId: currentUserIdProp = "me",
    activeConversationId,
    onActiveConversationChange,
    onEvent,
    autoMarkRead = true,
    readReceipts = true,
    sendOnEnter = true,
    maxAttachmentSize,
    accept,
    uploadFile: uploadFileHandler,
    placeholder,
    hasMore,
    calls: callsProp,
    callMedia: callMediaHandler,
    class: cls,
    ...rest
  } = props;

  const usersState = useStateValue<ChatUser[]>(usersProp, []);
  const conversationsState = useStateValue<ChatConversation[]>(conversationsProp, []);
  const messagesState = useStateValue<ChatMessage[]>(messagesProp, []);
  const callsState = useStateValue<ChatCall[]>(callsProp, []);
  const activeState = useStateValue<string | null>(
    activeConversationId,
    null,
    onActiveConversationChange,
  );

  const getUsers = (): ChatUser[] => usersState.read() ?? [];
  const getConversations = (): ChatConversation[] => conversationsState.read() ?? [];
  const getMessages = (): ChatMessage[] => messagesState.read() ?? [];
  const me = (): string => readProp(currentUserIdProp, "me");

  const emit = (event: ChatClientEvent): void => {
    onEvent?.(event);
  };

  /* ------------------------------- UI state ------------------------------- */

  const filter = signal<ChatConversationFilter>("all");
  const resolvedActiveId = signal<string | null>(null);
  const showArchived = signal(false);
  const listQuery = signal("");
  const drafts = signal<Record<string, string>>({});
  const mobilePane = signal<"list" | "chat">("list");
  const detailsOpen = signal(false);
  const detailsTab = signal("info");
  const threadId = signal<string | null>(null);
  const searchQuery = signal("");
  const highlightId = signal<string | null>(null);
  const deleteMessageTarget = signal<ChatMessage | null>(null);
  const leaveGroupOpen = signal(false);
  const deleteGroupOpen = signal(false);

  const newChatOpen = signal(false);
  const newChatMode = signal<"direct" | "group">("direct");
  const newChatDirect = signal<string | null>(null);
  const newChatMembers = signal<string[]>([]);
  const newChatName = signal("");
  const newChatDesc = signal("");

  const groupSettingsOpen = signal(false);
  const groupName = signal("");
  const groupDescription = signal("");
  const groupAvatar = signal("");

  const addMembersOpen = signal(false);
  const addMembersSelected = signal<string[]>([]);

  const mainCtx = createComposerState();
  const threadCtx = createComposerState();
  const composerRefs: Record<string, HTMLTextAreaElement | null> = {};
  const pendingObjectUrls = new Set<string>();

  const createObjectUrl = (file: File): string | undefined => {
    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return undefined;
    try {
      const url = URL.createObjectURL(file);
      pendingObjectUrls.add(url);
      return url;
    } catch {
      return undefined;
    }
  };

  const revokePendingUrl = (url?: string): void => {
    if (!url || !pendingObjectUrls.has(url)) return;
    pendingObjectUrls.delete(url);
    try {
      URL.revokeObjectURL(url);
    } catch {}
  };

  const clearComposerContext = (ctx: ComposerState): void => {
    for (const pending of ctx.files()) revokePendingUrl(pending.ownUrl);
    resetComposer(ctx);
  };

  let chatRoot!: HTMLElement;
  let syncedConversation: string | null | undefined;
  let syncedThread: string | null | undefined;
  let highlightTimer: ReturnType<typeof setTimeout> | undefined;

  const activeId = (): string | null => {
    const explicit = activeState.read();
    const conversations = getConversations();
    if (explicit && conversations.some((conversation) => conversation.id === explicit)) {
      return explicit;
    }
    return (
      conversations.find((conversation) => !conversation.archived)?.id ??
      conversations[0]?.id ??
      null
    );
  };

  const getActiveConversation = (): ChatConversation | undefined => {
    const id = activeId();
    return getConversations().find((conversation) => conversation.id === id);
  };

  const sortedConversations = (): ChatConversation[] =>
    sortChatConversations(getConversations(), getMessages());

  const draftFor = (conversationId: string, conversation?: ChatConversation): string => {
    const map = drafts();
    if (Object.prototype.hasOwnProperty.call(map, conversationId)) {
      return map[conversationId] ?? "";
    }
    return conversation?.draft ?? "";
  };

  /* ------------------------------- actions -------------------------------- */

  const rememberDraft = (conversationId: string, text: string): void => {
    const map = drafts();
    if (map[conversationId] === text) return;
    drafts({ ...map, [conversationId]: text });
  };

  const selectConversation = (id: string): void => {
    activeState.write(id);
    mobilePane("chat");
  };

  const markRead = (options: {
    conversationId: string;
    messageIds: string[];
    threadId?: string;
    readAt?: Date;
  }): void => {
    if (options.messageIds.length === 0) return;
    const userId = me();
    const readAt = options.readAt ?? new Date();
    emit({
      type: "message:read",
      conversationId: options.conversationId,
      userId,
      messageIds: options.messageIds,
      ...(options.threadId ? { threadId: options.threadId } : {}),
      readAt,
    });
    if (!messagesState.controlled) {
      messagesState.write(
        markChatRead(messagesState.read(), {
          conversationId: options.conversationId,
          userId,
          messageIds: options.messageIds,
          threadId: options.threadId,
          readAt,
        }),
      );
    }
  };

  const pushLocalSystemMessage = (
    conversationId: string,
    system: NonNullable<ChatMessage["system"]>,
  ): void => {
    if (messagesState.controlled) return;
    const message: ChatMessage = {
      id: newChatId("m"),
      conversationId,
      authorId: system.actorId ?? me(),
      content: "",
      sentAt: new Date(),
      kind: "system",
      system,
    };
    messagesState.write(appendChatMessage(messagesState.read(), message));
  };

  /* --------------------------------- calls -------------------------------- */

  const getCalls = (): ChatCall[] => callsState.read() ?? [];
  const joinedCallId = signal<string | null>(null);
  const callMinimized = signal(false);
  const callMediaState = signal<ChatCallMediaState | null>(null);
  const callTick = signal(0);
  const callInviteOpen = signal(false);
  const callInviteKind = signal<ChatCallKind>("audio");
  const callInviteSelected = signal<string[]>([]);
  const callInviteExisting = signal<string[]>([]);
  const callInviteForActive = signal(false);
  const callDeclinedIds = signal<Record<string, true>>({});

  let callConnection: ChatCallConnection | null = null;
  let callConnectionCallId: string | null = null;
  let callUnsubscribe: (() => void) | null = null;
  let callTickTimer: ReturnType<typeof setInterval> | undefined;

  const callFeatureEnabled = (): boolean => Boolean(callMediaHandler || callsProp !== undefined);

  const joinedCall = (): ChatCall | null => {
    const id = joinedCallId();
    if (!id) return null;
    return getCalls().find((call) => call.id === id) ?? null;
  };

  const incomingCall = (): ChatCall | null => {
    const userId = me();
    const declined = callDeclinedIds();
    return (
      getCalls().find((call) => {
        if (call.status !== "ringing") return false;
        if (call.startedBy === userId) return false;
        if (declined[call.id]) return false;
        if (joinedCallId() === call.id) return false;
        return chatCallInvited(call, userId);
      }) ?? null
    );
  };

  const formatCallDuration = (ms: number): string => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const mm = String(minutes).padStart(2, "0");
    const ss = String(seconds).padStart(2, "0");
    return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  const stopCallTimer = (): void => {
    if (callTickTimer !== undefined) {
      clearInterval(callTickTimer);
      callTickTimer = undefined;
    }
  };

  const cleanupCallConnection = (): void => {
    stopCallTimer();
    callUnsubscribe?.();
    callUnsubscribe = null;
    const connection = callConnection;
    callConnection = null;
    callConnectionCallId = null;
    if (!connection) return;
    try {
      const result = connection.disconnect();
      if (result && typeof (result as Promise<void>).catch === "function") {
        (result as Promise<void>).catch(() => {});
      }
    } catch {}
  };

  const createCallConnection = (call: ChatCall): void => {
    cleanupCallConnection();
    const userId = me();
    callConnectionCallId = call.id;
    callMediaState(emptyChatCallMediaState(userId));
    if (callMediaHandler) {
      try {
        const connection = callMediaHandler({ call, kind: call.kind, userId });
        callConnection = connection;
        callUnsubscribe = connection.onStateChange((state) => {
          if (callConnectionCallId !== call.id) return;
          callMediaState(state);
        });
        const result = connection.connect();
        if (result && typeof (result as Promise<void>).catch === "function") {
          (result as Promise<void>).catch((error: unknown) => {
            if (callConnectionCallId !== call.id) return;
            const current = callMediaState() ?? emptyChatCallMediaState(userId);
            callMediaState({
              ...current,
              connecting: false,
              connected: false,
              error: error instanceof Error ? error.message : String(error),
            });
          });
        }
      } catch (error) {
        callMediaState({
          ...emptyChatCallMediaState(userId),
          connecting: false,
          connected: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } else {
      callMediaState({
        connected: call.status === "active",
        connecting: call.status === "ringing",
        microphoneOn: true,
        cameraOn: call.kind === "video",
        screenSharing: false,
        participants: [],
      });
    }
    callTick(0);
    callTickTimer = setInterval(() => {
      if (!joinedCallId()) {
        stopCallTimer();
        return;
      }
      callTick(callTick() + 1);
    }, 1000);
  };

  const endJoinedCall = (): void => {
    cleanupCallConnection();
    joinedCallId(null);
    callMinimized(false);
    callMediaState(null);
    callInviteForActive(false);
    callInviteOpen(false);
  };

  const joinCall = (call: ChatCall): void => {
    if (joinedCallId() === call.id) return;
    createCallConnection(call);
    joinedCallId(call.id);
    callMinimized(false);
  };

  const leaveCall = (call: ChatCall): void => {
    const userId = me();
    emit({ type: "call:leave", conversationId: call.conversationId, callId: call.id, userId });
    if (!callsState.controlled) {
      const now = new Date();
      callsState.write(
        getCalls().map((entry) => {
          if (entry.id !== call.id) return entry;
          const participants = (entry.participants ?? []).map((participant) =>
            participant.userId === userId
              ? { ...participant, state: "left" as const, leftAt: now }
              : participant,
          );
          const stillJoined = participants.some(
            (participant) => participant.userId !== userId && participant.state === "joined",
          );
          return {
            ...entry,
            participants,
            ...(stillJoined ? {} : { status: "ended" as const, endedAt: now }),
          };
        }),
      );
    }
    if (joinedCallId() === call.id) endJoinedCall();
    pushLocalSystemMessage(call.conversationId, { type: "call-ended", actorId: userId });
  };

  const acceptCall = (call: ChatCall): void => {
    const userId = me();
    emit({ type: "call:accept", conversationId: call.conversationId, callId: call.id, userId });
    if (!callsState.controlled) {
      const now = new Date();
      callsState.write(
        getCalls().map((entry) => {
          if (entry.id !== call.id) return entry;
          const participants = [...(entry.participants ?? [])];
          const index = participants.findIndex((participant) => participant.userId === userId);
          const existing = index >= 0 ? participants[index] : undefined;
          if (existing) {
            participants[index] = { ...existing, state: "joined", joinedAt: now };
          } else {
            participants.push({ userId, state: "joined", joinedAt: now });
          }
          return { ...entry, status: "active", participants };
        }),
      );
    }
    joinCall({ ...call, status: "active" });
  };

  const declineCall = (call: ChatCall): void => {
    const userId = me();
    callDeclinedIds({ ...callDeclinedIds(), [call.id]: true });
    emit({ type: "call:decline", conversationId: call.conversationId, callId: call.id, userId });
    if (!callsState.controlled) {
      const now = new Date();
      callsState.write(
        getCalls().map((entry) => {
          if (entry.id !== call.id) return entry;
          const participants = (entry.participants ?? []).map((participant) =>
            participant.userId === userId
              ? { ...participant, state: "left" as const, leftAt: now }
              : participant,
          );
          const othersJoined = participants.some(
            (participant) => participant.userId !== userId && participant.state === "joined",
          );
          return {
            ...entry,
            participants,
            ...(othersJoined ? {} : { status: "ended" as const, endedAt: now }),
          };
        }),
      );
      const conv = getConversations().find((entry) => entry.id === call.conversationId);
      if (conv?.kind === "direct") {
        pushLocalSystemMessage(call.conversationId, {
          type: "call-missed",
          actorId: call.startedBy,
        });
      }
    }
  };

  const startCall = (kind: ChatCallKind, inviteeIds?: string[]): void => {
    const conv = getActiveConversation();
    if (!conv) return;
    const userId = me();
    const invited =
      conv.kind === "direct"
        ? conv.members.map((member) => member.userId).filter((id) => id !== userId)
        : (inviteeIds ?? []);
    emit({
      type: "call:start",
      conversationId: conv.id,
      kind,
      userId,
      ...(conv.kind === "group" ? { inviteeIds: invited } : {}),
    });
    pushLocalSystemMessage(conv.id, { type: "call-started", actorId: userId });
    if (!callsState.controlled) {
      const now = new Date();
      const call: ChatCall = {
        id: newChatId("call"),
        conversationId: conv.id,
        kind,
        status: "ringing",
        startedBy: userId,
        startedAt: now,
        inviteeIds: invited,
        participants: [
          { userId, state: "joined", joinedAt: now },
          ...invited.map((id) => ({ userId: id, state: "ringing" as const })),
        ],
      };
      callsState.write([...getCalls(), call]);
      joinCall(call);
    }
  };

  const callInviteCandidates = (): ChatUser[] => {
    const conv = getActiveConversation();
    if (!conv) return [];
    const excluded = new Set(callInviteExisting());
    const memberIds = new Set(conv.members.map((member) => member.userId));
    return getUsers().filter(
      (user) => memberIds.has(user.id) && !excluded.has(user.id) && user.id !== me(),
    );
  };

  const requestCall = (kind: ChatCallKind): void => {
    const conv = getActiveConversation();
    if (!conv) return;
    if (conv.kind === "direct") {
      startCall(kind);
      return;
    }
    callInviteForActive(false);
    callInviteKind(kind);
    callInviteExisting([me()]);
    callInviteSelected(
      conv.members.map((member) => member.userId).filter((id) => id !== me()),
    );
    callInviteOpen(true);
  };

  const openActiveCallInvite = (): void => {
    const call = joinedCall();
    if (!call) return;
    callInviteForActive(true);
    callInviteKind(call.kind);
    callInviteExisting([
      ...(call.inviteeIds ?? []),
      ...(call.participants ?? []).map((participant) => participant.userId),
    ]);
    callInviteSelected([]);
    callInviteOpen(true);
  };

  const confirmCallInvite = (): void => {
    const selected = callInviteSelected();
    if (selected.length === 0) {
      callInviteOpen(false);
      return;
    }
    if (callInviteForActive()) {
      const call = joinedCall();
      if (!call) {
        callInviteOpen(false);
        return;
      }
      emit({
        type: "call:invite",
        conversationId: call.conversationId,
        callId: call.id,
        userIds: selected,
        actorId: me(),
      });
      if (!callsState.controlled) {
        callsState.write(
          getCalls().map((entry) => {
            if (entry.id !== call.id) return entry;
            const inviteeIds = Array.from(new Set([...(entry.inviteeIds ?? []), ...selected]));
            const participants = [...(entry.participants ?? [])];
            for (const id of selected) {
              if (!participants.some((participant) => participant.userId === id)) {
                participants.push({ userId: id, state: "ringing" });
              }
            }
            return { ...entry, inviteeIds, participants };
          }),
        );
      }
    } else {
      startCall(callInviteKind(), selected);
    }
    callInviteOpen(false);
  };

  effect(() => {
    const calls = getCalls();
    const joinedId = joinedCallId();
    if (joinedId) {
      const live = calls.find((call) => call.id === joinedId);
      if (!live || live.status === "ended") endJoinedCall();
      return;
    }
    const userId = me();
    const candidate = calls.find((call) => {
      if (call.status === "ended") return false;
      const participant = call.participants?.find((entry) => entry.userId === userId);
      if (participant?.state === "joined") return true;
      return call.status === "ringing" && call.startedBy === userId;
    });
    if (candidate) joinCall(candidate);
  });

  const openThread = (rootId: string): void => {
    if (!chatThreadRoot(getMessages(), rootId)) return;
    detailsOpen(false);
    threadId(rootId);
    mobilePane("chat");
  };

  const setReply = (ctx: ComposerState, key: string, message: ChatMessage): void => {
    ctx.reply(message);
    ctx.editing(null);
    requestAnimationFrame(() => composerRefs[key]?.focus());
  };

  const clearPendingFiles = (ctx: ComposerState): void => {
    for (const pending of ctx.files()) revokePendingUrl(pending.ownUrl);
    ctx.files([]);
  };

  const startEditing = (ctx: ComposerState, key: string, message: ChatMessage): void => {
    ctx.text(message.content);
    ctx.editing(message.id);
    ctx.reply(null);
    clearPendingFiles(ctx);
    ctx.mention(null);
    requestAnimationFrame(() => {
      const el = composerRefs[key];
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  };

  const copyText = (text: string): void => {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    void clipboard?.writeText(text).catch(() => {});
  };

  const stopTyping = (ctx: ComposerState, thread?: string): void => {
    stopTimer(ctx);
    if (!ctx.typingSent) return;
    ctx.typingSent = false;
    const conversationId = activeId();
    if (!conversationId) return;
    emit({
      type: "message:typing",
      conversationId,
      userId: me(),
      typing: false,
      ...(thread ? { threadId: thread } : {}),
    });
  };

  const pingTyping = (ctx: ComposerState, key: string, thread?: string): void => {
    const conversationId = activeId();
    if (!conversationId) return;
    if (!ctx.typingSent) {
      ctx.typingSent = true;
      emit({
        type: "message:typing",
        conversationId,
        userId: me(),
        typing: true,
        ...(thread ? { threadId: thread } : {}),
      });
    }
    stopTimer(ctx);
    ctx.typingTimer = setTimeout(() => {
      stopTyping(ctx, thread);
    }, 1800);
    void key;
  };

  const uploadPendingFile = async (
    ctx: ComposerState,
    entry: PendingFile,
    threadRoot?: string,
  ): Promise<void> => {
    const conv = getActiveConversation();
    if (!conv) return;
    const context: ChatUploadContext = {
      conversationId: conv.id,
      ...(threadRoot ? { threadId: threadRoot } : {}),
      userId: me(),
    };
    try {
      const result: ChatUploadResult = uploadFileHandler
        ? await uploadFileHandler(entry.file, context)
        : { href: entry.ownUrl };
      const data = typeof result === "string" ? { href: result } : result ?? {};
      ctx.files(
        ctx.files().map((pending) => {
          if (pending.id !== entry.id) return pending;
          const href = data.href ?? data.url ?? pending.href ?? pending.ownUrl;
          const preview = data.preview ?? pending.preview;
          const ownUrl = pending.ownUrl;
          if (ownUrl && ownUrl !== href && ownUrl !== preview) revokePendingUrl(ownUrl);
          return {
            ...pending,
            name: data.name ?? pending.name,
            size: data.size ?? pending.size,
            mime: data.mime ?? pending.mime,
            href,
            preview,
            ownUrl: ownUrl === href || ownUrl === preview ? ownUrl : undefined,
            status: "done",
            error: undefined,
          };
        }),
      );
    } catch (cause) {
      const error = cause instanceof Error ? cause.message : String(cause);
      ctx.files(
        ctx.files().map((pending) =>
          pending.id === entry.id ? { ...pending, status: "error", error } : pending,
        ),
      );
    }
  };

  const retryPendingFile = (
    ctx: ComposerState,
    entry: PendingFile,
    threadRoot?: string,
  ): void => {
    ctx.files(
      ctx.files().map((pending) =>
        pending.id === entry.id
          ? { ...pending, status: "uploading", error: undefined }
          : pending,
      ),
    );
    void uploadPendingFile(ctx, { ...entry, status: "uploading" }, threadRoot);
  };

  const queuePendingFiles = (
    ctx: ComposerState,
    files: File[],
    threadRoot?: string,
  ): void => {
    const added: PendingFile[] = files.map((file) => {
      const ownUrl = createObjectUrl(file);
      const isImage = file.type.startsWith("image/");
      const localDone = !uploadFileHandler && ownUrl != null;
      return {
        id: newChatId("f"),
        file,
        name: file.name,
        size: file.size,
        mime: file.type || undefined,
        href: localDone ? ownUrl : undefined,
        preview: isImage && ownUrl ? ownUrl : undefined,
        ownUrl,
        status: uploadFileHandler ? "uploading" : "done",
      };
    });
    ctx.files([...ctx.files(), ...added]);
    if (uploadFileHandler) {
      for (const entry of added) void uploadPendingFile(ctx, entry, threadRoot);
    }
  };

  const removePendingFile = (ctx: ComposerState, id: string): void => {
    const target = ctx.files().find((pending) => pending.id === id);
    if (target) revokePendingUrl(target.ownUrl);
    ctx.files(ctx.files().filter((pending) => pending.id !== id));
  };

  const sendMessage = (ctx: ComposerState, key: string, threadRoot?: string): void => {
    const conv = getActiveConversation();
    if (!conv) return;
    const userId = me();
    const text = ctx.text().trim();
    const editingId = ctx.editing();

    if (editingId) {
      if (!text) return;
      const editedAt = new Date();
      emit({
        type: "message:edit",
        conversationId: conv.id,
        messageId: editingId,
        content: text,
        editedAt,
      });
      if (!messagesState.controlled) {
        messagesState.write(
          updateChatMessage(messagesState.read(), editingId, { content: text, editedAt }),
        );
      }
      ctx.editing(null);
      ctx.text("");
      stopTyping(ctx, threadRoot);
      return;
    }

    const files = ctx.files();
    if (!text && files.length === 0) return;
    if (files.some((file) => file.status !== "done")) return;
    const attachments: FileItem[] = [];
    const images: MessageImageInput[] = [];
    for (const pending of files) {
      const src = pending.href ?? pending.preview ?? pending.ownUrl;
      if (pending.mime?.startsWith("image/") && src) {
        images.push({ src, alt: pending.name });
        if (pending.ownUrl === src) pendingObjectUrls.delete(pending.ownUrl);
      } else {
        const item: FileItem = {
          name: pending.name,
          size: pending.size,
          ...(pending.mime ? { mime: pending.mime } : {}),
          ...(pending.href ? { href: pending.href } : {}),
        };
        attachments.push(item);
        if (pending.ownUrl && pending.ownUrl === pending.href) {
          pendingObjectUrls.delete(pending.ownUrl);
        }
      }
    }
    const mentions = conv.members
      .map((member) => member.userId)
      .filter(
        (memberId) =>
          memberId !== userId &&
          chatMentionsText(text, chatUserName(getUsers(), memberId)),
      );
    const reply = ctx.reply();
    const now = new Date();
    const message: ChatMessage = {
      id: newChatId("m"),
      clientId: newChatId("c"),
      conversationId: conv.id,
      authorId: userId,
      content: text,
      sentAt: now,
      status: "sent",
      ...(threadRoot ? { threadId: threadRoot } : {}),
      ...(reply ? { replyToId: reply.id } : {}),
      ...(attachments.length > 0 ? { attachments } : {}),
      ...(images.length > 0 ? { images } : {}),
      ...(mentions.length > 0 ? { mentions } : {}),
    };
    emit({
      type: "message:send",
      conversationId: conv.id,
      message,
      ...(threadRoot ? { threadId: threadRoot } : {}),
    });
    if (!messagesState.controlled) {
      messagesState.write(appendChatMessage(messagesState.read(), message));
    }
    rememberDraft(conv.id, "");
    ctx.text("");
    clearPendingFiles(ctx);
    ctx.reply(null);
    ctx.mention(null);
    stopTyping(ctx, threadRoot);
    void key;
  };

  const requestDeleteMessage = (message: ChatMessage): void => {
    deleteMessageTarget(message);
  };

  const deleteMessage = (message: ChatMessage): void => {
    const deletedAt = new Date();
    const conversationId = message.conversationId;
    emit({ type: "message:delete", conversationId, messageId: message.id, deletedAt });
    if (!messagesState.controlled) {
      messagesState.write(deleteChatMessage(messagesState.read(), message.id, deletedAt));
    }
    if (mainCtx.editing() === message.id) {
      mainCtx.editing(null);
      mainCtx.text("");
    }
    if (threadCtx.editing() === message.id) {
      threadCtx.editing(null);
      threadCtx.text("");
    }
    deleteMessageTarget(null);
  };

  const retryMessage = (message: ChatMessage): void => {
    emit({ type: "message:retry", conversationId: message.conversationId, messageId: message.id });
    if (!messagesState.controlled) {
      messagesState.write(updateChatMessage(messagesState.read(), message.id, { status: "sending" }));
    }
  };

  const toggleReaction = (message: ChatMessage, emoji: string): void => {
    const userId = me();
    const active = !message.reactions?.some(
      (reaction) => reaction.emoji === emoji && reaction.userIds.includes(userId),
    );
    emit({
      type: "message:react",
      conversationId: message.conversationId,
      messageId: message.id,
      emoji,
      active,
      userId,
    });
    if (!messagesState.controlled) {
      messagesState.write(
        setChatReaction(messagesState.read(), message.id, emoji, userId, active),
      );
    }
  };

  const togglePin = (message: ChatMessage): void => {
    const pinned = !message.pinned;
    emit({
      type: "message:pin",
      conversationId: message.conversationId,
      messageId: message.id,
      pinned,
    });
    if (!messagesState.controlled) {
      messagesState.write(toggleChatPin(messagesState.read(), message.id, pinned));
    }
  };

  const updateConversationLocal = (
    conversationId: string,
    patch: Partial<ChatConversation> | ((conversation: ChatConversation) => ChatConversation),
  ): void => {
    if (conversationsState.controlled) return;
    conversationsState.write(
      updateChatConversation(conversationsState.read(), conversationId, patch),
    );
  };

  const toggleConversationFlag = (
    conversation: ChatConversation,
    flag: "pinned" | "muted" | "archived",
    value: boolean,
  ): void => {
    const userId = me();
    if (flag === "pinned") {
      emit({ type: "conversation:pin", conversationId: conversation.id, pinned: value, userId });
    } else if (flag === "muted") {
      emit({ type: "conversation:mute", conversationId: conversation.id, muted: value, userId });
    } else {
      emit({
        type: "conversation:archive",
        conversationId: conversation.id,
        archived: value,
        userId,
      });
    }
    updateConversationLocal(conversation.id, { [flag]: value });
    if (flag === "archived" && value && activeId() === conversation.id) {
      activeState.write(null);
    }
  };

  const markConversationUnread = (conversation: ChatConversation): void => {
    const userId = me();
    emit({
      type: "conversation:mark-unread",
      conversationId: conversation.id,
      userId,
      lastReadAt: undefined,
    });
    updateConversationLocal(conversation.id, { lastReadAt: undefined, unreadCount: undefined });
    if (!messagesState.controlled) {
      // Clear the current user's read/delivery receipts on top-level messages.
      const touched: string[] = [];
      const next = messagesState.read().map((message) => {
        if (
          message.conversationId !== conversation.id ||
          message.threadId ||
          message.authorId === userId ||
          !message.receipts?.some((receipt) => receipt.userId === userId)
        ) {
          return message;
        }
        touched.push(message.id);
        return {
          ...message,
          receipts: message.receipts.filter((receipt) => receipt.userId !== userId),
        };
      });
      if (touched.length > 0) messagesState.write(next);
    }
  };

  const createConversation = (): void => {
    const userId = me();
    const conversations = getConversations();
    if (newChatMode() === "direct") {
      const target = newChatDirect();
      if (!target) return;
      const existing = findDirectConversation(conversations, userId, target);
      if (existing) {
        selectConversation(existing.id);
        newChatOpen(false);
        return;
      }
      const conversation: ChatConversation = {
        id: newChatId("c"),
        kind: "direct",
        members: [
          { userId, role: "owner" },
          { userId: target, role: "member" },
        ],
        createdBy: userId,
        createdAt: new Date(),
      };
      emit({
        type: "conversation:create",
        conversation,
        userId,
        directUserId: target,
      });
      if (!conversationsState.controlled) {
        conversationsState.write([...conversations, conversation]);
      }
      newChatOpen(false);
      selectConversation(conversation.id);
      return;
    }

    const title = newChatName().trim();
    const selected = newChatMembers();
    if (!title || selected.length === 0) return;
    const conversation: ChatConversation = {
      id: newChatId("c"),
      kind: "group",
      title,
      description: newChatDesc().trim() || undefined,
      members: [
        { userId, role: "owner" },
        ...selected.map((id) => ({ userId: id, role: "member" as const })),
      ],
      createdBy: userId,
      createdAt: new Date(),
    };
    emit({ type: "conversation:create", conversation, userId });
    if (!conversationsState.controlled) {
      conversationsState.write([...conversations, conversation]);
    }
    pushLocalSystemMessage(conversation.id, {
      type: "group-created",
      actorId: userId,
      value: title,
    });
    newChatOpen(false);
    selectConversation(conversation.id);
  };

  const openGroupSettings = (conversation: ChatConversation): void => {
    groupName(conversation.title ?? "");
    groupDescription(conversation.description ?? "");
    groupAvatar(conversation.avatar ?? "");
    groupSettingsOpen(true);
  };

  const saveGroupSettings = (): void => {
    const conv = getActiveConversation();
    if (!conv) return;
    const userId = me();
    const patch: Partial<ChatConversation> = {
      title: groupName().trim() || conv.title,
      description: groupDescription().trim() || undefined,
      avatar: groupAvatar().trim() || undefined,
    };
    emit({ type: "conversation:update", conversationId: conv.id, patch, userId });
    updateConversationLocal(conv.id, patch);
    groupSettingsOpen(false);
    pushLocalSystemMessage(conv.id, { type: "group-updated", actorId: userId });
  };

  const openAddMembers = (): void => {
    addMembersSelected([]);
    addMembersOpen(true);
  };

  const addMembers = (): void => {
    const conv = getActiveConversation();
    const ids = addMembersSelected();
    if (!conv || ids.length === 0) return;
    const userId = me();
    emit({
      type: "member:add",
      conversationId: conv.id,
      userIds: ids,
      actorId: userId,
      role: "member",
    });
    updateConversationLocal(conv.id, (current) => addChatMembers(current, ids, "member"));
    addMembersOpen(false);
    pushLocalSystemMessage(conv.id, {
      type: "members-added",
      actorId: userId,
      targetIds: ids,
    });
  };

  const removeMember = (conversationId: string, targetId: string): void => {
    const userId = me();
    emit({ type: "member:remove", conversationId, userId: targetId, actorId: userId });
    updateConversationLocal(conversationId, (current) => removeChatMember(current, targetId));
    pushLocalSystemMessage(conversationId, {
      type: "member-removed",
      actorId: userId,
      targetIds: [targetId],
    });
  };

  const changeMemberRole = (conversationId: string, targetId: string, role: ChatMemberRole): void => {
    const userId = me();
    emit({ type: "member:role", conversationId, userId: targetId, role, actorId: userId });
    updateConversationLocal(conversationId, (current) => setChatMemberRole(current, targetId, role));
    pushLocalSystemMessage(conversationId, {
      type: "member-role-changed",
      actorId: userId,
      targetIds: [targetId],
      value: t(`ig.chat.role.${role}`)(),
    });
  };

  const leaveGroup = (): void => {
    const conv = getActiveConversation();
    if (!conv) return;
    const userId = me();
    emit({ type: "conversation:leave", conversationId: conv.id, userId });
    if (!conversationsState.controlled) {
      conversationsState.write(
        conversationsState.read().filter((entry) => entry.id !== conv.id),
      );
    }
    leaveGroupOpen(false);
    activeState.write(null);
  };

  const deleteGroup = (): void => {
    const conv = getActiveConversation();
    if (!conv) return;
    const userId = me();
    emit({ type: "conversation:delete", conversationId: conv.id, userId });
    if (!conversationsState.controlled) {
      conversationsState.write(
        conversationsState.read().filter((entry) => entry.id !== conv.id),
      );
    }
    if (!messagesState.controlled) {
      messagesState.write(
        messagesState.read().filter((entry) => entry.conversationId !== conv.id),
      );
    }
    deleteGroupOpen(false);
    activeState.write(null);
  };

  const changePresence = (presence: ChatPresence): void => {
    const userId = me();
    const lastSeen = presence === "offline" ? new Date() : undefined;
    emit({
      type: "presence:change",
      userId,
      presence,
      ...(lastSeen ? { lastSeen } : {}),
    });
    if (!usersState.controlled) {
      usersState.write(
        updateChatUser(usersState.read(), userId, {
          presence,
          ...(lastSeen ? { lastSeen } : {}),
        }),
      );
    }
  };

  const openDetails = (tab: string): void => {
    threadId(null);
    detailsTab(tab);
    detailsOpen(true);
    mobilePane("chat");
    if (tab === "search") {
      requestAnimationFrame(() => {
        chatRoot?.querySelector<HTMLInputElement>(".ig-chat-search-input input")?.focus();
      });
    }
  };

  const jumpToMessage = (message: ChatMessage): void => {
    const root = message.threadId ?? null;
    if (root) {
      const current = getActiveConversation();
      if (current) {
        threadId(root);
        detailsOpen(false);
      }
    } else {
      threadId(null);
    }
    requestAnimationFrame(() => scrollToMessage(message.id));
  };

  const scrollToMessage = (messageId: string): void => {
    if (!chatRoot) return;
    const id = messageId.replace(/"/g, '\\"');
    const target = chatRoot.querySelector<HTMLElement>(
      `[data-message-id="${id}"]`,
    );
    if (!target) return;
    highlightId(messageId);
    target.scrollIntoView({ block: "center", behavior: "smooth" });
    if (highlightTimer) clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      if (highlightId() === messageId) highlightId(null);
    }, 2600);
  };

  /* ----------------------------- reactive sync ---------------------------- */

  if (typeof window !== "undefined") {
    effect(() => {
      const id = activeId();
      if (id !== resolvedActiveId()) resolvedActiveId(id);
    });

    effect(() => {
      const id = activeId();
      if (id === syncedConversation) return;
      syncedConversation = id;
      const conv = getConversations().find((entry) => entry.id === id);
      clearComposerContext(mainCtx);
      mainCtx.text(id ? draftFor(id, conv) : "");
      if (threadId()) threadId(null);
      searchQuery("");
      if (id) {
        // Mark top-level unread messages once the conversation is visible.
      }
    });

    effect(() => {
      const id = threadId();
      if (id === syncedThread) return;
      syncedThread = id;
      clearComposerContext(threadCtx);
    });

    effect(() => {
      if (!readProp(autoMarkRead, true)) return;
      const conv = getActiveConversation();
      if (!conv) return;
      const userId = me();
      const messages = getMessages();
      const unreadRoot = messages
        .filter(
          (message) =>
            message.conversationId === conv.id &&
            !message.threadId &&
            message.authorId !== userId &&
            message.kind !== "system" &&
            !message.deletedAt &&
            !isChatMessageReadBy(message, userId, conv.lastReadAt),
        )
        .map((message) => message.id);
      if (unreadRoot.length > 0) {
        markRead({ conversationId: conv.id, messageIds: unreadRoot });
      }
      const openThreadId = threadId();
      if (openThreadId) {
        const unreadReplies = chatThreadReplies(messages, openThreadId)
          .filter(
            (message) =>
              message.authorId !== userId &&
              message.kind !== "system" &&
              !message.deletedAt &&
              !isChatMessageReadBy(message, userId),
          )
          .map((message) => message.id);
        if (unreadReplies.length > 0) {
          markRead({
            conversationId: conv.id,
            messageIds: unreadReplies,
            threadId: openThreadId,
          });
        }
      }
    });
  }

  /* ------------------------------ rendering ------------------------------- */

  const iconButton = (
    name: string,
    label: string,
    onclick: (event: MouseEvent) => void,
    options: { class?: string; disabled?: boolean } = {},
  ): Element =>
    Button(
      {
        variant: "ghost",
        size: "icon",
        class: cn("ig-chat-icon-btn", options.class),
        title: label,
        "aria-label": label,
        disabled: options.disabled,
        onclick,
      },
      Icon({ name, size: 16 }),
    );

  const receiptLabel = (summary: ChatReceiptSummary, conv: ChatConversation): string => {
    if (summary.status === "read") {
      if (conv.kind === "direct") {
        const reader = summary.readers[0];
        return reader?.readAt != null
          ? t("ig.chat.readAt", { time: formatClock(reader.readAt) })()
          : t("ig.chat.read")();
      }
      return t("ig.chat.readByOf", { read: summary.readCount, total: summary.total })();
    }
    if (summary.status === "partial") {
      return t("ig.chat.readByOf", { read: summary.readCount, total: summary.total })();
    }
    if (summary.status === "delivered") return t("ig.chat.delivered")();
    if (summary.status === "sending") return t("ig.chat.sending")();
    if (summary.status === "failed") return t("ig.chat.failed")();
    return t("ig.chat.sent")();
  };

  const receiptPopover = (
    message: ChatMessage,
    conv: ChatConversation,
    summary: ChatReceiptSummary,
  ): Element => {
    const users = getUsers();
    const trigger = Button(
      {
        variant: "ghost",
        size: "sm",
        class: "ig-chat-receipt-btn",
        "aria-label": t("ig.chat.readReceipts"),
        title: t("ig.chat.readReceipts"),
      },
      receiptLabel(summary, conv),
    );
    const section = (title: string, rows: Child[], empty?: Child): Child =>
      h("div", { class: "ig-chat-receipt-section" }, [
        h("div", { class: "ig-chat-receipt-section-title" }, title),
        rows.length > 0 ? h("div", { class: "ig-chat-receipt-rows" }, rows) : empty ?? null,
      ]);
    const readerRows = summary.readers.map((receipt) => {
      const user = chatUser(users, receipt.userId);
      return h("div", { class: "ig-chat-receipt-row" }, [
        Avatar(userAvatar(user, { presence: false, size: "sm" })),
        h("span", { class: "ig-chat-receipt-name" }, user.name),
        h("span", { class: "ig-chat-receipt-meta" }, formatClock(receipt.readAt ?? 0)),
      ]);
    });
    const pendingRows = summary.pending.map((id) => {
      const user = chatUser(users, id);
      return h("div", { class: "ig-chat-receipt-row" }, [
        Avatar(userAvatar(user, { size: "sm" })),
        h("span", { class: "ig-chat-receipt-name" }, user.name),
        h("span", { class: "ig-chat-receipt-meta" }, () => chatPresenceText(user)),
      ]);
    });
    const body = h("div", { class: "ig-chat-receipts" }, [
      h("div", { class: "ig-chat-receipts-head" }, [
        t("ig.chat.readReceipts"),
        h("span", { class: "ig-chat-receipts-count" }, `${summary.readCount}/${summary.total}`),
      ]),
      section(t("ig.chat.readers")(), readerRows, h("div", { class: "ig-chat-receipt-empty" }, t("ig.chat.noReaders"))),
      summary.pending.length > 0
        ? section(t("ig.chat.pending")(), pendingRows)
        : null,
    ]);
    void message;
    return Popover(
      { trigger, side: "top", align: "end", class: "ig-chat-receipts-pop" },
      body,
    );
  };

  const buildMessageActions = (
    message: ChatMessage,
    conv: ChatConversation,
    ctx: ComposerState,
    ctxKey: string,
    inThreadPanel: boolean,
  ): Child[] => {
    if (message.deletedAt || message.kind === "system") return [];
    const userId = me();
    const own = message.authorId === userId;
    const perms = chatPermissions(conv, userId);
    const actions: Child[] = [];

    actions.push(
      EmojiPicker({
        trigger: iconButton("smile", t("ig.chat.react")(), () => {}),
        onSelect: (emoji) => toggleReaction(message, emoji),
        columns: 8,
        rows: 5,
        side: "top",
        align: "end",
      }),
    );

    if (!message.threadId && !inThreadPanel) {
      actions.push(
        iconButton("corner-up-left", t("ig.chat.replyInThread")(), () =>
          openThread(message.id),
        ),
      );
    } else {
      actions.push(
        iconButton("corner-up-left", t("ig.chat.quote")(), () =>
          setReply(ctx, ctxKey, message),
        ),
      );
    }

    const menu: MenuEntry[] = [
      { label: t("ig.chat.quote"), onSelect: () => setReply(ctx, ctxKey, message) },
      { label: t("ig.chat.copy"), onSelect: () => copyText(message.content) },
    ];
    if (own) {
      menu.push({
        label: t("ig.chat.edit"),
        onSelect: () => startEditing(ctx, ctxKey, message),
      });
    }
    if (perms.canPin) {
      menu.push({
        label: message.pinned ? t("ig.chat.unpin") : t("ig.chat.pin"),
        onSelect: () => togglePin(message),
      });
    }
    if (message.threadId && !inThreadPanel) {
      menu.push({
        label: t("ig.chat.openThread"),
        onSelect: () => openThread(message.threadId!),
      });
    }
    if (own) {
      menu.push("-", {
        label: t("ig.chat.delete"),
        onSelect: () => requestDeleteMessage(message),
      });
    }
    actions.push(
      DropdownMenu({
        trigger: iconButton("more-horizontal", t("ig.chat.more")(), () => {}),
        items: menu,
        side: "top",
        align: "end",
        class: "ig-chat-menu",
      }),
    );
    return actions;
  };

  const buildMessageItems = (options: {
    conv: ChatConversation;
    messages: ChatMessage[];
    ctx: ComposerState;
    ctxKey: string;
    inThreadPanel: boolean;
    includeDateDividers: boolean;
    includeUnreadDivider: boolean;
    includeTyping: boolean;
    hideThreadSummary?: boolean;
    threadRootId?: string;
  }): MessageItem[] => {
    const {
      conv,
      messages,
      ctx,
      ctxKey,
      inThreadPanel,
      includeDateDividers,
      includeUnreadDivider,
      includeTyping,
      hideThreadSummary = false,
      threadRootId,
    } = options;
    const users = getUsers();
    const allMessages = getMessages();
    const userId = me();
    const meUser = chatUser(users, userId);
    const showReceipts = readProp(readReceipts, true);
    const items: MessageItem[] = [];
    let lastDay = "";

    const firstUnread = includeUnreadDivider
      ? messages.find(
          (message) =>
            message.authorId !== userId &&
            message.kind !== "system" &&
            !message.deletedAt &&
            !isChatMessageReadBy(message, userId, conv.lastReadAt),
        )?.id
      : undefined;
    let unreadDividerInserted = false;

    for (const message of messages) {
      if (includeDateDividers) {
        const key = toISO(chatDate(message.sentAt));
        if (key !== lastDay) {
          lastDay = key;
          items.push({
            kind: "divider",
            content: () => dayLabel(message.sentAt),
          });
        }
      }
      if (
        includeUnreadDivider &&
        firstUnread &&
        !unreadDividerInserted &&
        message.id === firstUnread
      ) {
        unreadDividerInserted = true;
        if (items.length > 0) {
          items.push({ kind: "divider", content: t("ig.chat.newMessages") });
        }
      }

      if (message.kind === "system") {
        items.push({
          id: message.id,
          kind: "system",
          content: () => chatSystemText(message, getUsers()),
          time: formatClock(message.sentAt),
          variant: "default",
        });
        continue;
      }

      const author = chatUser(users, message.authorId);
      const own = message.authorId === userId;
      const deleted = Boolean(message.deletedAt);
      const summary = chatReceiptSummary(message, conv, userId);
      const reactions: MessageReaction[] = (message.reactions ?? []).map((reaction) => {
        const names = reaction.userIds
          .map((id) => chatUserName(users, id))
          .join(", ");
        return {
          emoji: reaction.emoji,
          count: reaction.userIds.length,
          active: reaction.userIds.includes(userId),
          title: names,
          onClick: () => toggleReaction(message, reaction.emoji),
        };
      });

      const original = message.replyToId
        ? allMessages.find((entry) => entry.id === message.replyToId)
        : undefined;
      const reply = message.replyToId
        ? {
            author: original ? chatUserName(users, original.authorId) : undefined,
            content: original
              ? chatMessagePreview(original, 120)
              : t("ig.chat.originalDeleted")(),
            onClick: () => {
              if (original) scrollToMessage(original.id);
            },
          }
        : undefined;

      const footer: Child[] = [];
      if (message.pinned) {
        footer.push(
          h("span", { class: "ig-chat-pinned-mark", title: t("ig.chat.pinned")() }, [
            Icon({ name: "star", size: 12 }),
            t("ig.chat.pinned"),
          ]),
        );
      }
      if (own && !deleted && showReceipts && summary.status !== "sending" && summary.status !== "failed") {
        footer.push(receiptPopover(message, conv, summary));
      }
      if (!message.threadId && !hideThreadSummary) {
        const thread = chatThreadSummary(allMessages, message.id, {
          conversation: conv,
          currentUserId: userId,
        });
        if (thread.count > 0) {
          const participants = thread.participants.slice(0, 3).map((id) =>
            Avatar({
              ...userAvatar(chatUser(users, id), { presence: false, size: "sm" }),
              class: "ig-chat-thread-avatar",
            }),
          );
          const button = Button(
            {
              variant: "ghost",
              size: "sm",
              class: "ig-chat-thread-link",
              onclick: () => openThread(message.id),
            },
            [
              Icon({ name: "corner-up-left", size: 13 }),
              t("ig.chat.threadReplies", { count: thread.count }),
              thread.lastAt
                ? h("span", { class: "ig-chat-thread-time" }, formatListTime(thread.lastAt))
                : null,
              participants.length > 0
                ? AvatarGroup(
                    {
                      class: "ig-chat-thread-avatars",
                      "aria-label": t("ig.chat.threadParticipants"),
                    },
                    participants,
                  )
                : null,
            ],
          );
          footer.push(
            thread.unread > 0
              ? Badge({ value: thread.unread, variant: "default", class: "ig-chat-thread-badge" }, button)
              : button,
          );
        }
      }

      const item: MessageItem = {
        id: message.id,
        align: own ? "end" : "start",
        authorId: message.authorId,
        ...(own
          ? {}
          : {
              avatar: userAvatar(author, { size: "sm", presence: conv.kind === "group" }),
            }),
        header: own ? undefined : conv.kind === "group" ? author.name : undefined,
        time: formatClock(message.sentAt),
        variant: own ? "default" : "secondary",
        edited: Boolean(message.editedAt),
        deleted: deleted ? true : undefined,
        highlighted: () =>
          highlightId() === message.id ||
          (!own && chatMessageMentions(message, meUser)),
        content: deleted ? "" : chatContentWithMentions(message.content, getUsers(), userId),
        ...(message.images ? { image: message.images } : {}),
        ...(message.attachments ? { file: message.attachments } : {}),
        ...(message.linkPreview ? { linkPreview: message.linkPreview } : {}),
        ...(reply ? { reply } : {}),
        ...(reactions.length > 0 ? { reactions } : {}),
        ...(own && showReceipts
          ? {
              status: summary.status,
              onRetry: summary.status === "failed" ? () => retryMessage(message) : undefined,
            }
          : {}),
        actions: buildMessageActions(message, conv, ctx, ctxKey, inThreadPanel),
        footer: footer.length > 0 ? footer : undefined,
      };
      items.push(item);
    }

    if (includeTyping) {
      const typing = (conv.typing ?? []).filter(
        (entry) =>
          entry.userId !== userId &&
          (threadRootId ? entry.threadId === threadRootId : !entry.threadId),
      );
      for (const entry of typing) {
        const user = chatUser(users, entry.userId);
        items.push({
          align: "start",
          authorId: entry.userId,
          avatar: userAvatar(user, { size: "sm" }),
          header: user.name,
          showAvatar: true,
          showHeader: true,
          typing: true,
        });
      }
    }
    return items;
  };

  const buildMentionList = (ctx: ComposerState, key: string): Child => {
    return () => {
      const match = ctx.mention();
      const conv = getActiveConversation();
      if (!match || !conv) return null;
      const users = getUsers();
      const userId = me();
      const members = conv.members
        .map((member) => member.userId)
        .filter((id) => id !== userId)
        .map((id) => chatUser(users, id))
        .filter((user) => fold(user.name).includes(fold(match.query)));
      if (members.length === 0) return null;
      return h(
        "div",
        { class: "ig-chat-mentions", role: "listbox", "aria-label": t("ig.chat.mentions") },
        members.slice(0, 6).map((user) =>
          h(
            "button",
            {
              type: "button",
              class: "ig-chat-mention-row",
              role: "option",
              onmousedown: (event: MouseEvent) => event.preventDefault(),
              onclick: () => {
                const current = ctx.text();
                const active = ctx.mention();
                if (!active) return;
                const next = `${current.slice(0, active.start)}@${user.name} ${current.slice(active.end)}`;
                ctx.text(next);
                ctx.mention(null);
                if (key === "main") {
                  const id = activeId();
                  if (id) rememberDraft(id, next);
                }
                requestAnimationFrame(() => composerRefs[key]?.focus());
              },
            },
            [Avatar(userAvatar(user, { presence: false, size: "sm" })), user.name],
          ),
        ),
      );
    };
  };

  const appendEmoji = (ctx: ComposerState, key: string, emoji: string): void => {
    const current = ctx.text();
    const next = `${current}${emoji}`;
    ctx.text(next);
    if (key === "main" && !ctx.editing()) {
      const id = activeId();
      if (id) rememberDraft(id, next);
    }
    requestAnimationFrame(() => composerRefs[key]?.focus());
  };

  const buildPendingFiles = (ctx: ComposerState, threadRootId?: string): Child =>
    () => {
      const files = ctx.files();
      if (files.length === 0) return null;
      return h(
        "div",
        { class: "ig-chat-pending-files" },
        files.map((file) =>
          h(
            "span",
            {
              class: "ig-chat-pending-file",
              "data-status": file.status,
              title: file.error ?? file.name,
            },
            [
              file.preview && file.mime?.startsWith("image/")
                ? h("img", { class: "ig-chat-pending-thumb", src: file.preview, alt: "" })
                : Icon({ name: file.mime?.startsWith("image/") ? "image" : "file", size: 14 }),
              h("span", { class: "ig-chat-pending-file-name" }, file.name),
              file.size != null
                ? h("span", { class: "ig-chat-pending-file-size" }, formatFileSize(file.size))
                : null,
              file.status === "uploading"
                ? h(
                    "span",
                    { class: "ig-chat-pending-status" },
                    Spinner({ size: "sm", label: t("ig.uploading") }),
                  )
                : null,
              file.status === "error"
                ? h("span", { class: "ig-chat-pending-error", title: file.error ?? "" }, [
                    Icon({ name: "circle-alert", size: 13 }),
                    h("span", { class: "ig-sr-only" }, t("ig.chat.uploadFailed")),
                  ])
                : null,
              file.status === "error"
                ? h(
                    "button",
                    {
                      type: "button",
                      class: "ig-chat-pending-retry",
                      "aria-label": t("ig.chat.retryUpload"),
                      title: t("ig.chat.retryUpload"),
                      onclick: () => retryPendingFile(ctx, file, threadRootId),
                    },
                    Icon({ name: "rotate-cw", size: 12 }),
                  )
                : null,
              h(
                "button",
                {
                  type: "button",
                  class: "ig-chat-pending-remove",
                  "aria-label": t("ig.removeFile", { name: file.name }),
                  onclick: () => removePendingFile(ctx, file.id),
                },
                Icon({ name: "x", size: 12 }),
              ),
            ],
          ),
        ),
      );
    };

  const buildComposer = (
    ctx: ComposerState,
    key: string,
    options: { threadRootId?: string; showBanner?: boolean; conv?: ChatConversation } = {},
  ): Element => {
    const threadRootId = options.threadRootId;
    const conv = options.conv ?? getActiveConversation();
    const perms = conv ? chatPermissions(conv, me()) : null;
    const canPost = Boolean(perms?.canPost);

    const textarea = Textarea({
      class: "ig-chat-textarea",
      rows: 1,
      value: ctx.text,
      placeholder: placeholder ?? t("ig.chat.messagePlaceholder"),
      "aria-label": t("ig.chat.messagePlaceholder"),
      disabled: () => !canPost,
      ref: (el: Element) => {
        composerRefs[key] = el as HTMLTextAreaElement;
      },
      oninput: (event: Event) => {
        const value = (event.target as HTMLTextAreaElement).value;
        ctx.text(value);
        if (key === "main" && !ctx.editing()) {
          const id = activeId();
          if (id) rememberDraft(id, value);
        }
        ctx.mention(mentionMatch(value));
        if (value.trim()) pingTyping(ctx, key, threadRootId);
        else stopTyping(ctx, threadRootId);
      },
      onkeydown: (event: KeyboardEvent) => {
        if (
          event.key === "Enter" &&
          !event.shiftKey &&
          readProp(sendOnEnter, true) &&
          !event.isComposing
        ) {
          event.preventDefault();
          sendMessage(ctx, key, threadRootId);
          return;
        }
        if (event.key === "Escape") {
          if (ctx.editing()) {
            ctx.editing(null);
            ctx.text("");
            stopTyping(ctx, threadRootId);
          } else if (ctx.reply()) {
            ctx.reply(null);
          }
        }
      },
    }) as HTMLTextAreaElement;

    const insertMentionTrigger = (): void => {
      const current = ctx.text();
      const next = current.length > 0 && !/\s$/.test(current) ? `${current} @` : `${current}@`;
      ctx.text(next);
      ctx.mention(mentionMatch(next));
      if (key === "main" && !ctx.editing()) {
        const id = activeId();
        if (id) rememberDraft(id, next);
      }
      requestAnimationFrame(() => {
        const el = composerRefs[key];
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      });
    };

    const attachContent = h("div", { class: "ig-chat-attach-pop" }, [
      FileUpload({
        hideList: true,
        multiple: true,
        maxSize: maxAttachmentSize,
        accept,
        label: t("ig.chat.attachFiles")(),
        hint: t("ig.chat.attachHint")(),
        onPick: (files: File[]) => queuePendingFiles(ctx, files, threadRootId),
      }),
      buildPendingFiles(ctx, threadRootId),
    ]);

    const attachButton = Popover(
      {
        trigger: iconButton("paperclip", t("ig.chat.attach")(), () => {}, { disabled: !canPost }),
        side: "top",
        align: "start",
        class: "ig-chat-attach-popover",
      },
      attachContent,
    );

    const emojiButton = EmojiPicker({
      trigger: iconButton("smile", t("ig.chat.emoji")(), () => {}, { disabled: !canPost }),
      onSelect: (emoji) => appendEmoji(ctx, key, emoji),
      columns: 8,
      rows: 5,
      side: "top",
      align: "start",
    });

    const mentionButton = iconButton(
      "at-sign",
      t("ig.chat.mention")(),
      () => insertMentionTrigger(),
      { disabled: !canPost },
    );

    const bannerContent: Child = () => {
      const editingId = ctx.editing();
      if (editingId) {
        const original = getMessages().find((message) => message.id === editingId);
        return h("div", { class: "ig-chat-composer-banner" }, [
          Icon({ name: "pencil", size: 14 }),
          h("span", { class: "ig-chat-banner-label" }, t("ig.chat.editing")),
          h("span", { class: "ig-chat-banner-text" }, original ? chatMessagePreview(original) : ""),
          h(
            "button",
            {
              type: "button",
              class: "ig-chat-banner-close",
              "aria-label": t("ig.cancel"),
              onclick: () => {
                ctx.editing(null);
                ctx.text("");
              },
            },
            Icon({ name: "x", size: 12 }),
          ),
        ]);
      }
      const reply = ctx.reply();
      if (reply) {
        const author = chatUserName(getUsers(), reply.authorId);
        return h("div", { class: "ig-chat-composer-banner" }, [
          Icon({ name: "corner-up-left", size: 14 }),
          h("span", { class: "ig-chat-banner-label" }, t("ig.chat.replyingTo", { name: author })),
          h("span", { class: "ig-chat-banner-text" }, chatMessagePreview(reply)),
          h(
            "button",
            {
              type: "button",
              class: "ig-chat-banner-close",
              "aria-label": t("ig.cancel"),
              onclick: () => ctx.reply(null),
            },
            Icon({ name: "x", size: 12 }),
          ),
        ]);
      }
      return null;
    };

    const hasContent = (): boolean =>
      Boolean(ctx.text().trim() || ctx.files().length > 0);
    const filesReady = (): boolean =>
      ctx.files().every((file) => file.status === "done");

    const sendButton = Button(
      {
        variant: "default",
        size: "icon",
        class: "ig-chat-send",
        "aria-label": () => (ctx.editing() ? t("ig.save")() : t("ig.chat.send")()),
        title: () => (ctx.editing() ? t("ig.save")() : t("ig.chat.send")()),
        disabled: () =>
          !canPost || (!ctx.editing() && (!hasContent() || !filesReady())),
        onclick: () => sendMessage(ctx, key, threadRootId),
      },
      Icon({ name: "send", size: 17 }),
    );

    return h("div", { class: "ig-chat-composer" }, [
      bannerContent,
      !canPost
        ? h("div", { class: "ig-chat-readonly" }, t("ig.chat.readOnly"))
        : null,
      h("div", { class: "ig-chat-composer-box" }, [
        buildMentionList(ctx, key),
        h("div", { class: "ig-chat-composer-row" }, [
          h("div", { class: "ig-chat-composer-tools" }, [
            attachButton,
            emojiButton,
            mentionButton,
          ]),
          textarea,
          h("div", { class: "ig-chat-composer-send" }, [sendButton]),
        ]),
        buildPendingFiles(ctx, threadRootId),
      ]),
    ]);
  };

  const renderThreadPanel = (conv: ChatConversation, rootId: string): Element => {
    const title = h("div", { class: "ig-chat-side-head" }, [
      h("div", { class: "ig-chat-side-title" }, [
        Icon({ name: "corner-up-left", size: 16 }),
        t("ig.chat.thread"),
      ]),
      iconButton("x", t("ig.close")(), () => threadId(null)),
    ]);

    const rootMessage = Message({
      items: () => {
        const current = chatThreadRoot(getMessages(), rootId);
        if (!current) return [];
        const currentConv = getActiveConversation() ?? conv;
        return buildMessageItems({
          conv: currentConv,
          messages: [current],
          ctx: threadCtx,
          ctxKey: "thread",
          inThreadPanel: true,
          includeDateDividers: false,
          includeUnreadDivider: false,
          includeTyping: false,
          hideThreadSummary: true,
        });
      },
      format: "markdown",
      class: "ig-chat-thread-root-message",
    });

    const rootNode = h("div", { class: "ig-chat-thread-root" }, [
      rootMessage,
      () =>
        chatThreadRoot(getMessages(), rootId)
          ? null
          : Empty({
              icon: Icon({ name: "corner-up-left", size: 24 }),
              title: t("ig.chat.threadMissing"),
              variant: "outline",
            }),
    ]);

    const repliesMessage = Message({
      items: () =>
        buildMessageItems({
          conv: getActiveConversation() ?? conv,
          messages: chatThreadReplies(getMessages(), rootId),
          ctx: threadCtx,
          ctxKey: "thread",
          inThreadPanel: true,
          includeDateDividers: false,
          includeUnreadDivider: false,
          includeTyping: true,
          threadRootId: rootId,
        }),
      format: "markdown",
      live: true,
      autoScroll: false,
      class: "ig-chat-thread-replies",
    });
    attachAutoScroll(repliesMessage as HTMLElement, {
      getEntries: () =>
        chatThreadReplies(getMessages(), rootId).map((message) => ({
          id: message.id,
          authorId: message.authorId,
        })),
      getTypingCount: () =>
        (getActiveConversation()?.typing ?? []).filter(
          (entry) => entry.userId !== me() && entry.threadId === rootId,
        ).length,
      getOwnId: me,
    });

    const repliesNode = h("div", { class: "ig-chat-thread-replies-wrap" }, [
      () => {
        const replies = chatThreadReplies(getMessages(), rootId);
        const currentConv = getActiveConversation() ?? conv;
        const typing = (currentConv.typing ?? []).some(
          (entry) => entry.userId !== me() && entry.threadId === rootId,
        );
        return replies.length === 0 && !typing
          ? h("div", { class: "ig-chat-thread-empty" }, t("ig.chat.noReplies"))
          : null;
      },
      repliesMessage,
    ]);

    const composer = buildComposer(threadCtx, "thread", {
      threadRootId: rootId,
      conv,
    });

    return h("div", { class: "ig-chat-thread-panel", "data-thread": rootId }, [
      title,
      rootNode,
      repliesNode,
      composer,
    ]);
  };

  const renderPinnedTab = (conv: ChatConversation): Child =>
    () => {
      conv = getActiveConversation() ?? conv;
      const users = getUsers();
      const perms = chatPermissions(conv, me());
      const pinned = chatConversationMessages(getMessages(), conv.id)
        .filter((message) => message.pinned && !message.deletedAt && message.kind !== "system")
        .sort((a, b) => chatTime(b.sentAt) - chatTime(a.sentAt));
      if (pinned.length === 0) {
        return Empty({
          icon: Icon({ name: "star", size: 24 }),
          title: t("ig.chat.noPinned"),
          description: t("ig.chat.noPinnedHint"),
          variant: "outline",
        });
      }
      return h(
        "div",
        { class: "ig-chat-detail-list" },
        pinned.map((message) =>
          Item({
            leading: Icon({ name: "star", size: 16 }),
            title: chatUserName(users, message.authorId),
            description: chatMessagePreview(message, 140),
            meta: formatClock(message.sentAt),
            interactive: true,
            onclick: () => jumpToMessage(message),
            trailing: perms.canPin
              ? iconButton(
                  "x",
                  t("ig.chat.unpin")(),
                  (event: MouseEvent) => {
                    event.stopPropagation();
                    togglePin(message);
                  },
                )
              : undefined,
          }),
        ),
      );
    };

  const renderFilesTab = (conv: ChatConversation): Child =>
    () => {
      conv = getActiveConversation() ?? conv;
      const users = getUsers();
      const entries: Array<{ name: string; href?: string; mime?: string; size?: number; author: string; time: string; stamp: number; image?: boolean }> = [];
      for (const message of chatConversationMessages(getMessages(), conv.id)) {
        if (message.deletedAt) continue;
        const author = chatUserName(users, message.authorId);
        const time = formatClock(message.sentAt);
        const stamp = chatTime(message.sentAt);
        for (const file of message.attachments ?? []) {
          entries.push({
            name: file.name,
            href: file.href,
            mime: file.mime,
            size: file.size,
            author,
            time,
            stamp,
          });
        }
        for (const image of message.images ?? []) {
          const img = typeof image === "string" ? { src: image, alt: "" } : image;
          entries.push({
            name: img.alt || t("ig.chat.image")() || "image",
            href: img.src,
            mime: "image/*",
            author,
            time,
            stamp,
            image: true,
          });
        }
      }
      entries.sort((a, b) => b.stamp - a.stamp);
      if (entries.length === 0) {
        return Empty({
          icon: Icon({ name: "folder", size: 24 }),
          title: t("ig.chat.noFiles"),
          description: t("ig.chat.noFilesHint"),
          variant: "outline",
        });
      }
      return h(
        "div",
        { class: "ig-chat-detail-list" },
        entries.map((entry) =>
          Item({
            leading: Icon({ name: entry.image ? "image" : "file-text", size: 18 }),
            title: entry.href
              ? h("a", { class: "ig-chat-file-link", href: entry.href, target: "_blank", rel: "noopener noreferrer" }, entry.name)
              : entry.name,
            subtitle: entry.author,
            meta: entry.time,
            description:
              entry.size != null
                ? formatFileSize(entry.size)
                : entry.mime ?? undefined,
          }),
        ),
      );
    };

  const renderSearchTab = (conv: ChatConversation): Child =>
    () => {
      conv = getActiveConversation() ?? conv;
      const query = searchQuery();
      const results = query.trim()
        ? chatSearchMessages(getMessages(), conv.id, query, { includeThreads: true })
        : [];
      const items: ListItem[] = results.map((message) => ({
        id: message.id,
        title: chatUserName(getUsers(), message.authorId),
        description: chatMessagePreview(message, 140),
        time: formatClock(message.sentAt),
        tags: message.threadId
          ? [{ label: t("ig.chat.thread"), variant: "secondary" }]
          : undefined,
      }));
      return h("div", { class: "ig-chat-search-tab" }, [
        Input({
          class: "ig-chat-search-input",
          type: "search",
          size: "sm",
          value: searchQuery,
          placeholder: t("ig.chat.searchInConversation"),
          "aria-label": t("ig.chat.searchInConversation"),
          oninput: (event: Event) => searchQuery((event.target as HTMLInputElement).value),
        }),
        !query.trim()
          ? h("div", { class: "ig-chat-search-hint" }, t("ig.chat.searchHint"))
          : items.length === 0
            ? Empty({
                icon: Icon({ name: "search", size: 24 }),
                title: t("ig.chat.noSearchResults"),
                variant: "outline",
              })
            : List({
                items,
                dividers: true,
                onSelect: (_id, item) => {
                  const message = results.find((entry) => entry.id === item.id);
                  if (message) jumpToMessage(message);
                },
              }),
      ]);
    };

  const renderInfoTab = (conv: ChatConversation): Child =>
    () => {
      conv = getActiveConversation() ?? conv;
      const users = getUsers();
      const userId = me();
      const perms = chatPermissions(conv, userId);
      if (conv.kind === "direct") {
        const otherId = chatDirectCounterpart(conv, userId);
        const user = chatUser(users, otherId ?? "");
        return h("div", { class: "ig-chat-info" }, [
          h("div", { class: "ig-chat-profile" }, [
            Avatar(userAvatar(user, { size: "lg", presence: true })),
            h("div", { class: "ig-chat-profile-copy" }, [
              h("div", { class: "ig-chat-profile-name" }, user.name),
              user.title ? h("div", { class: "ig-chat-profile-role" }, user.title) : null,
              user.statusMessage
                ? h("div", { class: "ig-chat-profile-status" }, user.statusMessage)
                : null,
            ]),
          ]),
          Separator(),
          h("div", { class: "ig-chat-info-rows" }, [
            h("div", { class: "ig-chat-info-row" }, [
              h("span", { class: "ig-chat-info-label" }, t("ig.chat.presence")),
              h("span", { class: "ig-chat-info-value" }, () => chatPresenceText(user)),
            ]),
            user.lastSeen
              ? h("div", { class: "ig-chat-info-row" }, [
                  h("span", { class: "ig-chat-info-label" }, t("ig.chat.lastConnection")),
                  h("span", { class: "ig-chat-info-value" }, () => chatLastSeenExact(user)),
                ])
              : null,
            user.email
              ? h("div", { class: "ig-chat-info-row" }, [
                  h("span", { class: "ig-chat-info-label" }, t("ig.chat.email")),
                  h("span", { class: "ig-chat-info-value" }, user.email),
                ])
              : null,
          ]),
        ]);
      }

      const members = chatMembers(conv, users);
      const sortedMembers = [...members].sort((a, b) => {
        const rank: Record<ChatMemberRole, number> = { owner: 0, admin: 1, member: 2 };
        return rank[a.role] - rank[b.role] || a.user.name.localeCompare(b.user.name);
      });
      const memberRows = sortedMembers.map((member) => {
        const targetId = member.userId;
        const targetRole = member.role;
        const isSelf = targetId === userId;
        const canChangeRole =
          perms.canChangeRoles && targetRole !== "owner" && !isSelf;
        const canRemove =
          perms.canRemoveMembers && targetRole !== "owner" && !isSelf;
        const actions: MenuEntry[] = [];
        if (canChangeRole) {
          actions.push({
            label: t("ig.chat.makeAdmin"),
            checked: targetRole === "admin",
            onSelect: () => changeMemberRole(conv.id, targetId, "admin"),
          });
          actions.push({
            label: t("ig.chat.makeMember"),
            checked: targetRole === "member",
            onSelect: () => changeMemberRole(conv.id, targetId, "member"),
          });
        }
        if (canRemove) {
          if (actions.length > 0) actions.push("-");
          actions.push({
            label: t("ig.chat.removeMember"),
            onSelect: () => removeMember(conv.id, targetId),
          });
        }
        return Item({
          leading: Avatar(userAvatar(member.user, { size: "sm", presence: true })),
          title: isSelf ? `${member.user.name} (${t("ig.chat.you")()})` : member.user.name,
          subtitle: () => chatPresenceText(member.user),
          description: member.user.statusMessage,
          tags: [{ label: t(`ig.chat.role.${targetRole}`), variant: targetRole === "owner" ? "info" : targetRole === "admin" ? "secondary" : "outline" }],
          trailing:
            actions.length > 0
              ? DropdownMenu({
                  trigger: iconButton("more-horizontal", t("ig.moreOptions")(), () => {}),
                  items: actions,
                  align: "end",
                })
              : undefined,
        });
      });

      return h("div", { class: "ig-chat-info" }, [
        h("div", { class: "ig-chat-profile" }, [
          Avatar({
            ...chatConversationAvatar(conv, users, userId),
            size: "lg",
            presence: undefined,
          } as AvatarProps),
          h("div", { class: "ig-chat-profile-copy" }, [
            h("div", { class: "ig-chat-profile-name" }, chatConversationTitle(conv, users, userId)),
            conv.description
              ? h("div", { class: "ig-chat-profile-status" }, conv.description)
              : null,
            h(
              "div",
              { class: "ig-chat-profile-meta" },
              t("ig.chat.memberCount", { count: conv.members.length }),
            ),
          ]),
        ]),
        h("div", { class: "ig-chat-info-actions" }, [
          perms.canManageGroup
            ? Button({ variant: "outline", size: "sm", onclick: () => openGroupSettings(conv) }, t("ig.chat.editGroup"))
            : null,
          perms.canAddMembers
            ? Button({ variant: "outline", size: "sm", onclick: openAddMembers }, t("ig.chat.addMembers"))
            : null,
          perms.canLeave
            ? Button({ variant: "ghost", size: "sm", onclick: () => leaveGroupOpen(true) }, t("ig.chat.leaveGroup"))
            : null,
          perms.canDeleteGroup
            ? Button({ variant: "error", size: "sm", onclick: () => deleteGroupOpen(true) }, t("ig.chat.deleteGroup"))
            : null,
        ].filter(Boolean)),
        Separator(),
        h("div", { class: "ig-chat-members-title" }, t("ig.chat.members")),
        h("div", { class: "ig-chat-members" }, memberRows),
      ]);
    };

  const renderDetailsPanel = (conv: ChatConversation): Element => {
    const head = h("div", { class: "ig-chat-side-head" }, [
      h("div", { class: "ig-chat-side-title" }, [
        Icon({ name: "circle-info", size: 16 }),
        t("ig.chat.details"),
      ]),
      iconButton("x", t("ig.close")(), () => detailsOpen(false)),
    ]);

    const tabs = Tabs({
      value: detailsTab,
      onValueChange: (value) => detailsTab(value),
      variant: "line",
      class: "ig-chat-details-tabs",
      items: [
        {
          value: "info",
          label: t("ig.chat.info"),
          content: h("div", { class: "ig-chat-tab-body" }, renderInfoTab(conv)),
        },
        {
          value: "pinned",
          label: t("ig.chat.pinned"),
          content: h("div", { class: "ig-chat-tab-body" }, renderPinnedTab(conv)),
        },
        {
          value: "files",
          label: t("ig.chat.files"),
          content: h("div", { class: "ig-chat-tab-body" }, renderFilesTab(conv)),
        },
        {
          value: "search",
          label: t("ig.chat.search"),
          content: h("div", { class: "ig-chat-tab-body" }, renderSearchTab(conv)),
        },
      ],
    });

    return h("div", { class: "ig-chat-details-panel" }, [head, tabs]);
  };

  /* --------------------------------- sidebar ------------------------------ */

  const presenceMenu = (user: ChatUser): Element =>
    DropdownMenu({
      trigger: h("button", { type: "button", class: "ig-chat-me", "aria-label": t("ig.chat.changeStatus") }, [
        Avatar(userAvatar(user, { size: "sm", presence: true })),
        h("span", { class: "ig-chat-me-copy" }, [
          h("span", { class: "ig-chat-me-name" }, user.name),
          h("span", { class: "ig-chat-me-status" }, () => chatPresenceText(user)),
        ]),
      ]),
      items: PRESENCE_ORDER.map((presence) => ({
        label: Indicator({
          variant: presenceIndicator(presence),
          size: "sm",
          label: t(presenceKey(presence)),
        }),
        checked: (user.presence ?? "offline") === presence,
        onSelect: () => changePresence(presence),
      })),
      align: "start",
    });

  const conversationMenuItems = (conversation: ChatConversation): MenuEntry[] => {
    const userId = me();
    if (conversation.archived) {
      return [
        {
          label: t("ig.chat.unarchive"),
          onSelect: () => toggleConversationFlag(conversation, "archived", false),
        },
      ];
    }
    const unread = chatUnreadCount(conversation, getMessages(), userId);
    const items: MenuEntry[] = [
      {
        label: conversation.pinned ? t("ig.chat.unpinConversation") : t("ig.chat.pinConversation"),
        onSelect: () => toggleConversationFlag(conversation, "pinned", !conversation.pinned),
      },
      {
        label: conversation.muted ? t("ig.chat.unmute") : t("ig.chat.mute"),
        onSelect: () => toggleConversationFlag(conversation, "muted", !conversation.muted),
      },
      {
        label: t("ig.chat.archive"),
        onSelect: () => toggleConversationFlag(conversation, "archived", true),
      },
    ];
    if (unread > 0) {
      items.push({
        label: t("ig.chat.markRead"),
        onSelect: () => {
          markRead({
            conversationId: conversation.id,
            messageIds: chatTopLevelMessages(getMessages(), conversation.id)
              .filter((message) => message.authorId !== userId)
              .map((message) => message.id),
          });
        },
      });
    } else {
      items.push({
        label: t("ig.chat.markUnread"),
        onSelect: () => markConversationUnread(conversation),
      });
    }
    return items;
  };

  const conversationListItems = (): ListItem[] => {
    const users = getUsers();
    const userId = me();
    const messages = getMessages();
    const archivedView = showArchived();
    const entries = filterChatConversations(getConversations(), messages, users, userId, {
      query: listQuery(),
      filter: archivedView ? "all" : filter(),
      archived: archivedView ? "only" : "exclude",
    });
    return sortChatConversations(entries, messages).map((conversation) => {
      const title = chatConversationTitle(conversation, users, userId);
      const unread = chatUnreadCount(conversation, messages, userId);
      const last = chatConversationMessages(messages, conversation.id).slice(-1)[0];
      const typing = (conversation.typing ?? []).some(
        (entry) => entry.userId !== userId && !entry.threadId,
      );
      const draft = draftFor(conversation.id, conversation);
      const preview = (): string => {
        if (typing) {
          const names = (conversation.typing ?? [])
            .filter((entry) => entry.userId !== userId && !entry.threadId)
            .map((entry) => chatUserName(users, entry.userId))
            .join(", ");
          return t("ig.chat.typingNames", { names })();
        }
        if (draft.trim()) {
          return `${t("ig.chat.draft")()}: ${chatMessagePreview(
            { id: "", conversationId: conversation.id, authorId: userId, content: draft, sentAt: 0 },
            70,
          )}`;
        }
        if (!last) return t("ig.chat.noMessages")();
        if (last.kind === "system") return chatSystemText(last, users);
        const author = last.authorId === userId ? t("ig.chat.you")() : chatUserName(users, last.authorId);
        const body = chatMessagePreview(last, 70);
        const prefix =
          conversation.kind === "group" || last.authorId !== userId ? `${author}: ` : "";
        const threadPrefix = last.threadId ? `${t("ig.chat.thread")()}: ` : "";
        return `${threadPrefix}${prefix}${body}`;
      };
      const avatarNode = Avatar({
        ...chatConversationAvatar(conversation, users, userId),
        presence:
          conversation.kind === "direct"
            ? chatConversationAvatar(conversation, users, userId).presence
            : undefined,
      });
      return {
        id: conversation.id,
        avatar: unread > 0
          ? Badge({ value: unread, max: 99, variant: "default", position: "top-right" }, avatarNode)
          : avatarNode,
        title: conversation.muted
          ? h("span", { class: "ig-chat-conv-title" }, [
              h("span", { class: "ig-chat-conv-name" }, title),
              h("span", { class: "ig-chat-conv-muted", "aria-label": t("ig.chat.muted"), title: t("ig.chat.muted") }, "🔇"),
            ])
          : title,
        description: () => preview(),
        time: last ? formatListTime(last.sentAt) : formatListTime(conversation.createdAt),
        unread: unread > 0,
        trailing: DropdownMenu({
          trigger: iconButton("more-horizontal", t("ig.chat.conversationActions")(), (event: MouseEvent) => {
            event.stopPropagation();
          }),
          items: conversationMenuItems(conversation),
          side: "bottom",
          align: "end",
          class: "ig-chat-conv-menu",
        }),
        onclick: () => {},
      };
    });
  };

  const sidebar = h("aside", { class: "ig-chat-sidebar" }, [
    h("div", { class: "ig-chat-sidebar-head" }, [
      () => {
        const user = chatUser(getUsers(), me());
        return presenceMenu(user);
      },
      h("div", { class: "ig-chat-sidebar-head-actions" }, [
        () =>
          iconButton(
            "archive",
            showArchived() ? t("ig.chat.backToChats")() : t("ig.chat.archived")(),
            () => {
              showArchived(!showArchived());
              listQuery("");
            },
            { class: showArchived() ? "is-active" : "" },
          ),
        iconButton("plus", t("ig.chat.newChat")(), () => {
          newChatMode("direct");
          newChatDirect(null);
          newChatMembers([]);
          newChatName("");
          newChatDesc("");
          newChatOpen(true);
        }),
      ]),
    ]),
    h("div", { class: "ig-chat-sidebar-search" }, [
      Input({
        type: "search",
        size: "sm",
        value: listQuery,
        placeholder: t("ig.chat.searchChats"),
        "aria-label": t("ig.chat.searchChats"),
        oninput: (event: Event) => listQuery((event.target as HTMLInputElement).value),
      }),
      () =>
        showArchived()
          ? h("div", { class: "ig-chat-archived-bar" }, [
              Icon({ name: "archive", size: 14 }),
              h("span", { class: "ig-chat-archived-label" }, t("ig.chat.archivedView")),
              Button(
                {
                  variant: "ghost",
                  size: "sm",
                  onclick: () => {
                    showArchived(false);
                    filter("all");
                  },
                },
                t("ig.chat.backToChats"),
              ),
            ])
          : ToggleGroup({
              size: "sm",
              variant: "outline",
              class: "ig-chat-filters",
              items: [
                { value: "all", label: t("ig.chat.filterAll") },
                { value: "unread", label: t("ig.chat.filterUnread") },
                { value: "direct", label: t("ig.chat.filterDirect") },
                { value: "group", label: t("ig.chat.filterGroups") },
              ],
              value: filter,
              onValueChange: (value) => filter((value || "all") as ChatConversationFilter),
            }),
    ]),
    h("div", { class: "ig-chat-conversations" }, () => {
      const items = conversationListItems();
      if (items.length === 0) {
        return Empty({
          icon: Icon({ name: showArchived() ? "archive" : "inbox", size: 24 }),
          title: showArchived() ? t("ig.chat.noArchived") : t("ig.chat.noConversations"),
          description: showArchived()
            ? t("ig.chat.noArchivedHint")
            : t("ig.chat.noConversationsHint"),
          variant: "outline",
        });
      }
      return List({
        items,
        selected: () => activeId(),
        dividers: false,
        class: "ig-chat-conv-list",
        onSelect: (id) => selectConversation(id),
      });
    }),
  ]);

  /* ---------------------------------- main -------------------------------- */

  const renderHeader = (conv: ChatConversation): Element => {
    const users = getUsers();
    const userId = me();
    const avatar = chatConversationAvatar(conv, users, userId);
    const title = chatConversationTitle(conv, users, userId);
    const online = conv.kind === "direct";
    const other = online ? chatDirectCounterpart(conv, userId) : undefined;
    const otherUser = other ? chatUser(users, other) : undefined;
    const activeCall = chatActiveCall(getCalls(), conv.id);
    const canJoinActive =
      activeCall != null &&
      activeCall.status === "active" &&
      joinedCallId() !== activeCall.id &&
      !callDeclinedIds()[activeCall.id] &&
      chatCallInvited(activeCall, userId);
    const callActions = activeCall
      ? canJoinActive && activeCall
        ? iconButton("phone", t("ig.chat.joinCall")(), () => acceptCall(activeCall))
        : null
      : callFeatureEnabled()
        ? [
            iconButton("phone", t("ig.chat.callAudio")(), () => requestCall("audio")),
            iconButton("video", t("ig.chat.callVideo")(), () => requestCall("video")),
          ]
        : null;

    const subtitle: Child = () => {
      const typing = (conv.typing ?? []).filter(
        (entry) => entry.userId !== userId && !entry.threadId,
      );
      if (typing.length > 0) {
        const names = typing.map((entry) => chatUserName(getUsers(), entry.userId)).join(", ");
        return t("ig.chat.typingNames", { names });
      }
      return chatConversationPresence(conv, getUsers(), userId);
    };

    return h("header", { class: "ig-chat-header" }, [
      iconButton("chevron-left", t("ig.chat.back")(), () => mobilePane("list"), {
        class: "ig-chat-back",
      }),
      Tooltip(
        {
          trigger: h("span", { class: "ig-chat-header-avatar" }, [
            Avatar({
              ...avatar,
              size: "sm",
              presence: online ? avatar.presence : undefined,
            }),
          ]),
          side: "bottom",
        },
        () =>
          otherUser
            ? chatLastSeenExact(otherUser)
            : chatConversationTitle(conv, getUsers(), userId),
      ),
      h("div", { class: "ig-chat-header-copy" }, [
        h("div", { class: "ig-chat-header-title" }, title),
        h("div", { class: "ig-chat-header-subtitle" }, subtitle),
      ]),
      h("div", { class: "ig-chat-header-actions" }, [
        callActions,
        iconButton("search", t("ig.chat.search")(), () => openDetails("search")),
        iconButton("star", t("ig.chat.pinned")(), () => openDetails("pinned")),
        iconButton("circle-info", t("ig.chat.details")(), () => {
          if (threadId()) {
            threadId(null);
            detailsOpen(true);
          } else {
            detailsOpen(!detailsOpen());
          }
          detailsTab("info");
        }),
      ]),
    ]);
  };

  const renderMain = (conv: ChatConversation): Element => {
    const mainItems = (): MessageItem[] => {
      const current = getActiveConversation() ?? conv;
      return buildMessageItems({
        conv: current,
        messages: chatTopLevelMessages(getMessages(), current.id),
        ctx: mainCtx,
        ctxKey: "main",
        inThreadPanel: false,
        includeDateDividers: true,
        includeUnreadDivider: true,
        includeTyping: true,
      });
    };

    const timeline = Message({
      items: mainItems,
      format: "markdown",
      live: true,
      autoScroll: false,
      class: "ig-chat-timeline",
      "aria-label": t("ig.chat.messages"),
      role: "log",
    });
    attachAutoScroll(timeline as HTMLElement, {
      getEntries: () =>
        chatTopLevelMessages(getMessages(), conv.id).map((message) => ({
          id: message.id,
          authorId: message.authorId,
        })),
      getTypingCount: () =>
        (getActiveConversation()?.typing ?? []).filter(
          (entry) => entry.userId !== me() && !entry.threadId,
        ).length,
      getOwnId: me,
    });

    const emptyOverlay = () => {
      const current = getActiveConversation() ?? conv;
      return chatTopLevelMessages(getMessages(), current.id).length === 0 &&
        !(current.typing ?? []).some((entry) => entry.userId !== me() && !entry.threadId)
        ? Empty({
            icon: Icon({ name: "corner-up-left", size: 26 }),
            title: t("ig.chat.noMessagesYet"),
            description: t("ig.chat.noMessagesHint"),
            variant: "outline",
            class: "ig-chat-timeline-empty",
          })
        : null;
    };

    const loadOlder = () =>
      readProp(hasMore, false)
        ? h("div", { class: "ig-chat-load-more" }, [
            Button(
              {
                variant: "ghost",
                size: "sm",
                onclick: () => {
                  emit({
                    type: "history:load",
                    conversationId: conv.id,
                    before: chatTopLevelMessages(getMessages(), conv.id)[0]?.sentAt,
                  });
                },
              },
              t("ig.chat.loadOlder"),
            ),
          ])
        : null;

    return h("div", { class: "ig-chat-main-inner", "data-conversation": conv.id }, [
      () => {
        const current = getActiveConversation() ?? conv;
        return renderHeader(current);
      },
      h("div", { class: "ig-chat-timeline-area" }, [
        loadOlder,
        timeline,
        emptyOverlay,
      ]),
      buildComposer(mainCtx, "main", { conv }),
    ]);
  };

  const emptyMain = (): Element =>
    h("div", { class: "ig-chat-empty" }, [
      Empty({
        icon: Icon({ name: "inbox", size: 28 }),
        title: t("ig.chat.noConversationSelected"),
        description: t("ig.chat.noConversationSelectedHint"),
      }),
    ]);

  const main = h("main", { class: "ig-chat-main" }, () => {
    const id = resolvedActiveId();
    if (!id) return emptyMain();
    const conv = untrack(() => getConversations().find((entry) => entry.id === id));
    if (!conv) return emptyMain();
    return renderMain(conv);
  });

  const rightPanel = h("aside", { class: "ig-chat-side" }, () => {
    const id = resolvedActiveId();
    const openThread = threadId();
    const showDetails = detailsOpen();
    if (!id) return null;
    const conv = untrack(() => getConversations().find((entry) => entry.id === id));
    if (!conv) return null;
    if (openThread) return renderThreadPanel(conv, openThread);
    if (showDetails) return renderDetailsPanel(conv);
    return null;
  });

  /* -------------------------------- dialogs ------------------------------- */

  const otherUsers = (): ChatUser[] => {
    const userId = me();
    return getUsers().filter((user) => user.id !== userId);
  };

  const newChatContent = h("div", { class: "ig-chat-dialog-body" }, [
    ToggleGroup({
      items: [
        { value: "direct", label: t("ig.chat.directChat") },
        { value: "group", label: t("ig.chat.groupChat") },
      ],
      value: newChatMode,
      onValueChange: (value) => newChatMode((value || "direct") as "direct" | "group"),
      class: "ig-chat-newchat-mode",
    }),
    () => {
      if (newChatMode() === "direct") {
        return Field(
          { label: t("ig.chat.person") },
          Combobox({
            items: () =>
              otherUsers().map((user) => ({ value: user.id, label: user.name })),
            value: newChatDirect,
            onValueChange: (value) => newChatDirect(value),
            placeholder: t("ig.chat.searchPerson")(),
          }),
        );
      }
      return h("div", { class: "ig-chat-form" }, [
        Field(
          { label: t("ig.chat.groupName"), required: true },
          Input({
            value: newChatName,
            oninput: (event: Event) => newChatName((event.target as HTMLInputElement).value),
            placeholder: t("ig.chat.groupNamePlaceholder")(),
          }),
        ),
        Field(
          { label: t("ig.chat.groupDescription") },
          Textarea({
            rows: 2,
            value: newChatDesc,
            oninput: (event: Event) => newChatDesc((event.target as HTMLTextAreaElement).value),
            placeholder: t("ig.chat.groupDescriptionPlaceholder")(),
          }),
        ),
        Field(
          { label: t("ig.chat.members") },
          Combobox({
            multiple: true,
            items: () =>
              otherUsers().map((user) => ({ value: user.id, label: user.name })),
            value: newChatMembers,
            onValueChange: (value) => newChatMembers(value ?? []),
            placeholder: t("ig.chat.selectMembers")(),
          }),
        ),
      ]);
    },
  ]);

  const canCreateNewChat = (): boolean =>
    newChatMode() === "direct"
      ? Boolean(newChatDirect())
      : Boolean(newChatName().trim() && newChatMembers().length > 0);

  const newChatDialog = Dialog(
    {
      open: newChatOpen,
      onOpenChange: (value) => newChatOpen(value),
      title: t("ig.chat.newChat"),
      footer: [
        Button({ variant: "outline", onclick: () => newChatOpen(false) }, t("ig.cancel")),
        Button(
          {
            disabled: () => !canCreateNewChat(),
            onclick: createConversation,
          },
          t("ig.chat.create"),
        ),
      ],
    },
    newChatContent,
  );

  const groupSettingsDialog = Dialog(
    {
      open: groupSettingsOpen,
      onOpenChange: (value) => groupSettingsOpen(value),
      title: t("ig.chat.editGroup"),
      footer: [
        Button({ variant: "outline", onclick: () => groupSettingsOpen(false) }, t("ig.cancel")),
        Button({ onclick: saveGroupSettings }, t("ig.save")),
      ],
    },
    h("div", { class: "ig-chat-form" }, [
      Field(
        { label: t("ig.chat.groupName"), required: true },
        Input({
          value: groupName,
          oninput: (event: Event) => groupName((event.target as HTMLInputElement).value),
        }),
      ),
      Field(
        { label: t("ig.chat.groupDescription") },
        Textarea({
          rows: 2,
          value: groupDescription,
          oninput: (event: Event) => groupDescription((event.target as HTMLTextAreaElement).value),
        }),
      ),
      Field(
        { label: t("ig.chat.groupAvatar") },
        Input({
          type: "url",
          value: groupAvatar,
          placeholder: "https://…",
          oninput: (event: Event) => groupAvatar((event.target as HTMLInputElement).value),
        }),
      ),
    ]),
  );

  const addMembersDialog = Dialog(
    {
      open: addMembersOpen,
      onOpenChange: (value) => addMembersOpen(value),
      title: t("ig.chat.addMembers"),
      footer: [
        Button({ variant: "outline", onclick: () => addMembersOpen(false) }, t("ig.cancel")),
        Button(
          {
            disabled: () => addMembersSelected().length === 0,
            onclick: addMembers,
          },
          t("ig.chat.add"),
        ),
      ],
    },
    Field(
      { label: t("ig.chat.members") },
      Combobox({
        multiple: true,
        items: () => {
          const conv = getActiveConversation();
          const existing = new Set((conv?.members ?? []).map((member) => member.userId));
          return otherUsers()
            .filter((user) => !existing.has(user.id))
            .map((user) => ({ value: user.id, label: user.name }));
        },
        value: addMembersSelected,
        onValueChange: (value) => addMembersSelected(value ?? []),
        placeholder: t("ig.chat.selectMembers")(),
      }),
    ),
  );

  const leaveDialog = Dialog(
    {
      open: leaveGroupOpen,
      onOpenChange: (value) => leaveGroupOpen(value),
      title: t("ig.chat.leaveGroup"),
      description: t("ig.chat.leaveGroupConfirm"),
      footer: [
        Button({ variant: "outline", onclick: () => leaveGroupOpen(false) }, t("ig.cancel")),
        Button({ variant: "error", onclick: leaveGroup }, t("ig.chat.leave")),
      ],
    },
    "",
  );

  const deleteGroupDialog = Dialog(
    {
      open: deleteGroupOpen,
      onOpenChange: (value) => deleteGroupOpen(value),
      title: t("ig.chat.deleteGroup"),
      description: t("ig.chat.deleteGroupConfirm"),
      footer: [
        Button({ variant: "outline", onclick: () => deleteGroupOpen(false) }, t("ig.cancel")),
        Button({ variant: "error", onclick: deleteGroup }, t("ig.delete")),
      ],
    },
    "",
  );

  const deleteMessageDialog = Dialog(
    {
      open: () => deleteMessageTarget() != null,
      onOpenChange: (value) => {
        if (!value) deleteMessageTarget(null);
      },
      title: t("ig.chat.deleteMessage"),
      description: t("ig.chat.deleteMessageConfirm"),
      footer: [
        Button({ variant: "outline", onclick: () => deleteMessageTarget(null) }, t("ig.cancel")),
        Button(
          {
            variant: "error",
            onclick: () => {
              const target = deleteMessageTarget();
              if (target) deleteMessage(target);
            },
          },
          t("ig.delete"),
        ),
      ],
    },
    "",
  );

  const callInviteDialog = Dialog(
    {
      open: callInviteOpen,
      onOpenChange: (value) => callInviteOpen(value),
      title: () =>
        callInviteForActive()
          ? t("ig.chat.invite")()
          : callInviteKind() === "video"
            ? t("ig.chat.callVideo")()
            : t("ig.chat.callAudio")(),
      footer: [
        Button({ variant: "outline", onclick: () => callInviteOpen(false) }, t("ig.cancel")),
        Button(
          {
            disabled: () => callInviteSelected().length === 0,
            onclick: confirmCallInvite,
          },
          () => (callInviteForActive() ? t("ig.chat.invite")() : t("ig.chat.startCall")()),
        ),
      ],
    },
    () => {
      const candidates = callInviteCandidates();
      return h("div", { class: "ig-chat-dialog-body" }, [
        h(
          "p",
          { class: "ig-chat-call-invite-hint" },
          callInviteForActive()
            ? t("ig.chat.inviteToCall")()
            : callInviteKind() === "video"
              ? t("ig.chat.callVideo")()
              : t("ig.chat.callAudio")(),
        ),
        candidates.length > 0
          ? List({
              items: () =>
                callInviteCandidates().map((user) => ({
                  id: user.id,
                  title: user.name,
                  avatar: userAvatar(user, { size: "sm", presence: false }),
                })),
              selectedIds: callInviteSelected,
              onSelectionChange: (ids) => callInviteSelected(ids),
              dividers: false,
              class: "ig-chat-call-invite-list",
            })
          : h("div", { class: "ig-chat-call-invite-empty" }, t("ig.noResults")),
      ]);
    },
  );

  const incomingCallDialog = Dialog(
    {
      open: () => incomingCall() != null,
      showClose: false,
      dismissible: false,
      onOpenChange: () => {},
      title: () => {
        const call = incomingCall();
        if (!call) return "";
        return call.kind === "video"
          ? t("ig.chat.incomingCallVideo")()
          : t("ig.chat.incomingCallAudio")();
      },
      footer: [
        Button(
          {
            variant: "error",
            onclick: () => {
              const call = incomingCall();
              if (call) declineCall(call);
            },
          },
          t("ig.chat.decline"),
        ),
        Button(
          {
            "data-autofocus": true,
            onclick: () => {
              const call = incomingCall();
              if (call) acceptCall(call);
            },
          },
          t("ig.chat.accept"),
        ),
      ],
    },
    () => {
      const call = incomingCall();
      if (!call) return null;
      const users = getUsers();
      const caller = chatUser(users, call.startedBy);
      const name = caller?.name ?? chatUserName(users, call.startedBy);
      return h("div", { class: "ig-chat-incoming-call" }, [
        Avatar({
          alt: name,
          src: caller?.avatar,
          size: "lg",
          presence: caller?.presence,
        }),
        h("div", { class: "ig-chat-incoming-call-info" }, [
          h("div", { class: "ig-chat-incoming-call-name" }, name),
          h(
            "div",
            { class: "ig-chat-incoming-call-kind" },
            call.kind === "video" ? t("ig.chat.callVideo") : t("ig.chat.callAudio"),
          ),
        ]),
      ]);
    },
  );

  /* ------------------------------ call overlay ---------------------------- */

  const callGridEl = h("div", { class: "ig-chat-call-grid" }) as HTMLElement;

  const callTileInfos = (call: ChatCall, media: ChatCallMediaState | null) => {
    const users = getUsers();
    const userId = me();
    const mediaById = new Map((media?.participants ?? []).map((entry) => [entry.userId, entry]));
    const ids: string[] = [];
    const add = (id: string): void => {
      if (id && !ids.includes(id)) ids.push(id);
    };
    add(userId);
    for (const participant of call.participants ?? []) add(participant.userId);
    for (const participant of media?.participants ?? []) add(participant.userId);
    for (const id of call.inviteeIds ?? []) if (id !== userId) add(id);
    return ids.map((id) => {
      const entry = mediaById.get(id);
      const user = chatUser(users, id);
      const callParticipant = call.participants?.find((item) => item.userId === id);
      const self = id === userId;
      const fallbackSelf =
        self && !entry && media
          ? {
              microphoneOn: media.microphoneOn,
              cameraOn: media.cameraOn,
              screenSharing: media.screenSharing,
            }
          : undefined;
      return {
        userId: id,
        name: self ? t("ig.chat.you")() : entry?.name ?? user?.name ?? chatUserName(users, id),
        avatar: entry?.avatar ?? user?.avatar,
        microphoneOn: entry?.microphoneOn ?? fallbackSelf?.microphoneOn ?? true,
        cameraOn: entry?.cameraOn ?? fallbackSelf?.cameraOn ?? false,
        screenSharing: entry?.screenSharing ?? fallbackSelf?.screenSharing ?? false,
        speaking: entry?.speaking ?? false,
        connected: entry
          ? entry.connected !== false
          : self
            ? Boolean(media?.connected)
            : callParticipant?.state === "joined",
        ringing: callParticipant?.state === "ringing" && !entry?.connected,
        self,
      };
    });
  };

  const callTileMap = new Map<
    string,
    {
      root: HTMLElement;
      video: HTMLVideoElement;
      screen: HTMLVideoElement;
      name: HTMLElement;
      badge: HTMLElement;
    }
  >();

  const clearCallTiles = (): void => {
    for (const tile of callTileMap.values()) {
      try {
        callConnection?.detachVideo(tile.video);
        callConnection?.detachVideo(tile.screen);
      } catch {}
      tile.root.remove();
    }
    callTileMap.clear();
  };

  effect(() => {
    const call = joinedCall();
    const media = callMediaState();
    callTick();
    if (!call) {
      clearCallTiles();
      return;
    }
    const infos = callTileInfos(call, media);
    const ids = new Set(infos.map((info) => info.userId));
    for (const [id, tile] of [...callTileMap]) {
      if (ids.has(id)) continue;
      try {
        callConnection?.detachVideo(tile.video);
        callConnection?.detachVideo(tile.screen);
      } catch {}
      tile.root.remove();
      callTileMap.delete(id);
    }
    for (const info of infos) {
      let tile = callTileMap.get(info.userId);
      if (!tile) {
        const video = h("video", {
          class: "ig-chat-call-video",
          autoplay: true,
          playsinline: true,
          muted: info.self,
        }) as HTMLVideoElement;
        const screen = h("video", {
          class: "ig-chat-call-video ig-chat-call-screen",
          autoplay: true,
          playsinline: true,
          muted: info.self,
        }) as HTMLVideoElement;
        const name = h("span", { class: "ig-chat-call-tile-name" }) as HTMLElement;
        const badge = h("span", { class: "ig-chat-call-tile-badge" }) as HTMLElement;
        const root = h(
          "div",
          { class: "ig-chat-call-tile", "data-user": info.userId },
          [
            video,
            screen,
            h("div", { class: "ig-chat-call-tile-fallback" }, [
              Avatar({ alt: info.name, src: info.avatar, size: "lg" }),
              name,
            ]),
            badge,
          ],
        ) as HTMLElement;
        callGridEl.appendChild(root);
        tile = { root, video, screen, name, badge };
        callTileMap.set(info.userId, tile);
        try {
          callConnection?.attachVideo(info.userId, "camera", video);
          callConnection?.attachVideo(info.userId, "screen", screen);
        } catch {}
      }
      tile.root.className = cn(
        "ig-chat-call-tile",
        info.self && "is-self",
        info.speaking && "is-speaking",
        info.ringing && "is-ringing",
        !info.connected && "is-disconnected",
      );
      tile.root.dataset.camera = info.cameraOn && info.connected && call.kind === "video" ? "on" : "off";
      tile.root.dataset.screen = info.screenSharing && info.connected ? "on" : "off";
      tile.root.dataset.audio = info.microphoneOn ? "on" : "off";
      tile.name.textContent = info.name;
      tile.badge.textContent = info.ringing
        ? t("ig.chat.calling")()
        : info.microphoneOn
          ? ""
          : t("ig.chat.muted")();
    }
  });

  const callTitleText = (): string => {
    const call = joinedCall();
    if (!call) return "";
    const conv = getConversations().find((entry) => entry.id === call.conversationId);
    if (conv) return chatConversationTitle(conv, getUsers(), me());
    return call.kind === "video" ? t("ig.chat.callVideo")() : t("ig.chat.callAudio")();
  };

  const callStatusText = (): string => {
    const call = joinedCall();
    if (!call) return "";
    callTick();
    const media = callMediaState();
    if (media?.connecting) {
      if (call.status === "ringing" && !media.connected) return t("ig.chat.calling")();
      return t("ig.chat.connecting")();
    }
    if (media?.connected) {
      const elapsed = formatCallDuration(chatCallDuration(call));
      return `${t("ig.chat.connected")()} · ${elapsed}`;
    }
    if (media?.error) return t("ig.chat.callFailed")();
    if (call.status === "ringing") return t("ig.chat.calling")();
    return t("ig.chat.connecting")();
  };

  const toggleCallMedia = (
    method: "setMicrophoneEnabled" | "setCameraEnabled" | "setScreenShareEnabled",
    next: boolean,
  ): void => {
    const connection = callConnection;
    if (!connection) return;
    try {
      const result = connection[method](next);
      if (result && typeof (result as Promise<void>).catch === "function") {
        (result as Promise<void>).catch(() => {});
      }
    } catch {}
  };

  const renderCallControls = (): Child => {
    const call = joinedCall();
    if (!call) return null;
    const media = callMediaState();
    const micOn = media?.microphoneOn ?? false;
    const camOn = media?.cameraOn ?? false;
    const screenOn = media?.screenSharing ?? false;
    const conv = getConversations().find((entry) => entry.id === call.conversationId);
    const minimized = callMinimized();
    const hangUpLabel = t("ig.chat.hangUp")();
    return h("div", { class: "ig-chat-call-controls" }, [
      h("div", { class: "ig-chat-call-controls-main" }, [
        iconButton(
          micOn ? "mic" : "mic-off",
          micOn ? t("ig.chat.mute")() : t("ig.chat.unmute")(),
          () => toggleCallMedia("setMicrophoneEnabled", !(callMediaState()?.microphoneOn ?? false)),
          { class: cn("ig-chat-call-control", micOn && "is-on") },
        ),
        call.kind === "video"
          ? iconButton(
              camOn ? "video" : "video-off",
              camOn ? t("ig.chat.turnOffCamera")() : t("ig.chat.turnOnCamera")(),
              () => toggleCallMedia("setCameraEnabled", !(callMediaState()?.cameraOn ?? false)),
              { class: cn("ig-chat-call-control", camOn && "is-on") },
            )
          : null,
        iconButton(
          "monitor",
          screenOn ? t("ig.chat.stopShare")() : t("ig.chat.shareScreen")(),
          () =>
            toggleCallMedia("setScreenShareEnabled", !(callMediaState()?.screenSharing ?? false)),
          { class: cn("ig-chat-call-control", screenOn && "is-on") },
        ),
        !minimized && conv?.kind === "group"
          ? iconButton("user-plus", t("ig.chat.invite")(), openActiveCallInvite, {
              class: "ig-chat-call-control",
            })
          : null,
        iconButton(
          minimized ? "maximize-2" : "minimize-2",
          minimized ? t("ig.chat.expandCall")() : t("ig.chat.minimizeCall")(),
          () => callMinimized(!callMinimized()),
          { class: "ig-chat-call-control" },
        ),
      ]),
      Button(
        {
          variant: "error",
          size: "icon",
          class: "ig-chat-call-control ig-chat-call-hangup",
          title: hangUpLabel,
          "aria-label": hangUpLabel,
          onclick: () => {
            const current = joinedCall();
            if (current) leaveCall(current);
          },
        },
        Icon({ name: "phone-off", size: 16 }),
      ),
    ]);
  };

  const callOverlay = h(
    "div",
    {
      class: "ig-chat-call-overlay",
      hidden: () => !joinedCallId(),
      "data-minimized": () => (callMinimized() ? "true" : "false"),
      "data-kind": () => joinedCall()?.kind ?? "audio",
    },
    h("div", { class: "ig-chat-call-panel", role: "dialog", "aria-modal": "false" }, [
      h("div", { class: "ig-chat-call-header" }, [
        h("div", { class: "ig-chat-call-heading" }, [
          h("div", { class: "ig-chat-call-title" }, callTitleText),
          h("div", { class: "ig-chat-call-status" }, callStatusText),
        ]),
      ]),
      h("div", { class: "ig-chat-call-error", role: "alert" }, () => callMediaState()?.error ?? ""),
      callGridEl,
      () => renderCallControls(),
    ]),
  );

  /* ---------------------------------- root -------------------------------- */

  chatRoot = h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-chat", cls),
      "data-mobile-pane": () => mobilePane(),
      "data-right-open": () => (threadId() || detailsOpen() ? "true" : "false"),
    },
    [
      sidebar,
      main,
      rightPanel,
      newChatDialog,
      groupSettingsDialog,
      addMembersDialog,
      leaveDialog,
      deleteGroupDialog,
      deleteMessageDialog,
      callInviteDialog,
      incomingCallDialog,
      callOverlay,
    ],
  ) as HTMLElement;

  onCleanup(chatRoot, () => {
    stopTimer(mainCtx);
    stopTimer(threadCtx);
    cleanupCallConnection();
    clearCallTiles();
    if (highlightTimer) clearTimeout(highlightTimer);
    for (const url of pendingObjectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
    pendingObjectUrls.clear();
  });

  return chatRoot;
}
