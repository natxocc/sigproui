import { describe, expect, test } from "bun:test";
import { signal, unmount } from "sigpro";
import {
  addChatMembers,
  chatActiveCall,
  chatCallDuration,
  chatCallInvited,
  chatConversationPresence,
  chatConversationTitle,
  chatLastSeenExact,
  chatMessagePreview,
  chatPermissions,
  chatPresenceText,
  chatReceiptSummary,
  chatSearchMessages,
  chatSystemText,
  chatThreadSummary,
  chatUnreadCount,
  createSimulatedCallConnection,
  deleteChatMessage,
  emptyChatCallMediaState,
  filterChatConversations,
  findDirectConversation,
  markChatConversationRead,
  markChatRead,
  removeChatMember,
  setChatMemberRole,
  setChatReaction,
  sortChatConversations,
  toggleChatPin,
  toggleChatReaction,
  updateChatConversation,
  updateChatUser,
} from "../src/apps/chat-model.ts";
import type {
  ChatCall,
  ChatCallConnection,
  ChatCallMediaState,
  ChatConversation,
  ChatMessage,
  ChatUser,
} from "../src/apps/chat-model.ts";
import { Chat } from "../src/apps/chat.ts";

const now = new Date("2026-03-12T10:00:00");
const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
const yesterday = new Date(now.getTime() - 26 * 60 * 60 * 1000);

const users: ChatUser[] = [
  { id: "me", name: "Mara", presence: "online" },
  {
    id: "ana",
    name: "Ana López",
    presence: "offline",
    lastSeen: hourAgo,
    statusMessage: "Out for lunch",
  },
  { id: "leo", name: "Leo", presence: "online" },
];

const direct: ChatConversation = {
  id: "c-direct",
  kind: "direct",
  members: [
    { userId: "me", role: "owner" },
    { userId: "ana", role: "member" },
  ],
  createdAt: twoHoursAgo,
};

const group: ChatConversation = {
  id: "c-group",
  kind: "group",
  title: "Launch team",
  members: [
    { userId: "me", role: "owner" },
    { userId: "ana", role: "admin" },
    { userId: "leo", role: "member" },
  ],
  createdAt: twoHoursAgo,
  pinned: true,
};

const msg = (patch: Partial<ChatMessage> = {}): ChatMessage => ({
  id: "m1",
  conversationId: "c-group",
  authorId: "me",
  content: "Hello **team**",
  sentAt: twoHoursAgo,
  ...patch,
});

describe("chat presence and formatting", () => {
  test("presence text reflects online status and last connection", () => {
    expect(chatPresenceText(users[0], now)).toBe("Online");
    expect(chatPresenceText(users[1], now)).toMatch(/^Last seen today at 09:00/);
    expect(
      chatPresenceText({ id: "x", name: "X", presence: "offline", lastSeen: yesterday }, now),
    ).toContain("yesterday");
    expect(chatPresenceText({ id: "x", name: "X", presence: "offline" }, now)).toBe("Offline");
    expect(chatLastSeenExact(users[1], now)).toContain("Thursday");
  });

  test("conversation title, presence and preview helpers", () => {
    expect(chatConversationTitle(direct, users, "me")).toBe("Ana López");
    expect(chatConversationTitle(group, users, "me")).toBe("Launch team");
    expect(chatConversationPresence(group, users, "me", now)).toBe("3 members · 1 online");
    expect(chatMessagePreview(msg({ content: "**Hello** [link](https://x.test)" }))).toBe("Hello link");
    expect(chatMessagePreview(msg({ deletedAt: now }))).toBe("Deleted message");
    expect(
      chatMessagePreview(msg({ content: "", attachments: [{ name: "a.pdf", size: 10 }] })),
    ).toBe("1 attachment(s)");
  });
});

describe("chat receipts", () => {
  test("direct conversation computes sent, delivered, read and read time", () => {
    const pending = chatReceiptSummary(
      msg({ conversationId: "c-direct" }),
      direct,
      "me",
    );
    expect(pending.status).toBe("sent");
    expect(pending.total).toBe(1);
    expect(pending.pending).toEqual(["ana"]);

    const delivered = chatReceiptSummary(
      msg({
        conversationId: "c-direct",
        receipts: [{ userId: "ana", deliveredAt: hourAgo }],
      }),
      direct,
      "me",
    );
    expect(delivered.status).toBe("delivered");

    const read = chatReceiptSummary(
      msg({
        conversationId: "c-direct",
        receipts: [{ userId: "ana", readAt: hourAgo }],
      }),
      direct,
      "me",
    );
    expect(read.status).toBe("read");
    expect(read.readCount).toBe(1);
    expect(read.readers[0]?.userId).toBe("ana");
    expect(read.pending).toEqual([]);
  });

  test("group conversation exposes partial, read and pending members", () => {
    const partial = chatReceiptSummary(
      msg({ receipts: [{ userId: "ana", readAt: hourAgo }] }),
      group,
      "me",
    );
    expect(partial.status).toBe("partial");
    expect(partial.total).toBe(2);
    expect(partial.readCount).toBe(1);
    expect(partial.pending).toEqual(["leo"]);

    const allRead = chatReceiptSummary(
      msg({
        receipts: [
          { userId: "ana", readAt: hourAgo },
          { userId: "leo", readAt: twoHoursAgo },
        ],
      }),
      group,
      "me",
    );
    expect(allRead.status).toBe("read");
    expect(allRead.readCount).toBe(2);
    expect(allRead.readers.map((entry) => entry.userId)).toEqual(["ana", "leo"]);
  });

  test("explicit sending and failed states win over receipts", () => {
    expect(
      chatReceiptSummary(
        msg({
          status: "sending",
          receipts: [{ userId: "ana", readAt: hourAgo }],
        }),
        group,
      ).status,
    ).toBe("sending");
    expect(chatReceiptSummary(msg({ status: "failed" }), group).status).toBe("failed");
  });

  test("markChatRead records receipts and is idempotent", () => {
    const base = [msg({ id: "m1" }), msg({ id: "m2", authorId: "ana" })];
    const first = markChatRead(base, {
      conversationId: "c-group",
      userId: "me",
      messageIds: ["m2"],
      readAt: now,
    });
    expect(first[1]?.receipts).toEqual([
      { userId: "me", deliveredAt: now, readAt: now },
    ]);
    const second = markChatRead(first, {
      conversationId: "c-group",
      userId: "me",
      messageIds: ["m2"],
      readAt: hourAgo,
    });
    expect(second[1]?.receipts?.[0]?.readAt).toEqual(now);
  });

  test("markChatConversationRead marks every incoming message", () => {
    const base = [
      msg({ id: "m1" }),
      msg({ id: "m2", authorId: "ana" }),
      msg({ id: "m3", authorId: "leo", threadId: "m1" }),
    ];
    const next = markChatConversationRead(base, "c-group", "me", now);
    expect(next[0]?.receipts).toBeUndefined();
    expect(next[1]?.receipts?.[0]?.readAt).toEqual(now);
    expect(next[2]?.receipts?.[0]?.readAt).toEqual(now);
  });
});

describe("chat threads and unread counts", () => {
  const messages: ChatMessage[] = [
    msg({ id: "root", content: "Root message", sentAt: twoHoursAgo }),
    msg({
      id: "r1",
      authorId: "ana",
      threadId: "root",
      content: "First reply",
      sentAt: hourAgo,
      receipts: [{ userId: "me", readAt: hourAgo }],
    }),
    msg({
      id: "r2",
      authorId: "leo",
      threadId: "root",
      content: "Second reply",
      sentAt: now,
    }),
    msg({
      id: "other",
      authorId: "ana",
      content: "Top level incoming",
      sentAt: now,
    }),
  ];

  test("thread summary counts replies, participants and unread replies", () => {
    const summary = chatThreadSummary(messages, "root", {
      conversation: group,
      currentUserId: "me",
    });
    expect(summary.count).toBe(2);
    expect(summary.participants).toEqual(["ana", "leo"]);
    expect(summary.unread).toBe(1);
    expect(summary.lastReply?.id).toBe("r2");
  });

  test("unread count uses receipts and only falls back to lastReadAt for top-level messages", () => {
    expect(chatUnreadCount(group, messages, "me")).toBe(2); // r2 + other
    const readConversation = { ...group, lastReadAt: now };
    // Thread replies stay unread until their thread is opened.
    expect(chatUnreadCount(readConversation, messages, "me")).toBe(1);
    const explicit = { ...group, unreadCount: 7 };
    expect(chatUnreadCount(explicit, messages, "me")).toBe(7);
  });

  test("lastReadAt fallback marks top-level messages read but not thread replies", () => {
    const summary = chatThreadSummary(messages, "root", {
      conversation: { ...group, lastReadAt: now },
      currentUserId: "me",
    });
    expect(summary.unread).toBe(1);
  });

  test("chatSearchMessages includes thread replies by default", () => {
    expect(chatSearchMessages(messages, "c-group", "reply").map((m) => m.id)).toEqual([
      "r1",
      "r2",
    ]);
    expect(
      chatSearchMessages(messages, "c-group", "reply", { includeThreads: false }),
    ).toEqual([]);
    expect(chatSearchMessages(messages, "c-group", "TOP LEVEL").map((m) => m.id)).toEqual([
      "other",
    ]);
  });
});

describe("chat reactions and message helpers", () => {
  test("toggleChatReaction adds, counts and removes reactions", () => {
    let list = [msg({ id: "m1" })];
    list = toggleChatReaction(list, "m1", "👍", "me");
    expect(list[0]?.reactions).toEqual([{ emoji: "👍", userIds: ["me"] }]);
    list = toggleChatReaction(list, "m1", "👍", "ana");
    expect(list[0]?.reactions?.[0]?.userIds).toEqual(["me", "ana"]);
    list = toggleChatReaction(list, "m1", "👍", "me");
    expect(list[0]?.reactions?.[0]?.userIds).toEqual(["ana"]);
    list = toggleChatReaction(list, "m1", "👍", "ana");
    expect(list[0]?.reactions).toEqual([]);
  });

  test("setChatReaction is idempotent", () => {
    const list = setChatReaction([msg()], "m1", "❤️", "me", true);
    expect(setChatReaction(list, "m1", "❤️", "me", true)).toBe(list);
    expect(setChatReaction(list, "m1", "❤️", "me", false)[0]?.reactions).toEqual([]);
  });

  test("toggleChatPin and deleteChatMessage keep unrelated messages intact", () => {
    const base = [msg({ id: "m1" }), msg({ id: "m2" })];
    expect(toggleChatPin(base, "m1")[0]?.pinned).toBe(true);
    const deleted = deleteChatMessage(base, "m1", now);
    expect(deleted[0]?.deletedAt).toEqual(now);
    expect(deleted[0]?.content).toBe("");
    expect(deleted[1]?.content).toBe("Hello **team**");
  });
});

describe("chat conversations and group management", () => {
  test("sorting pins conversations first, then latest activity", () => {
    const older = { ...direct, id: "older", pinned: false };
    const newer = { ...group, id: "newer", pinned: false };
    const pinned = { ...group, id: "pinned", pinned: true };
    const messages = [
      msg({ id: "a", conversationId: "older", sentAt: twoHoursAgo }),
      msg({ id: "b", conversationId: "newer", sentAt: hourAgo }),
    ];
    expect(
      sortChatConversations([older, newer, pinned], messages).map((c) => c.id),
    ).toEqual(["pinned", "newer", "older"]);
  });

  test("filterChatConversations filters by tab and query", () => {
    const messages: ChatMessage[] = [
      msg({ id: "a", conversationId: "c-direct", authorId: "ana", content: "Budget ready", sentAt: hourAgo }),
    ];
    expect(
      filterChatConversations([direct, group], messages, users, "me", {
        filter: "direct",
      }).map((c) => c.id),
    ).toEqual(["c-direct"]);
    expect(
      filterChatConversations([direct, group], messages, users, "me", {
        filter: "unread",
      }).map((c) => c.id),
    ).toEqual(["c-direct"]);
    expect(
      filterChatConversations([direct, group], messages, users, "me", {
        query: "launch",
      }).map((c) => c.id),
    ).toEqual(["c-group"]);
    const archived = { ...group, id: "archived", archived: true };
    expect(
      filterChatConversations([direct, archived], [], users, "me").map((c) => c.id),
    ).toEqual(["c-direct"]);
    expect(
      filterChatConversations([direct, archived], [], users, "me", {
        archived: "only",
      }).map((c) => c.id),
    ).toEqual(["archived"]);
    expect(
      filterChatConversations([direct, archived], [], users, "me", {
        archived: "include",
      }).map((c) => c.id),
    ).toEqual(["c-direct", "archived"]);
  });

  test("permissions derive from member role", () => {
    expect(chatPermissions(group, "me")).toMatchObject({
      canManageGroup: true,
      canDeleteGroup: true,
      canChangeRoles: true,
    });
    expect(chatPermissions(group, "ana")).toMatchObject({
      canManageGroup: true,
      canDeleteGroup: false,
      canChangeRoles: false,
    });
    expect(chatPermissions(group, "leo")).toMatchObject({
      canManageGroup: false,
      canPost: true,
      canLeave: true,
    });
    expect(chatPermissions(group, "missing").canPost).toBe(false);
  });

  test("membership helpers add, remove and update roles immutably", () => {
    const added = addChatMembers(direct, ["leo"], "member", now);
    expect(added.members.map((m) => m.userId)).toEqual(["me", "ana", "leo"]);
    expect(addChatMembers(added, ["leo"], "member", now)).toBe(added);
    const promoted = setChatMemberRole(added, "leo", "admin");
    expect(promoted.members.find((m) => m.userId === "leo")?.role).toBe("admin");
    const removed = removeChatMember(promoted, "leo");
    expect(removed.members.map((m) => m.userId)).toEqual(["me", "ana"]);
    expect(added.members).toHaveLength(3);
  });

  test("findDirectConversation and update helpers", () => {
    expect(findDirectConversation([direct, group], "me", "ana")?.id).toBe("c-direct");
    expect(findDirectConversation([direct, group], "me", "leo")).toBeUndefined();
    const updated = updateChatConversation([direct], "c-direct", { muted: true });
    expect(updated[0]?.muted).toBe(true);
    const usersNext = updateChatUser(users, "ana", { presence: "online" });
    expect(usersNext[1]?.presence).toBe("online");
  });
});

describe("Chat component", () => {
  test("renders conversations, messages and emits message:send", () => {
    const events: unknown[] = [];
    const root = Chat({
      users,
      conversations: [direct],
      messages: [
        msg({
          id: "m1",
          conversationId: "c-direct",
          authorId: "ana",
          content: "Hello there",
          receipts: [{ userId: "me", readAt: hourAgo }],
        }),
      ],
      currentUserId: "me",
      onEvent: (event) => events.push(event),
    });
    document.body.appendChild(root);
    expect(root.classList.contains("sp-chat")).toBe(true);
    expect(root.textContent).toContain("Ana López");
    expect(root.textContent).toContain("Hello there");

    const textarea = root.querySelector<HTMLTextAreaElement>(".sp-chat-textarea");
    expect(textarea).not.toBeNull();
    if (textarea) {
      textarea.value = "Hi Ana";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    const sent = events.find(
      (event) => (event as { type?: string }).type === "message:send",
    ) as { message?: { content?: string }; conversationId?: string } | undefined;
    expect(sent?.conversationId).toBe("c-direct");
    expect(sent?.message?.content).toBe("Hi Ana");
    root.remove();
  });

  test("opens a thread panel and sends replies with threadId", () => {
    const events: Array<{ type?: string; threadId?: string; message?: { content?: string } }> = [];
    const root = Chat({
      users,
      conversations: [group],
      messages: [
        msg({
          id: "root",
          content: "Thread root",
          sentAt: twoHoursAgo,
          receipts: [{ userId: "me", readAt: twoHoursAgo }],
        }),
      ],
      currentUserId: "me",
      onEvent: (event) => events.push(event),
    });
    document.body.appendChild(root);

    const replyAction = root.querySelector<HTMLButtonElement>(
      'button[aria-label="Reply in thread"]',
    );
    expect(replyAction).not.toBeNull();
    replyAction?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(root.querySelector(".sp-chat-thread-panel")).not.toBeNull();

    const textarea = root.querySelector<HTMLTextAreaElement>(
      ".sp-chat-thread-panel .sp-chat-textarea",
    );
    expect(textarea).not.toBeNull();
    if (textarea) {
      textarea.value = "Thread reply";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    const sent = events.find((event) => event.type === "message:send");
    expect(sent?.threadId).toBe("root");
    expect(sent?.message?.content).toBe("Thread reply");
    root.remove();
  });

  test("uploads attachments through uploadFile and saves mentions", async () => {
    const events: Array<{ type?: string; message?: ChatMessage }> = [];
    const root = Chat({
      users,
      conversations: [group],
      messages: [],
      currentUserId: "me",
      uploadFile: async (file) => `/uploads/${file.name}`,
      onEvent: (event) => events.push(event as { type?: string; message?: ChatMessage }),
    });
    document.body.appendChild(root);

    const attach = root.querySelector<HTMLButtonElement>('button[aria-label="Attach files"]');
    attach?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 10));
    const input = document.querySelector<HTMLInputElement>(
      '.sp-chat-attach-pop input[type="file"]',
    );
    expect(input).not.toBeNull();
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    if (input) {
      Object.defineProperty(input, "files", { value: [file], configurable: true });
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(root.querySelector(".sp-chat-pending-file")?.getAttribute("data-status")).toBe("done");

    const textarea = root.querySelector<HTMLTextAreaElement>(".sp-chat-textarea");
    if (textarea) {
      textarea.value = "Hi @Ana López";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    const sent = events.find((event) => event.type === "message:send")?.message;
    expect(sent?.attachments?.[0]).toMatchObject({
      name: "note.txt",
      href: "/uploads/note.txt",
    });
    expect(sent?.mentions).toEqual(["ana"]);
    root.remove();
  });

  test("shows archived conversations and allows unarchiving", async () => {
    const events: Array<{ type?: string; archived?: boolean }> = [];
    const archived: ChatConversation = {
      ...direct,
      id: "archived-chat",
      archived: true,
    };
    const root = Chat({
      users,
      conversations: [archived, group],
      messages: [],
      currentUserId: "me",
      onEvent: (event) => events.push(event as { type?: string; archived?: boolean }),
    });
    document.body.appendChild(root);
    expect(root.querySelectorAll(".sp-chat-conv-list .sp-list-item")).toHaveLength(1);

    const archiveBtn = Array.from(root.querySelectorAll("button")).find(
      (button) => button.getAttribute("aria-label") === "Archived",
    );
    archiveBtn?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(root.querySelector(".sp-chat-archived-bar")).not.toBeNull();
    expect(root.querySelector(".sp-chat-conv-list")?.textContent).toContain("Ana López");

    const menu = root.querySelector<HTMLButtonElement>(".sp-chat-conv-list .sp-list-actions button");
    menu?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const unarchive = Array.from(document.querySelectorAll(".sp-menu-item")).find((item) =>
      item.textContent?.includes("Unarchive"),
    );
    unarchive?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const event = events.find((entry) => entry.type === "conversation:archive");
    expect(event?.archived).toBe(false);
    root.remove();
  });

  test("auto marks unread messages as read", () => {
    const events: Array<{ type?: string; messageIds?: string[] }> = [];
    const root = Chat({
      users,
      conversations: [direct],
      messages: [
        msg({
          id: "m1",
          conversationId: "c-direct",
          authorId: "ana",
          content: "Ping",
          sentAt: now,
        }),
      ],
      currentUserId: "me",
      onEvent: (event) => events.push(event as { type?: string; messageIds?: string[] }),
    });
    document.body.appendChild(root);
    const read = events.find((event) => event.type === "message:read");
    expect(read?.messageIds).toEqual(["m1"]);
    root.remove();
  });
});

const fakeCallConnection = (userId: string) => {
  const actions: string[] = [];
  const listeners = new Set<(state: ChatCallMediaState) => void>();
  let state: ChatCallMediaState = {
    connected: true,
    connecting: false,
    microphoneOn: true,
    cameraOn: true,
    screenSharing: false,
    participants: [
      {
        userId,
        name: userId === "me" ? "Mara" : "Ana López",
        connected: true,
        microphoneOn: true,
        cameraOn: true,
      },
    ],
  };
  const push = (): void => {
    for (const listener of listeners) listener(state);
  };
  const connection: ChatCallConnection = {
    connect: () => {
      actions.push("connect");
      push();
    },
    disconnect: () => {
      actions.push("disconnect");
    },
    setMicrophoneEnabled: (enabled) => {
      actions.push(`mic:${enabled}`);
      state = { ...state, microphoneOn: enabled };
      push();
    },
    setCameraEnabled: (enabled) => {
      actions.push(`camera:${enabled}`);
      state = { ...state, cameraOn: enabled };
      push();
    },
    setScreenShareEnabled: (enabled) => {
      actions.push(`screen:${enabled}`);
      state = { ...state, screenSharing: enabled };
      push();
    },
    onStateChange: (listener) => {
      listeners.add(listener);
      listener(state);
      return () => listeners.delete(listener);
    },
    attachVideo: (id, source) => {
      actions.push(`attach:${id}:${source}`);
    },
    detachVideo: () => {
      actions.push("detach");
    },
  };
  return { connection, actions };
};

const callOf = (patch: Partial<ChatCall> = {}): ChatCall => ({
  id: "call-1",
  conversationId: "c-direct",
  kind: "audio",
  status: "ringing",
  startedBy: "ana",
  startedAt: now,
  inviteeIds: ["me"],
  participants: [
    { userId: "ana", state: "joined", joinedAt: now },
    { userId: "me", state: "ringing" },
  ],
  ...patch,
});

describe("chat call model", () => {
  test("active call, duration and invitee helpers", () => {
    const ringing = callOf();
    const ended = callOf({
      id: "call-2",
      status: "ended",
      startedAt: new Date(now.getTime() - 65_000),
      endedAt: now,
    });
    expect(chatActiveCall([ended, ringing], "c-direct")?.id).toBe("call-1");
    expect(chatActiveCall([ended], "c-direct")).toBeNull();
    expect(chatActiveCall([ringing], "other")).toBeNull();
    expect(chatCallDuration(ended)).toBe(65_000);
    expect(chatCallDuration(ringing, now.getTime() + 5_000)).toBe(5_000);
    expect(chatCallInvited(ringing, "me")).toBe(true);
    expect(chatCallInvited(ringing, "leo")).toBe(false);
    const noInvitees = callOf({
      inviteeIds: undefined,
      participants: [{ userId: "leo", state: "ringing" }],
    });
    expect(chatCallInvited(noInvitees, "leo")).toBe(true);
    expect(chatCallInvited(noInvitees, "me")).toBe(false);
    expect(
      chatSystemText(
        {
          id: "s",
          conversationId: "c-direct",
          authorId: "ana",
          content: "",
          sentAt: now,
          kind: "system",
          system: { type: "call-missed", actorId: "ana" },
        },
        users,
      ),
    ).toBe("Missed call from Ana López");
  });

  test("simulated connection echoes local toggles and connects asynchronously", async () => {
    const connection = createSimulatedCallConnection({
      connectingMs: 0,
      participants: [{ userId: "ana", connected: true, cameraOn: true }],
    });
    const states: ChatCallMediaState[] = [];
    const stop = connection.onStateChange((state) => states.push(state));
    connection.connect();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(states.some((state) => state.connected)).toBe(true);
    connection.setMicrophoneEnabled(false);
    connection.setCameraEnabled(false);
    connection.setScreenShareEnabled(true);
    const last = states[states.length - 1];
    expect(last?.microphoneOn).toBe(false);
    expect(last?.cameraOn).toBe(false);
    expect(last?.screenSharing).toBe(true);
    connection.disconnect();
    expect(states[states.length - 1]?.connected).toBe(false);
    stop();
    expect(emptyChatCallMediaState("me").participants[0]?.userId).toBe("me");
  });
});

describe("Chat calls", () => {
  test("starts a direct call, joins media, toggles controls and hangs up", () => {
    const events: Array<Record<string, unknown>> = [];
    const fake = fakeCallConnection("me");
    const root = Chat({
      users,
      conversations: [direct],
      messages: [],
      currentUserId: "me",
      callMedia: () => fake.connection,
      onEvent: (event) => events.push(event as unknown as Record<string, unknown>),
    });
    document.body.appendChild(root);

    const audioButton = root.querySelector<HTMLButtonElement>('button[aria-label="Voice call"]');
    expect(audioButton).not.toBeNull();
    audioButton?.click();

    const start = events.find((event) => event.type === "call:start");
    expect(start?.conversationId).toBe("c-direct");
    expect(start?.kind).toBe("audio");
    expect(start?.userId).toBe("me");
    expect(start?.inviteeIds).toBeUndefined();
    expect(fake.actions).toContain("connect");
    expect(fake.actions).toContain("attach:me:camera");
    expect(fake.actions).toContain("attach:me:screen");
    expect(root.textContent).toContain("Mara started a call");

    const overlay = root.querySelector<HTMLElement>(".sp-chat-call-overlay");
    expect(overlay).not.toBeNull();
    expect(overlay?.hidden).toBe(false);
    expect(overlay?.querySelector(".sp-chat-call-title")?.textContent).toContain("Ana López");
    expect(overlay?.querySelector(".sp-chat-call-tile-name")?.textContent).toBe("You");
    expect(overlay?.querySelector(".sp-chat-call-status")?.textContent).toContain("Connected");

    overlay?.querySelector<HTMLButtonElement>('button[aria-label="Mute"]')?.click();
    expect(fake.actions).toContain("mic:false");
    expect(overlay?.querySelector('button[aria-label="Unmute"]')).not.toBeNull();

    overlay?.querySelector<HTMLButtonElement>('button[aria-label="Minimize call"]')?.click();
    expect(overlay?.dataset.minimized).toBe("true");
    overlay?.querySelector<HTMLButtonElement>('button[aria-label="Expand call"]')?.click();
    expect(overlay?.dataset.minimized).toBe("false");

    overlay?.querySelector<HTMLButtonElement>('button[aria-label="Hang up"]')?.click();
    expect(events.some((event) => event.type === "call:leave")).toBe(true);
    expect(overlay?.hidden).toBe(true);
    expect(fake.actions).toContain("disconnect");
    expect(root.textContent).toContain("Mara ended the call");
    unmount(root);
  });

  test("group calls ask for invitees before starting", () => {
    const events: Array<Record<string, unknown>> = [];
    const fake = fakeCallConnection("me");
    const root = Chat({
      users,
      conversations: [group],
      messages: [],
      currentUserId: "me",
      callMedia: () => fake.connection,
      onEvent: (event) => events.push(event as unknown as Record<string, unknown>),
    });
    document.body.appendChild(root);

    root.querySelector<HTMLButtonElement>('button[aria-label="Video call"]')?.click();
    const panel = Array.from(document.querySelectorAll<HTMLElement>(".sp-overlay-panel")).find(
      (node) => node.textContent?.includes("Video call"),
    );
    expect(panel).not.toBeNull();
    const checkboxes = panel?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(checkboxes?.length).toBe(2);
    expect(Array.from(checkboxes ?? []).every((box) => box.checked)).toBe(true);

    if (checkboxes?.[0]) {
      checkboxes[0].checked = false;
      checkboxes[0].dispatchEvent(new Event("change", { bubbles: true }));
    }
    const startButton = Array.from(panel?.querySelectorAll<HTMLButtonElement>("button") ?? []).find(
      (button) => button.textContent?.trim() === "Start call",
    );
    expect(startButton).not.toBeNull();
    startButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const start = events.find((event) => event.type === "call:start");
    expect(start?.kind).toBe("video");
    expect(start?.conversationId).toBe("c-group");
    expect(start?.inviteeIds).toEqual(["leo"]);
    expect(root.querySelector<HTMLElement>(".sp-chat-call-overlay")?.hidden).toBe(false);
    unmount(root);
  });

  test("incoming calls can be accepted and joined", () => {
    const events: Array<Record<string, unknown>> = [];
    const fake = fakeCallConnection("me");
    const root = Chat({
      users,
      conversations: [direct],
      messages: [],
      currentUserId: "me",
      calls: [callOf()],
      callMedia: () => fake.connection,
      onEvent: (event) => events.push(event as unknown as Record<string, unknown>),
    });
    document.body.appendChild(root);

    const panel = Array.from(document.querySelectorAll<HTMLElement>(".sp-overlay-panel")).find(
      (node) => node.textContent?.includes("Incoming voice call"),
    );
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toContain("Ana López");

    const accept = Array.from(panel?.querySelectorAll<HTMLButtonElement>("button") ?? []).find(
      (button) => button.textContent?.trim() === "Accept",
    );
    expect(accept).not.toBeNull();
    accept?.click();

    const accepted = events.find((event) => event.type === "call:accept");
    expect(accepted?.callId).toBe("call-1");
    expect(root.querySelector<HTMLElement>(".sp-chat-call-overlay")?.hidden).toBe(false);
    expect(fake.actions).toContain("connect");
    unmount(root);
  });

  test("declining an incoming direct call emits call:decline and logs a missed call", () => {
    const events: Array<Record<string, unknown>> = [];
    const root = Chat({
      users,
      conversations: [direct],
      messages: [],
      currentUserId: "me",
      calls: [callOf()],
      onEvent: (event) => events.push(event as unknown as Record<string, unknown>),
    });
    document.body.appendChild(root);

    const panel = Array.from(document.querySelectorAll<HTMLElement>(".sp-overlay-panel")).find(
      (node) => node.textContent?.includes("Incoming voice call"),
    );
    const decline = Array.from(panel?.querySelectorAll<HTMLButtonElement>("button") ?? []).find(
      (button) => button.textContent?.trim() === "Decline",
    );
    expect(decline).not.toBeNull();
    decline?.click();

    const declined = events.find((event) => event.type === "call:decline");
    expect(declined?.callId).toBe("call-1");
    expect(root.textContent).toContain("Missed call from Ana López");
    unmount(root);
  });

  test("non-invited members do not see the incoming call prompt", () => {
    const root = Chat({
      users,
      conversations: [direct],
      messages: [],
      currentUserId: "me",
      calls: [callOf({ inviteeIds: ["leo"] })],
    });
    document.body.appendChild(root);
    const panels = Array.from(document.querySelectorAll<HTMLElement>(".sp-overlay-panel"));
    expect(panels.some((node) => node.textContent?.includes("Incoming voice call"))).toBe(false);
    expect(root.querySelector<HTMLElement>(".sp-chat-call-overlay")?.hidden).toBe(true);
    expect(root.querySelector('button[aria-label="Voice call"]')).toBeNull();
    unmount(root);
  });

  test("controlled calls props work with a simulated backend", () => {
    const events: Array<Record<string, unknown>> = [];
    const callsSignal = signal<ChatCall[]>([]);
    const fake = fakeCallConnection("me");
    const root = Chat({
      users,
      conversations: [direct],
      messages: [],
      currentUserId: "me",
      calls: callsSignal,
      callMedia: () => fake.connection,
      onEvent: (event) => {
        events.push(event as unknown as Record<string, unknown>);
        if (event.type === "call:start") {
          const startedAt = new Date();
          callsSignal([
            {
              id: "srv-call",
              conversationId: event.conversationId,
              kind: event.kind,
              status: "ringing",
              startedBy: event.userId,
              startedAt,
              inviteeIds: ["ana"],
              participants: [
                { userId: "me", state: "joined", joinedAt: startedAt },
                { userId: "ana", state: "ringing" },
              ],
            },
          ]);
        }
        if (event.type === "call:leave") {
          callsSignal(
            callsSignal().map((call) => ({
              ...call,
              status: "ended" as const,
              endedAt: new Date(),
            })),
          );
        }
      },
    });
    document.body.appendChild(root);

    root.querySelector<HTMLButtonElement>('button[aria-label="Voice call"]')?.click();
    expect(events.some((event) => event.type === "call:start")).toBe(true);
    const overlay = root.querySelector<HTMLElement>(".sp-chat-call-overlay");
    expect(overlay?.hidden).toBe(false);
    expect(fake.actions).toContain("connect");

    overlay?.querySelector<HTMLButtonElement>('button[aria-label="Hang up"]')?.click();
    expect(overlay?.hidden).toBe(true);
    expect(fake.actions).toContain("disconnect");
    unmount(root);
  });
});
