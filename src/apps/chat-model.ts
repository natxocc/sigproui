import { fold } from "../core/text.ts";
import { sameDay } from "../core/dates.ts";
import { relativeTime } from "../core/time.ts";
import { formatWith } from "../lang/format.ts";
import { t } from "../lang/index.ts";
import type { AvatarPresence } from "../components/avatar.ts";
import type { FileItem } from "../components/_file-chip.ts";
import type {
  MessageImageInput,
  MessageLinkPreview,
  MessageStatus,
} from "../components/message.ts";

/** Date values accepted by the chat model (Date, ISO string or timestamp). */
export type ChatDate = Date | string | number;

export type ChatPresence = "online" | "away" | "busy" | "dnd" | "offline";

export interface ChatUser {
  id: string;
  name: string;
  /** Avatar image URL. */
  avatar?: string;
  presence?: ChatPresence;
  /** Last connection time, persisted by the backend. */
  lastSeen?: ChatDate;
  /** Optional custom status shown under the name. */
  statusMessage?: string;
  email?: string;
  title?: string;
}

export type ChatConversationKind = "direct" | "group";
export type ChatMemberRole = "owner" | "admin" | "member";

export interface ChatMember {
  userId: string;
  role: ChatMemberRole;
  joinedAt?: ChatDate;
}

export interface ChatTyping {
  userId: string;
  threadId?: string;
}

export interface ChatConversation {
  id: string;
  kind: ChatConversationKind;
  /** Group title. Direct conversations derive their title from the other member. */
  title?: string;
  description?: string;
  avatar?: string;
  color?: string;
  members: ChatMember[];
  createdBy?: string;
  createdAt?: ChatDate;
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  draft?: string;
  /** Last time the current user read the conversation. */
  lastReadAt?: ChatDate;
  /** Server-provided unread count (useful when history is paginated). */
  unreadCount?: number;
  typing?: ChatTyping[];
}

export interface ChatReceipt {
  userId: string;
  deliveredAt?: ChatDate;
  readAt?: ChatDate;
}

/* --------------------------------- calls -------------------------------- */

export type ChatCallKind = "audio" | "video";
export type ChatCallStatus = "ringing" | "active" | "ended";
export type ChatCallParticipantState = "ringing" | "joined" | "left";
export type ChatCallTrackSource = "camera" | "screen";

/** A participant entry from the server-side call registry. */
export interface ChatCallParticipant {
  userId: string;
  state: ChatCallParticipantState;
  joinedAt?: ChatDate;
  leftAt?: ChatDate;
}

/**
 * Server truth about a call: who started it, who was invited and who is in.
 * Chat renders call UI from these entries; media itself is provided by the
 * injected `callMedia` factory (see ChatCallConnection).
 */
export interface ChatCall {
  id: string;
  conversationId: string;
  kind: ChatCallKind;
  status: ChatCallStatus;
  startedBy: string;
  startedAt: ChatDate;
  endedAt?: ChatDate;
  /** Users that were rung; only they may join (backend enforces this). */
  inviteeIds?: string[];
  participants?: ChatCallParticipant[];
}

/** Live media state reported by a ChatCallConnection. */
export interface ChatCallParticipantMedia {
  userId: string;
  name?: string;
  avatar?: string;
  microphoneOn?: boolean;
  cameraOn?: boolean;
  screenSharing?: boolean;
  speaking?: boolean;
  connected?: boolean;
}

export interface ChatCallMediaState {
  connected: boolean;
  connecting?: boolean;
  error?: string;
  microphoneOn: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  participants: ChatCallParticipantMedia[];
}

/** Context handed to a ChatCallMediaFactory when a call is joined. */
export interface ChatCallMediaContext {
  call: ChatCall;
  kind: ChatCallKind;
  userId: string;
}

/**
 * Transport for one call. Implemented per provider (e.g. a LiveKit adapter
 * wrapping `livekit-client`); Chat only calls these methods and renders the
 * state reported through `onStateChange`.
 */
export interface ChatCallConnection {
  connect(): Promise<void> | void;
  disconnect(): Promise<void> | void;
  setMicrophoneEnabled(enabled: boolean): Promise<void> | void;
  setCameraEnabled(enabled: boolean): Promise<void> | void;
  setScreenShareEnabled(enabled: boolean): Promise<void> | void;
  /** Subscribe to media state; return an unsubscribe function. */
  onStateChange(listener: (state: ChatCallMediaState) => void): () => void;
  /** Bind a remote/local track to a video element. */
  attachVideo(userId: string, source: ChatCallTrackSource, video: HTMLVideoElement): void;
  detachVideo(video: HTMLVideoElement): void;
}

/** Creates the connection for a call. Provided by the app (LiveKit, etc.). */
export type ChatCallMediaFactory = (context: ChatCallMediaContext) => ChatCallConnection;

/** Empty media state used while connecting. */
export function emptyChatCallMediaState(userId: string): ChatCallMediaState {
  return {
    connected: false,
    connecting: true,
    microphoneOn: false,
    cameraOn: false,
    screenSharing: false,
    participants: [{ userId, connected: false }],
  };
}

/** Call currently ringing or active for a conversation (null when none). */
export function chatActiveCall(calls: ChatCall[], conversationId: string): ChatCall | null {
  return (
    calls.find(
      (call) => call.conversationId === conversationId && call.status !== "ended",
    ) ?? null
  );
}

/** Call duration in ms; for ended calls uses endedAt, otherwise the clock. */
export function chatCallDuration(call: ChatCall, now?: number): number {
  const start = chatTime(call.startedAt);
  const end = call.endedAt != null ? chatTime(call.endedAt) : now ?? Date.now();
  return Math.max(0, end - start);
}

/** Whether the user may join a call (invited, if the backend lists invitees). */
export function chatCallInvited(call: ChatCall, userId: string): boolean {
  if (call.inviteeIds && call.inviteeIds.length > 0) return call.inviteeIds.includes(userId);
  return (call.participants ?? []).some((participant) => participant.userId === userId);
}

/**
 * In-memory connection used for demos and tests: echoes local toggles into the
 * media state and keeps a fixed list of fake remote participants.
 */
export function createSimulatedCallConnection(
  options: {
    participants?: ChatCallParticipantMedia[];
    connectingMs?: number;
    microphoneOn?: boolean;
    cameraOn?: boolean;
  } = {},
): ChatCallConnection {
  let state: ChatCallMediaState = {
    connected: false,
    connecting: true,
    microphoneOn: options.microphoneOn ?? true,
    cameraOn: options.cameraOn ?? true,
    screenSharing: false,
    participants: [...(options.participants ?? [])],
  };
  const listeners = new Set<(state: ChatCallMediaState) => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const push = (): void => {
    state = { ...state, participants: [...state.participants] };
    for (const listener of listeners) listener(state);
  };
  return {
    connect() {
      state = { ...state, connecting: true };
      push();
      timer = setTimeout(
        () => {
          state = { ...state, connected: true, connecting: false };
          push();
        },
        options.connectingMs ?? 0,
      );
    },
    disconnect() {
      if (timer) clearTimeout(timer);
      state = { ...state, connected: false, connecting: false };
      push();
    },
    setMicrophoneEnabled(enabled) {
      state = { ...state, microphoneOn: enabled };
      push();
    },
    setCameraEnabled(enabled) {
      state = { ...state, cameraOn: enabled };
      push();
    },
    setScreenShareEnabled(enabled) {
      state = { ...state, screenSharing: enabled };
      push();
    },
    onStateChange(listener) {
      listeners.add(listener);
      listener(state);
      return () => listeners.delete(listener);
    },
    attachVideo() {},
    detachVideo() {},
  };
}

export interface ChatReaction {
  emoji: string;
  userIds: string[];
}

export type ChatSystemEventType =
  | "group-created"
  | "group-updated"
  | "members-added"
  | "member-removed"
  | "member-role-changed"
  | "member-left"
  | "message-pinned"
  | "message-unpinned"
  | "call-started"
  | "call-ended"
  | "call-missed";

export interface ChatSystemEvent {
  type: ChatSystemEventType;
  actorId?: string;
  targetIds?: string[];
  /** Free value: role, title… */
  value?: string;
}

export type ChatMessageDelivery = "sending" | "sent" | "failed";

export interface ChatMessage {
  id: string;
  conversationId: string;
  authorId: string;
  /** Markdown content. Empty for system messages without text. */
  content: string;
  sentAt: ChatDate;
  kind?: "message" | "system";
  system?: ChatSystemEvent;
  /** Root message id when this message is a reply inside a thread. */
  threadId?: string;
  /** Quoted message id (inline quote inside a message or thread reply). */
  replyToId?: string;
  editedAt?: ChatDate;
  deletedAt?: ChatDate;
  attachments?: FileItem[];
  images?: MessageImageInput[];
  linkPreview?: MessageLinkPreview;
  reactions?: ChatReaction[];
  receipts?: ChatReceipt[];
  pinned?: boolean;
  /** Transport state while the message is in flight or failed. */
  status?: ChatMessageDelivery;
  /** Client-generated id used for optimistic send / server deduplication. */
  clientId?: string;
  mentions?: string[];
}

export type ChatConversationFilter = "all" | "unread" | "direct" | "group";

export type ChatClientEvent =
  | {
      type: "message:send";
      conversationId: string;
      message: ChatMessage;
      threadId?: string;
    }
  | {
      type: "message:edit";
      conversationId: string;
      messageId: string;
      content: string;
      editedAt: ChatDate;
    }
  | { type: "message:delete"; conversationId: string; messageId: string; deletedAt: ChatDate }
  | { type: "message:retry"; conversationId: string; messageId: string }
  | {
      type: "message:react";
      conversationId: string;
      messageId: string;
      emoji: string;
      active: boolean;
      userId: string;
    }
  | {
      type: "message:pin";
      conversationId: string;
      messageId: string;
      pinned: boolean;
    }
  | {
      type: "message:read";
      conversationId: string;
      userId: string;
      messageIds: string[];
      threadId?: string;
      readAt: ChatDate;
    }
  | {
      type: "message:typing";
      conversationId: string;
      userId: string;
      typing: boolean;
      threadId?: string;
    }
  | {
      type: "conversation:create";
      conversation: ChatConversation;
      userId: string;
      /** Set when creating a direct chat, so the backend can reuse an existing one. */
      directUserId?: string;
    }
  | {
      type: "conversation:update";
      conversationId: string;
      patch: Partial<ChatConversation>;
      userId: string;
    }
  | { type: "conversation:pin"; conversationId: string; pinned: boolean; userId: string }
  | { type: "conversation:mute"; conversationId: string; muted: boolean; userId: string }
  | {
      type: "conversation:archive";
      conversationId: string;
      archived: boolean;
      userId: string;
    }
  | {
      type: "conversation:mark-unread";
      conversationId: string;
      userId: string;
      lastReadAt?: ChatDate;
    }
  | { type: "conversation:leave"; conversationId: string; userId: string }
  | { type: "conversation:delete"; conversationId: string; userId: string }
  | {
      type: "member:add";
      conversationId: string;
      userIds: string[];
      actorId: string;
      role?: ChatMemberRole;
    }
  | {
      type: "member:remove";
      conversationId: string;
      userId: string;
      actorId: string;
    }
  | {
      type: "member:role";
      conversationId: string;
      userId: string;
      role: ChatMemberRole;
      actorId: string;
    }
  | {
      type: "presence:change";
      userId: string;
      presence: ChatPresence;
      statusMessage?: string;
      lastSeen?: ChatDate;
    }
  | {
      type: "history:load";
      conversationId: string;
      threadId?: string;
      before?: ChatDate;
    }
  | {
      type: "call:start";
      conversationId: string;
      kind: ChatCallKind;
      userId: string;
      /** Group calls: who should be invited. Omitted for direct chats. */
      inviteeIds?: string[];
    }
  | { type: "call:accept"; conversationId: string; callId: string; userId: string }
  | { type: "call:decline"; conversationId: string; callId: string; userId: string }
  | { type: "call:leave"; conversationId: string; callId: string; userId: string }
  | {
      type: "call:invite";
      conversationId: string;
      callId: string;
      userIds: string[];
      actorId: string;
    };

/** Result returned by an upload handler for a composer attachment. */
export interface ChatUploadedFile {
  /** Override file name (defaults to the local File name). */
  name?: string;
  size?: number;
  mime?: string;
  /** Download URL stored in the message attachment / image. */
  href?: string;
  /** Alias kept for convenience when an upload API returns `url`. */
  url?: string;
  /** Optional thumbnail/preview URL. */
  preview?: string;
}

export interface ChatUploadContext {
  conversationId: string;
  threadId?: string;
  userId: string;
}

export type ChatUploadResult = ChatUploadedFile | string;

/**
 * Uploads a picked file and returns its URL(s). Without this handler Chat keeps
 * local blob URLs so the demo/workspace still shows downloadable attachments
 * and image previews; a real backend should provide this hook.
 */
export type ChatUploadHandler = (
  file: File,
  context: ChatUploadContext,
) => ChatUploadResult | Promise<ChatUploadResult>;

export interface ChatPermissions {
  canManageGroup: boolean;
  canAddMembers: boolean;
  canRemoveMembers: boolean;
  canChangeRoles: boolean;
  canDeleteGroup: boolean;
  canLeave: boolean;
  canPost: boolean;
  canPin: boolean;
}

export interface ChatReceiptSummary {
  /** Delivery status ready for `MessageItem.status`. */
  status: MessageStatus;
  /** Recipients that have read the message, with their receipt. */
  readers: ChatReceipt[];
  /** Recipients that have received the message (including readers). */
  delivered: string[];
  /** Recipient ids still pending. */
  pending: string[];
  total: number;
  readCount: number;
}

export interface ChatThreadSummary {
  rootId: string;
  count: number;
  lastReply?: ChatMessage;
  lastAt?: number;
  participants: string[];
  unread: number;
}

export interface ChatThreadParticipants {
  userId: string;
  count: number;
}

/** Normalize a chat date into milliseconds (0 when invalid/absent). */
export function chatTime(value?: ChatDate): number {
  if (value == null) return 0;
  const ms =
    value instanceof Date
      ? value.getTime()
      : typeof value === "number"
        ? value
        : new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/** Convert a chat date to a Date (falls back to epoch for invalid values). */
export function chatDate(value?: ChatDate): Date {
  const ms = chatTime(value);
  return new Date(ms || 0);
}

/** Return the user entry or a safe fallback built from the id. */
export function chatUser(users: ChatUser[], userId: string): ChatUser {
  return (
    users.find((user) => user.id === userId) ?? {
      id: userId,
      name: userId || "?",
      presence: "offline",
    }
  );
}

export function chatUserName(users: ChatUser[], userId: string): string {
  return chatUser(users, userId).name;
}

export function chatMember(
  conversation: ChatConversation | undefined,
  userId: string,
): ChatMember | undefined {
  return conversation?.members.find((member) => member.userId === userId);
}

export function chatMemberRole(
  conversation: ChatConversation | undefined,
  userId: string,
): ChatMemberRole | undefined {
  return chatMember(conversation, userId)?.role;
}

/** Members joined with their user record, in conversation order. */
export function chatMembers(
  conversation: ChatConversation,
  users: ChatUser[],
): Array<ChatMember & { user: ChatUser }> {
  return conversation.members.map((member) => ({
    ...member,
    user: chatUser(users, member.userId),
  }));
}

export function chatDirectCounterpart(
  conversation: ChatConversation,
  currentUserId: string,
): string | undefined {
  if (conversation.kind !== "direct") return undefined;
  return conversation.members.find((member) => member.userId !== currentUserId)?.userId;
}

/** Title of a conversation: group title or the direct counterpart's name. */
export function chatConversationTitle(
  conversation: ChatConversation,
  users: ChatUser[],
  currentUserId: string,
): string {
  if (conversation.kind === "direct") {
    const other = chatDirectCounterpart(conversation, currentUserId);
    return other ? chatUserName(users, other) : conversation.title ?? t("ig.chat.directChat")();
  }
  return conversation.title?.trim() || t("ig.chat.groupChat")();
}

/** Avatar props for a conversation (group image or direct user's avatar). */
export function chatConversationAvatar(
  conversation: ChatConversation,
  users: ChatUser[],
  currentUserId: string,
): {
  src?: string;
  alt: string;
  text?: string;
  presence?: AvatarPresence;
  size: "sm";
} {
  if (conversation.kind === "direct") {
    const other = chatDirectCounterpart(conversation, currentUserId);
    const user = other ? chatUser(users, other) : undefined;
    return {
      src: user?.avatar,
      alt: user?.name ?? conversation.title ?? "",
      presence: user?.presence ?? "offline",
      size: "sm",
    };
  }
  const title = conversation.title?.trim() || chatConversationTitle(conversation, users, currentUserId);
  return {
    src: conversation.avatar,
    alt: title,
    text: title
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "?",
    size: "sm",
  };
}

export function chatPermissions(
  conversation: ChatConversation | undefined,
  userId: string,
): ChatPermissions {
  const role = chatMemberRole(conversation, userId);
  const none: ChatPermissions = {
    canManageGroup: false,
    canAddMembers: false,
    canRemoveMembers: false,
    canChangeRoles: false,
    canDeleteGroup: false,
    canLeave: false,
    canPost: false,
    canPin: false,
  };
  if (!conversation || !role) return none;
  const ownerCount = conversation.members.filter((member) => member.role === "owner").length;
  if (role === "owner") {
    return {
      canManageGroup: true,
      canAddMembers: true,
      canRemoveMembers: true,
      canChangeRoles: true,
      canDeleteGroup: true,
      canLeave: ownerCount > 1,
      canPost: true,
      canPin: true,
    };
  }
  if (role === "admin") {
    return {
      canManageGroup: true,
      canAddMembers: true,
      canRemoveMembers: true,
      canChangeRoles: false,
      canDeleteGroup: false,
      canLeave: true,
      canPost: true,
      canPin: true,
    };
  }
  return {
    canManageGroup: false,
    canAddMembers: false,
    canRemoveMembers: false,
    canChangeRoles: false,
    canDeleteGroup: false,
    canLeave: true,
    canPost: true,
    canPin: true,
  };
}

/** Sidebar presence label for a user, including last connection time. */
export function chatPresenceText(user: ChatUser | undefined, now: Date = new Date()): string {
  if (!user) return t("ig.chat.offline")();
  const presence = user.presence ?? "offline";
  if (presence === "online") return t("ig.chat.online")();
  if (presence === "away") return t("ig.chat.away")();
  if (presence === "busy") return t("ig.chat.busy")();
  if (presence === "dnd") return t("ig.chat.dnd")();
  if (user.lastSeen == null) return t("ig.chat.offline")();
  const date = chatDate(user.lastSeen);
  const ref = new Date(now.getTime());
  if (sameDay(date, ref)) {
    const time = formatWith(date, { hour: "2-digit", minute: "2-digit" });
    return t("ig.chat.lastSeenToday", { time })();
  }
  const yesterday = new Date(ref);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, yesterday)) {
    const time = formatWith(date, { hour: "2-digit", minute: "2-digit" });
    return t("ig.chat.lastSeenYesterday", { time })();
  }
  return t("ig.chat.lastSeenOn", {
    date: formatWith(date, { dateStyle: "medium", timeStyle: "short" }),
  })();
}

/** Exact, tooltip-friendly formatting of the last connection. */
export function chatLastSeenExact(user: ChatUser | undefined, now: Date = new Date()): string {
  if (!user?.lastSeen) return chatPresenceText(user, now);
  const date = chatDate(user.lastSeen);
  return `${formatWith(date, { dateStyle: "full", timeStyle: "short" })} · ${relativeTime(date, now)}`;
}

/** Sort messages chronologically without mutating the source array. */
export function sortChatMessages(messages: ChatMessage[]): ChatMessage[] {
  return [...messages].sort((a, b) => {
    const diff = chatTime(a.sentAt) - chatTime(b.sentAt);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
}

/** Top-level messages of a conversation (excludes thread replies). */
export function chatTopLevelMessages(
  messages: ChatMessage[],
  conversationId: string,
): ChatMessage[] {
  return sortChatMessages(
    messages.filter(
      (message) => message.conversationId === conversationId && !message.threadId,
    ),
  );
}

/** All messages of a conversation, including thread replies. */
export function chatConversationMessages(
  messages: ChatMessage[],
  conversationId: string,
): ChatMessage[] {
  return sortChatMessages(
    messages.filter((message) => message.conversationId === conversationId),
  );
}

/** Replies of a thread, chronologically sorted. */
export function chatThreadReplies(messages: ChatMessage[], rootId: string): ChatMessage[] {
  return sortChatMessages(messages.filter((message) => message.threadId === rootId));
}

export function chatThreadRoot(
  messages: ChatMessage[],
  rootId: string,
): ChatMessage | undefined {
  return messages.find((message) => message.id === rootId);
}

/** Whether a message has been read by a user, using receipts then a fallback timestamp. */
export function isChatMessageReadBy(
  message: ChatMessage,
  userId: string,
  fallbackAt?: ChatDate,
): boolean {
  if (message.authorId === userId) return true;
  const receipt = message.receipts?.find((entry) => entry.userId === userId);
  if (receipt?.readAt != null) return true;
  if (fallbackAt != null) {
    const fallback = chatTime(fallbackAt);
    if (fallback > 0 && chatTime(message.sentAt) <= fallback) return true;
  }
  return false;
}

/**
 * Compute the delivery status and read confirmation details of a message.
 * Recipients are the conversation members other than the author.
 */
export function chatReceiptSummary(
  message: ChatMessage,
  conversation: ChatConversation | undefined,
  currentUserId?: string,
): ChatReceiptSummary {
  const recipients = (conversation?.members ?? [])
    .map((member) => member.userId)
    .filter((userId) => userId !== message.authorId);
  const byUser = new Map(
    (message.receipts ?? []).map((receipt) => [receipt.userId, receipt]),
  );
  const readers = recipients
    .map((userId) => byUser.get(userId))
    .filter((receipt): receipt is ChatReceipt => receipt?.readAt != null)
    .sort((a, b) => chatTime(b.readAt) - chatTime(a.readAt));
  const delivered = recipients.filter((userId) => {
    const receipt = byUser.get(userId);
    return receipt?.deliveredAt != null || receipt?.readAt != null;
  });
  const pending = recipients.filter((userId) => {
    const receipt = byUser.get(userId);
    return receipt?.readAt == null;
  });
  let status: MessageStatus;
  if (message.status === "sending" || message.status === "failed") {
    status = message.status;
  } else if (recipients.length === 0) {
    status = message.status ?? "sent";
  } else if (readers.length === recipients.length) {
    status = "read";
  } else if (readers.length > 0) {
    status = "partial";
  } else if (delivered.length === recipients.length) {
    status = "delivered";
  } else {
    status = "sent";
  }
  return {
    status,
    readers,
    delivered,
    pending,
    total: recipients.length,
    readCount: readers.length,
  };
}

/** Whether a message mentions a user by `@Name` (case/accent insensitive). */
export function chatMessageMentions(message: ChatMessage, user: ChatUser | undefined): boolean {
  if (!user) return false;
  if (message.mentions?.includes(user.id)) return true;
  return chatMentionsText(message.content, user.name);
}

export function chatMentionsText(text: string, name: string): boolean {
  if (!name.trim()) return false;
  return fold(text).includes(`@${fold(name)}`);
}

/** Unread messages for the current user. Explicit server count wins when present. */
export function chatUnreadCount(
  conversation: ChatConversation,
  messages: ChatMessage[],
  currentUserId: string,
): number {
  if (conversation.unreadCount != null) return Math.max(0, conversation.unreadCount);
  const list = messages.filter(
    (message) =>
      message.conversationId === conversation.id &&
      message.authorId !== currentUserId &&
      message.kind !== "system" &&
      !message.deletedAt,
  );
  let count = 0;
  for (const message of list) {
    // lastReadAt is a conversation-level fallback for top-level messages.
    // Thread replies are read independently when their thread is opened.
    const fallback = message.threadId ? undefined : conversation.lastReadAt;
    if (!isChatMessageReadBy(message, currentUserId, fallback)) count++;
  }
  return count;
}

/** Latest message of a conversation (thread replies included). */
export function chatLastMessage(
  messages: ChatMessage[],
  conversationId: string,
): ChatMessage | undefined {
  const list = chatConversationMessages(messages, conversationId);
  return list.length > 0 ? list[list.length - 1] : undefined;
}

export function chatLastActivity(
  conversation: ChatConversation,
  messages: ChatMessage[],
): number {
  const last = chatLastMessage(messages, conversation.id);
  return Math.max(chatTime(last?.sentAt), chatTime(conversation.createdAt));
}

/** Sort conversations: pinned first, then latest activity descending. */
export function sortChatConversations(
  conversations: ChatConversation[],
  messages: ChatMessage[],
): ChatConversation[] {
  return [...conversations].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    const diff = chatLastActivity(b, messages) - chatLastActivity(a, messages);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
}

/** Filter conversations by text (title, member names, last message) and tab. */
export function filterChatConversations(
  conversations: ChatConversation[],
  messages: ChatMessage[],
  users: ChatUser[],
  currentUserId: string,
  options: {
    query?: string;
    filter?: ChatConversationFilter;
    archived?: "exclude" | "include" | "only";
  } = {},
): ChatConversation[] {
  const query = fold(options.query?.trim() ?? "");
  const filter = options.filter ?? "all";
  const archivedMode = options.archived ?? "exclude";
  return conversations.filter((conversation) => {
    if (archivedMode === "exclude" && conversation.archived) return false;
    if (archivedMode === "only" && !conversation.archived) return false;
    if (filter === "direct" && conversation.kind !== "direct") return false;
    if (filter === "group" && conversation.kind !== "group") return false;
    if (filter === "unread" && chatUnreadCount(conversation, messages, currentUserId) === 0) {
      return false;
    }
    if (!query) return true;
    const title = chatConversationTitle(conversation, users, currentUserId);
    const memberNames = conversation.members
      .map((member) => chatUserName(users, member.userId))
      .join(" ");
    const last = chatLastMessage(messages, conversation.id);
    const preview = last ? chatMessagePreview(last) : "";
    return fold(`${title} ${memberNames} ${preview}`).includes(query);
  });
}

export interface ChatThreadSummaryOptions {
  conversation?: ChatConversation;
  currentUserId?: string;
}

export function chatThreadSummary(
  messages: ChatMessage[],
  rootId: string,
  options: ChatThreadSummaryOptions = {},
): ChatThreadSummary {
  const replies = chatThreadReplies(messages, rootId);
  const participants: string[] = [];
  for (const reply of replies) {
    if (!participants.includes(reply.authorId)) participants.push(reply.authorId);
  }
  const lastReply = replies[replies.length - 1];
  const unread =
    options.currentUserId != null
      ? replies.filter(
          (reply) =>
            reply.authorId !== options.currentUserId &&
            !reply.deletedAt &&
            !isChatMessageReadBy(reply, options.currentUserId!),
        ).length
      : 0;
  return {
    rootId,
    count: replies.length,
    lastReply,
    lastAt: lastReply ? chatTime(lastReply.sentAt) : undefined,
    participants,
    unread,
  };
}

/** Plain-text preview of a message, stripping basic Markdown markers. */
export function chatMessagePreview(message: ChatMessage | undefined, max = 96): string {
  if (!message) return "";
  if (message.deletedAt) return t("ig.chat.deletedMessage")();
  let text = message.content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_~>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (message.attachments?.length) {
    const extra = t("ig.chat.attachmentCount", { count: message.attachments.length })();
    text = text ? `${text} · ${extra}` : extra;
  } else if (message.images?.length) {
    const extra = t("ig.chat.imageCount", { count: message.images.length })();
    text = text ? `${text} · ${extra}` : extra;
  }
  if (!text) text = t("ig.chat.emptyMessage")();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Search messages in a conversation (thread replies included by default). */
export function chatSearchMessages(
  messages: ChatMessage[],
  conversationId: string,
  query: string,
  options: { includeThreads?: boolean; author?: string } = {},
): ChatMessage[] {
  const needle = fold(query.trim());
  if (!needle) return [];
  const includeThreads = options.includeThreads !== false;
  return chatConversationMessages(messages, conversationId).filter((message) => {
    if (message.deletedAt || message.kind === "system") return false;
    if (!includeThreads && message.threadId) return false;
    if (options.author && message.authorId !== options.author) return false;
    return (
      fold(message.content).includes(needle) ||
      (message.attachments ?? []).some((file) => fold(file.name).includes(needle))
    );
  });
}

/** Presence text for a conversation header: online count or direct presence text. */
export function chatConversationPresence(
  conversation: ChatConversation,
  users: ChatUser[],
  currentUserId: string,
  now: Date = new Date(),
): string {
  if (conversation.kind === "direct") {
    const other = chatDirectCounterpart(conversation, currentUserId);
    return chatPresenceText(other ? chatUser(users, other) : undefined, now);
  }
  const online = conversation.members.filter((member) => {
    const user = chatUser(users, member.userId);
    return member.userId !== currentUserId && user.presence === "online";
  }).length;
  return t("ig.chat.membersPresence", {
    total: conversation.members.length,
    online,
  })();
}

/** Localized text for a structured system message. */
export function chatSystemText(message: ChatMessage, users: ChatUser[]): string {
  const event = message.system;
  if (!event) return message.content;
  const actor = event.actorId ? chatUserName(users, event.actorId) : t("ig.chat.someone")();
  const names = (event.targetIds ?? []).map((id) => chatUserName(users, id));
  const targets = names.length > 0 ? names.join(", ") : t("ig.chat.someone")();
  switch (event.type) {
    case "group-created":
      return t("ig.chat.systemGroupCreated", { actor, title: event.value ?? "" })();
    case "group-updated":
      return t("ig.chat.systemGroupUpdated", { actor })();
    case "members-added":
      return t("ig.chat.systemMembersAdded", { actor, names: targets })();
    case "member-removed":
      return t("ig.chat.systemMemberRemoved", { actor, name: targets })();
    case "member-role-changed":
      return t("ig.chat.systemMemberRole", {
        actor,
        name: targets,
        role: event.value ?? "",
      })();
    case "member-left":
      return t("ig.chat.systemMemberLeft", { name: actor })();
    case "message-pinned":
      return t("ig.chat.systemMessagePinned", { actor })();
    case "message-unpinned":
      return t("ig.chat.systemMessageUnpinned", { actor })();
    case "call-started":
      return t("ig.chat.systemCallStarted", { actor })();
    case "call-ended":
      return t("ig.chat.systemCallEnded", { actor })();
    case "call-missed":
      return t("ig.chat.systemCallMissed", { name: actor })();
    default:
      return message.content;
  }
}

/* --------------------------------------------------------------------------
   Immutable helpers — safe to reuse with controlled signals or a backend
   -------------------------------------------------------------------------- */

export function upsertChatReceipt(
  messages: ChatMessage[],
  messageId: string,
  receipt: ChatReceipt,
): ChatMessage[] {
  return messages.map((message) => {
    if (message.id !== messageId) return message;
    const existing = message.receipts ?? [];
    const index = existing.findIndex((entry) => entry.userId === receipt.userId);
    const next =
      index >= 0
        ? existing.map((entry, i) =>
            i === index ? { ...entry, ...receipt } : entry,
          )
        : [...existing, receipt];
    return { ...message, receipts: next };
  });
}

/**
 * Mark messages read for a user. With no `messageIds`, marks the top-level
 * messages of the conversation, or the replies of `threadId` when provided.
 */
export function markChatRead(
  messages: ChatMessage[],
  options: {
    conversationId: string;
    userId: string;
    threadId?: string;
    messageIds?: string[];
    readAt?: ChatDate;
  },
): ChatMessage[] {
  const readAt = options.readAt ?? new Date();
  const selected = new Set(options.messageIds ?? []);
  return messages.map((message) => {
    if (message.conversationId !== options.conversationId) return message;
    if (message.authorId === options.userId) return message;
    const selectedId =
      selected.size > 0 ? selected.has(message.id) : undefined;
    if (selectedId === false) return message;
    if (selectedId === undefined) {
      if (options.threadId != null) {
        if (message.threadId !== options.threadId) return message;
      } else if (message.threadId) {
        return message;
      }
    }
    const existing = message.receipts ?? [];
    const current = existing.find((entry) => entry.userId === options.userId);
    if (current?.readAt != null) {
      // Keep the earliest known read time; only ensure delivered is populated.
      if (current.deliveredAt != null) return message;
      return {
        ...message,
        receipts: existing.map((entry) =>
          entry.userId === options.userId
            ? { ...entry, deliveredAt: entry.deliveredAt ?? entry.readAt }
            : entry,
        ),
      };
    }
    return {
      ...message,
      receipts: [
        ...existing.filter((entry) => entry.userId !== options.userId),
        {
          ...(current ?? {}),
          userId: options.userId,
          deliveredAt: current?.deliveredAt ?? readAt,
          readAt,
        },
      ],
    };
  });
}

/** Mark the whole message list of a conversation read in one call (useful in a backend handler). */
export function markChatConversationRead(
  messages: ChatMessage[],
  conversationId: string,
  userId: string,
  readAt: ChatDate = new Date(),
): ChatMessage[] {
  return messages.map((message) => {
    if (message.conversationId !== conversationId) return message;
    if (message.authorId === userId) return message;
    const existing = message.receipts ?? [];
    const current = existing.find((entry) => entry.userId === userId);
    if (current?.readAt != null) return message;
    return {
      ...message,
      receipts: [
        ...existing.filter((entry) => entry.userId !== userId),
        {
          ...(current ?? {}),
          userId,
          deliveredAt: current?.deliveredAt ?? readAt,
          readAt,
        },
      ],
    };
  });
}

/** Toggle a reaction for a user and return a new messages array. */
export function toggleChatReaction(
  messages: ChatMessage[],
  messageId: string,
  emoji: string,
  userId: string,
): ChatMessage[] {
  return messages.map((message) => {
    if (message.id !== messageId) return message;
    const current = message.reactions ?? [];
    const target = current.find((reaction) => reaction.emoji === emoji);
    let next: ChatReaction[];
    if (!target) {
      next = [...current, { emoji, userIds: [userId] }];
    } else if (target.userIds.includes(userId)) {
      const others = target.userIds.filter((id) => id !== userId);
      next = others.length > 0
        ? current.map((reaction) =>
            reaction.emoji === emoji ? { ...reaction, userIds: others } : reaction,
          )
        : current.filter((reaction) => reaction.emoji !== emoji);
    } else {
      next = current.map((reaction) =>
        reaction.emoji === emoji
          ? { ...reaction, userIds: [...reaction.userIds, userId] }
          : reaction,
      );
    }
    return { ...message, reactions: next };
  });
}

export function setChatReaction(
  messages: ChatMessage[],
  messageId: string,
  emoji: string,
  userId: string,
  active: boolean,
): ChatMessage[] {
  const message = messages.find((entry) => entry.id === messageId);
  if (!message) return messages;
  const has = message.reactions?.some(
    (reaction) => reaction.emoji === emoji && reaction.userIds.includes(userId),
  );
  if (Boolean(has) === active) return messages;
  return toggleChatReaction(messages, messageId, emoji, userId);
}

export function appendChatMessage(
  messages: ChatMessage[],
  message: ChatMessage,
): ChatMessage[] {
  const index = messages.findIndex(
    (entry) =>
      entry.id === message.id ||
      (message.clientId != null && entry.clientId === message.clientId),
  );
  if (index >= 0) {
    return messages.map((entry, i) => (i === index ? { ...entry, ...message } : entry));
  }
  return [...messages, message];
}

export function updateChatMessage(
  messages: ChatMessage[],
  messageId: string,
  patch: Partial<ChatMessage> | ((message: ChatMessage) => ChatMessage),
): ChatMessage[] {
  return messages.map((message) => {
    if (message.id !== messageId) return message;
    return typeof patch === "function" ? patch(message) : { ...message, ...patch };
  });
}

export function deleteChatMessage(
  messages: ChatMessage[],
  messageId: string,
  deletedAt: ChatDate = new Date(),
): ChatMessage[] {
  return updateChatMessage(messages, messageId, {
    deletedAt,
    content: "",
    attachments: undefined,
    images: undefined,
    linkPreview: undefined,
    reactions: undefined,
  });
}

export function toggleChatPin(
  messages: ChatMessage[],
  messageId: string,
  pinned?: boolean,
): ChatMessage[] {
  return messages.map((message) =>
    message.id === messageId
      ? { ...message, pinned: pinned ?? !message.pinned }
      : message,
  );
}

export function updateChatConversation(
  conversations: ChatConversation[],
  conversationId: string,
  patch:
    | Partial<ChatConversation>
    | ((conversation: ChatConversation) => ChatConversation),
): ChatConversation[] {
  return conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation;
    return typeof patch === "function" ? patch(conversation) : { ...conversation, ...patch };
  });
}

export function addChatMembers(
  conversation: ChatConversation,
  userIds: string[],
  role: ChatMemberRole = "member",
  joinedAt: ChatDate = new Date(),
): ChatConversation {
  const existing = new Set(conversation.members.map((member) => member.userId));
  const added = userIds
    .filter((userId) => !existing.has(userId))
    .map((userId) => ({ userId, role, joinedAt }));
  if (added.length === 0) return conversation;
  return { ...conversation, members: [...conversation.members, ...added] };
}

export function removeChatMember(
  conversation: ChatConversation,
  userId: string,
): ChatConversation {
  return {
    ...conversation,
    members: conversation.members.filter((member) => member.userId !== userId),
  };
}

export function setChatMemberRole(
  conversation: ChatConversation,
  userId: string,
  role: ChatMemberRole,
): ChatConversation {
  return {
    ...conversation,
    members: conversation.members.map((member) =>
      member.userId === userId ? { ...member, role } : member,
    ),
  };
}

export function updateChatUser(
  users: ChatUser[],
  userId: string,
  patch: Partial<ChatUser>,
): ChatUser[] {
  return users.map((user) => (user.id === userId ? { ...user, ...patch } : user));
}

/** Find an existing direct conversation between two users. */
export function findDirectConversation(
  conversations: ChatConversation[],
  userId: string,
  otherUserId: string,
): ChatConversation | undefined {
  return conversations.find(
    (conversation) =>
      conversation.kind === "direct" &&
      conversation.members.length === 2 &&
      conversation.members.some((member) => member.userId === userId) &&
      conversation.members.some((member) => member.userId === otherUserId),
  );
}

/** Group display participants for thread summaries (most active first, max N). */
export function chatThreadParticipants(
  messages: ChatMessage[],
  rootId: string,
  max = 3,
): ChatThreadParticipants[] {
  const counts = new Map<string, number>();
  for (const reply of chatThreadReplies(messages, rootId)) {
    counts.set(reply.authorId, (counts.get(reply.authorId) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([userId, count]) => ({ userId, count }))
    .sort((a, b) => b.count - a.count || a.userId.localeCompare(b.userId))
    .slice(0, max);
}

/** Unique non-empty ids generator with a safe fallback (crypto/random). */
export function newChatId(prefix = "m"): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj?.randomUUID) return `${prefix}_${cryptoObj.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
