import type { ComponentPage } from "../page.ts";

export const chatPage: ComponentPage = {
  id: "chat",
  title: "Chat",
  kind: "app",
  description:
    "Complete corporate chat workspace: direct and group conversations, threaded messages, individual and group read receipts, reactions, presence with last connection time, image/file attachments with an upload hook, mentions, search, pinned messages, archived conversations, full group management and audio/video/screen-share calls. It is transport-agnostic: pass reactive users/conversations/messages/calls and forward every user intent from `onEvent` to your own HTTP/WebSocket backend; media is injected through `callMedia` (for example a LiveKit adapter). The message history is rendered with Message().",
  demos: [
    {
      id: "workspace",
      label: "Full workspace",
      code: `// import { Chat } from "sigproui/apps";
// import "sigproui/apps.css";

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000);

const users = [
  { id: "me", name: "Mara Vidal", presence: "online", title: "Product Lead" },
  { id: "ana", name: "Ana López", presence: "online", title: "Design", statusMessage: "Designing v2" },
  { id: "leo", name: "Leo Martín", presence: "away", lastSeen: ago(45), title: "Engineering" },
  { id: "sofia", name: "Sofía Ruiz", presence: "offline", lastSeen: ago(320), title: "QA" },
];

const conversations = [
  {
    id: "product",
    kind: "group",
    title: "Product team",
    description: "Weekly planning, launch coordination and shared files.",
    members: [
      { userId: "me", role: "owner" },
      { userId: "ana", role: "admin" },
      { userId: "leo", role: "member" },
      { userId: "sofia", role: "member" },
    ],
    pinned: true,
    createdAt: ago(1440),
    lastReadAt: ago(90),
  },
  {
    id: "ana-dm",
    kind: "direct",
    members: [
      { userId: "me", role: "owner" },
      { userId: "ana", role: "member" },
    ],
    createdAt: ago(300),
    lastReadAt: ago(60),
  },
  {
    id: "design",
    kind: "group",
    title: "Design review",
    description: "Feedback on the new chat workspace.",
    muted: true,
    members: [
      { userId: "ana", role: "owner" },
      { userId: "me", role: "admin" },
      { userId: "sofia", role: "member" },
    ],
    createdAt: ago(600),
    lastReadAt: ago(180),
  },
];

const messages = [
  {
    id: "p1",
    conversationId: "product",
    authorId: "ana",
    content: "He compartido la propuesta de **hilos y confirmaciones de lectura**. ¿La revisamos?",
    sentAt: ago(180),
    reactions: [
      { emoji: "👍", userIds: ["me", "leo"] },
      { emoji: "🚀", userIds: ["sofia"] },
    ],
  },
  {
    id: "p1-a",
    conversationId: "product",
    authorId: "leo",
    threadId: "p1",
    content: "Me gusta. ¿El panel de hilo podrá abrirse también desde búsqueda?",
    sentAt: ago(35),
  },
  {
    id: "p1-b",
    conversationId: "product",
    authorId: "ana",
    threadId: "p1",
    content: "Sí, al pulsar el resultado se abre el hilo y se resalta la respuesta.",
    sentAt: ago(22),
  },
  {
    id: "p2",
    conversationId: "product",
    authorId: "me",
    content: "He subido la especificación y el prototipo. Revisad los adjuntos cuando podáis.",
    sentAt: ago(120),
    attachments: [
      { name: "chat-spec.pdf", size: 482000, href: "#" },
      { name: "prototype.fig", size: 1840000, href: "#" },
    ],
    receipts: [
      { userId: "ana", deliveredAt: ago(118), readAt: ago(110) },
      { userId: "leo", deliveredAt: ago(116), readAt: ago(100) },
      { userId: "sofia", deliveredAt: ago(115), readAt: ago(95) },
    ],
  },
  {
    id: "p3",
    conversationId: "product",
    authorId: "leo",
    content: "¿Confirmamos que las reacciones y los recibos se guardan por mensaje?",
    sentAt: ago(95),
    replyToId: "p2",
    receipts: [{ userId: "me", readAt: ago(92) }],
  },
  {
    id: "p4",
    conversationId: "product",
    authorId: "me",
    content: "Sí: recibos y reacciones son tablas independientes y los hilos reutilizan la tabla de mensajes con \`thread_id\`.",
    sentAt: ago(85),
    receipts: [{ userId: "ana", deliveredAt: ago(84), readAt: ago(70) }],
  },
  {
    id: "d1",
    conversationId: "ana-dm",
    authorId: "ana",
    content: "¿Tienes un minuto para revisar el flujo de invitaciones?",
    sentAt: ago(20),
  },
  {
    id: "dr1",
    conversationId: "design",
    authorId: "sofia",
    content: "Nuevo hilo con las capturas del composer y los estados de presencia.",
    sentAt: ago(140),
    receipts: [{ userId: "me", readAt: ago(130) }],
  },
];

return Chat({
  users,
  conversations,
  messages,
  currentUserId: "me",
  style: "height: 38rem",
  onEvent: (event) => console.log("[chat event]", event),
});`,
    },
    {
      id: "read-receipts",
      label: "Read receipts & presence",
      code: `// import { Chat } from "sigproui/apps";
// import "sigproui/apps.css";

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000);

const users = [
  { id: "me", name: "Mara Vidal", presence: "online", title: "Product Lead" },
  { id: "ana", name: "Ana López", presence: "online", title: "Design" },
  { id: "leo", name: "Leo Martín", presence: "busy", title: "Engineering" },
  { id: "sofia", name: "Sofía Ruiz", presence: "offline", lastSeen: ago(80), title: "QA" },
];

const conversations = [
  {
    id: "launch",
    kind: "group",
    title: "Launch room",
    description: "Grupo con confirmaciones de lectura individuales y grupales.",
    members: [
      { userId: "me", role: "owner" },
      { userId: "ana", role: "admin" },
      { userId: "leo", role: "member" },
      { userId: "sofia", role: "member" },
    ],
    createdAt: ago(300),
    lastReadAt: ago(10),
  },
];

const messages = [
  {
    id: "l1",
    conversationId: "launch",
    authorId: "me",
    content: "Ya está publicada la nota de lanzamiento. Confirmad lectura, por favor.",
    sentAt: ago(40),
    receipts: [
      { userId: "ana", deliveredAt: ago(39), readAt: ago(35) },
      { userId: "leo", deliveredAt: ago(38), readAt: ago(30) },
    ],
  },
  {
    id: "l2",
    conversationId: "launch",
    authorId: "me",
    content: "Os dejo también el enlace al calendario y a los assets finales.",
    sentAt: ago(25),
    linkPreview: {
      url: "https://example.com/launch",
      siteName: "Launch hub",
      title: "Notas y recursos del lanzamiento",
      description: "Cronograma, assets y checklist final.",
    },
    receipts: [
      { userId: "ana", deliveredAt: ago(24), readAt: ago(20) },
      { userId: "leo", deliveredAt: ago(23) },
    ],
  },
  {
    id: "l3",
    conversationId: "launch",
    authorId: "ana",
    content: "¡Leído! Todo correcto por mi parte.",
    sentAt: ago(18),
    receipts: [{ userId: "me", readAt: ago(15) }],
  },
];

return Chat({
  users,
  conversations,
  messages,
  currentUserId: "me",
  style: "height: 34rem",
  onEvent: (event) => console.log("[chat event]", event),
});`,
    },
    {
      id: "calls",
      label: "Calls (simulated media)",
      code: `// import { Chat, createSimulatedCallConnection } from "sigproui/apps";
// import { Button } from "sigproui";
// import "sigproui/apps.css";
// import { signal } from "sigpro";

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000);

const users = [
  { id: "me", name: "Mara Vidal", presence: "online" },
  { id: "ana", name: "Ana López", presence: "online" },
  { id: "leo", name: "Leo Martín", presence: "away", lastSeen: ago(30) },
];

const conversations = [
  {
    id: "ana-dm",
    kind: "direct",
    members: [
      { userId: "me", role: "owner" },
      { userId: "ana", role: "member" },
    ],
    createdAt: ago(600),
  },
  {
    id: "product",
    kind: "group",
    title: "Product team",
    members: [
      { userId: "me", role: "owner" },
      { userId: "ana", role: "admin" },
      { userId: "leo", role: "member" },
    ],
    createdAt: ago(300),
  },
];

// Backend truth: replace with calls returned by your server/WebSocket.
const calls = signal([]);

// Fake media controller: swap for the ready LiveKit adapter in production:
// import { createLiveKitCallMedia } from "sigproui/livekit";
// const callMedia = createLiveKitCallMedia({
//   serverUrl: "wss://my-project.livekit.cloud",
//   token: async ({ call, userId, identity, roomName }) =>
//     fetch(\`/api/calls/\${call.id}/token\`, {
//       method: "POST",
//       headers: { "content-type": "application/json" },
//       body: JSON.stringify({ userId, identity, roomName }),
//     }).then((response) => response.json()), // { token, serverUrl? }
// });
// Token/room URLs always come from your backend; API keys stay server-side.
const callMedia = ({ call, userId }) => {
  const others = Array.from(
    new Set([
      ...(call.inviteeIds ?? []),
      ...(call.participants ?? []).map((participant) => participant.userId),
    ]),
  ).filter((id) => id !== userId);
  return createSimulatedCallConnection({
    connectingMs: 350,
    participants: [userId, ...others].map((id) => {
      const user = users.find((entry) => entry.id === id);
      return {
        userId: id,
        name: user?.name ?? id,
        connected: true,
        microphoneOn: true,
        cameraOn: call.kind === "video",
      };
    }),
  });
};

const simulateIncoming = () => {
  const startedAt = new Date();
  calls([
    ...calls(),
    {
      id: "call-" + Date.now(),
      conversationId: "ana-dm",
      kind: "video",
      status: "ringing",
      startedBy: "ana",
      startedAt,
      inviteeIds: ["me"],
      participants: [
        { userId: "ana", state: "joined", joinedAt: startedAt },
        { userId: "me", state: "ringing" },
      ],
    },
  ]);
};

return h("div", { style: "display:flex;flex-direction:column;gap:.75rem" }, [
  Button(
    { variant: "outline", size: "sm", onclick: simulateIncoming },
    "Simular llamada entrante de Ana",
  ),
  Chat({
    users,
    conversations,
    messages: [],
    currentUserId: "me",
    calls,
    callMedia,
    style: "height: 34rem",
    onEvent: (event) => {
      const list = calls();
      if (event.type === "call:start") {
        const conversation = conversations.find((conv) => conv.id === event.conversationId);
        const invitees =
          event.inviteeIds ??
          (conversation?.members ?? [])
            .map((member) => member.userId)
            .filter((id) => id !== event.userId);
        const startedAt = new Date();
        calls([
          ...list,
          {
            id: "call-" + Date.now(),
            conversationId: event.conversationId,
            kind: event.kind,
            status: "ringing",
            startedBy: event.userId,
            startedAt,
            inviteeIds: invitees,
            participants: [
              { userId: event.userId, state: "joined", joinedAt: startedAt },
              ...invitees.map((id) => ({ userId: id, state: "ringing" })),
            ],
          },
        ]);
      } else if (event.type === "call:accept") {
        calls(
          list.map((call) =>
            call.id === event.callId ? { ...call, status: "active" } : call,
          ),
        );
      } else if (event.type === "call:leave" || event.type === "call:decline") {
        calls(
          list.map((call) =>
            call.id === event.callId
              ? { ...call, status: "ended", endedAt: new Date() }
              : call,
          ),
        );
      } else if (event.type === "call:invite") {
        calls(
          list.map((call) =>
            call.id === event.callId
              ? {
                  ...call,
                  inviteeIds: Array.from(
                    new Set([...(call.inviteeIds ?? []), ...event.userIds]),
                  ),
                  participants: [
                    ...(call.participants ?? []),
                    ...event.userIds
                      .filter(
                        (id) =>
                          !(call.participants ?? []).some(
                            (participant) => participant.userId === id,
                          ),
                      )
                      .map((id) => ({ userId: id, state: "ringing" })),
                  ],
                }
              : call,
          ),
        );
      }
    },
  }),
]);`,
    },
  ],
  props: [
    {
      name: "users",
      type: "ChatUser[] | (() => ChatUser[])",
      description:
        "Directory of users with avatar, presence (`online` / `away` / `busy` / `dnd` / `offline`), `lastSeen`, status message, email and title. A plain array seeds local state; a getter is controlled.",
      of: [
        { name: "id", type: "string", description: "Stable user id." },
        { name: "name", type: "string", description: "Display name." },
        { name: "avatar", type: "string", description: "Optional image URL; initials are used as fallback." },
        { name: "presence", type: '"online" | "away" | "busy" | "dnd" | "offline"', description: "Connection state shown on avatars and headers." },
        { name: "lastSeen", type: "Date | string | number", description: "Persisted last connection time; formatted relatively and exactly." },
        { name: "statusMessage", type: "string", description: "Optional custom status." },
        { name: "email", type: "string", description: "Optional contact email." },
        { name: "title", type: "string", description: "Optional role/job title." },
      ],
    },
    {
      name: "conversations",
      type: "ChatConversation[] | (() => ChatConversation[])",
      description:
        "Direct and group conversations with members, roles, per-user flags and optional server-provided unread count.",
      of: [
        { name: "id", type: "string", description: "Conversation id." },
        { name: "kind", type: '"direct" | "group"', description: "Conversation kind." },
        { name: "title", type: "string", description: "Group title; direct chats derive it from the counterpart." },
        { name: "description", type: "string", description: "Group description." },
        { name: "avatar", type: "string", description: "Group avatar URL." },
        { name: "members", type: "ChatMember[]", description: "Members with `{ userId, role, joinedAt? }`; roles: owner, admin, member." },
        { name: "createdBy", type: "string", description: "Creator user id." },
        { name: "createdAt", type: "Date | string | number", description: "Creation time." },
        { name: "pinned", type: "boolean", description: "Pins the conversation to the top." },
        { name: "muted", type: "boolean", description: "Silences visual unread emphasis." },
        { name: "archived", type: "boolean", description: "Hides the conversation from the list." },
        { name: "draft", type: "string", description: "Initial per-conversation draft." },
        { name: "lastReadAt", type: "Date | string | number", description: "Fallback read timestamp for top-level messages." },
        { name: "unreadCount", type: "number", description: "Server-provided unread count; overrides local derivation." },
        { name: "typing", type: "ChatTyping[]", description: "Ephemeral typing users `{ userId, threadId? }`." },
      ],
    },
    {
      name: "messages",
      type: "ChatMessage[] | (() => ChatMessage[])",
      description:
        "All loaded messages. Thread replies carry `threadId` pointing to their root message. Replace or mutate a signal to update the UI.",
      of: [
        { name: "id", type: "string", description: "Server message id." },
        { name: "conversationId", type: "string", description: "Owning conversation." },
        { name: "authorId", type: "string", description: "Sender user id." },
        { name: "content", type: "string", description: "Markdown content." },
        { name: "sentAt", type: "Date | string | number", description: "Message timestamp." },
        { name: "kind", type: '"message" | "system"', description: "Regular message or localized system note." },
        { name: "system", type: "ChatSystemEvent", description: "Structured group event for system messages." },
        { name: "threadId", type: "string", description: "Root message id when the message belongs to a thread." },
        { name: "replyToId", type: "string", description: "Quoted message id." },
        { name: "editedAt", type: "Date | string | number", description: "Shows the edited marker." },
        { name: "deletedAt", type: "Date | string | number", description: "Renders the deleted placeholder." },
        { name: "attachments", type: "FileItem[]", description: "Attachment chips with name, size, MIME and optional href." },
        { name: "images", type: "MessageImageInput[]", description: "Single image or gallery inside the bubble." },
        { name: "linkPreview", type: "MessageLinkPreview", description: "Link preview card." },
        { name: "reactions", type: "ChatReaction[]", description: "Reaction groups `{ emoji, userIds[] }`." },
        { name: "receipts", type: "ChatReceipt[]", description: "Per-user `{ userId, deliveredAt?, readAt? }` read confirmations." },
        { name: "pinned", type: "boolean", description: "Shows the pinned mark and lists it in the Pinned tab." },
        { name: "status", type: '"sending" | "sent" | "failed"', description: "Explicit transport state; other states are derived from receipts." },
        { name: "clientId", type: "string", description: "Optimistic id for server deduplication." },
      ],
    },
    {
      name: "currentUserId",
      type: "string | (() => string)",
      default: '"me"',
      description: "Current authenticated user id.",
    },
    {
      name: "activeConversationId",
      type: "string | null | (() => string | null)",
      description: "Active conversation id (controlled getter or initial seed).",
    },
    {
      name: "onActiveConversationChange",
      type: "(id: string | null) => void",
      description: "Notified when the user selects another conversation.",
    },
    {
      name: "onEvent",
      type: "(event: ChatClientEvent) => void",
      description:
        "Transport-agnostic outgoing events: send/edit/delete/retry/pin/react/read/typing messages, create/update/pin/mute/archive/leave/delete conversations, add/remove members, change roles, presence changes and history loads. Forward them over WebSocket/HTTP; update the props from the server response.",
    },
    {
      name: "autoMarkRead",
      type: "boolean",
      default: "true",
      description: "Marks visible top-level messages (and open thread replies) read automatically.",
    },
    {
      name: "readReceipts",
      type: "boolean",
      default: "true",
      description: "Shows delivery ticks and the clickable individual/group read confirmation popover.",
    },
    {
      name: "sendOnEnter",
      type: "boolean",
      default: "true",
      description: "Enter sends, Shift+Enter inserts a newline.",
    },
    {
      name: "maxAttachmentSize",
      type: "number",
      description: "Maximum attachment size in bytes passed to FileUpload.",
    },
    {
      name: "accept",
      type: "string",
      description: "Optional accept filter passed to FileUpload (e.g. \"image/*,.pdf\").",
    },
    {
      name: "uploadFile",
      type: "(file: File, context: { conversationId, threadId?, userId }) => ChatUploadResult | Promise<ChatUploadResult>",
      description:
        "Uploads a picked attachment and returns `{ href, preview?, name?, size?, mime? }` or a URL string. Image uploads with a URL render as an inline preview/gallery; other files render as downloadable chips. Without this hook Chat keeps local blob URLs so the workspace works locally, but a real backend should provide it so sent message events carry persistent URLs.",
    },
    {
      name: "calls",
      type: "ChatCall[] | (() => ChatCall[])",
      description:
        "Server truth about calls for the loaded conversations: `{ id, conversationId, kind: \"audio\" | \"video\", status: \"ringing\" | \"active\" | \"ended\", startedBy, startedAt, endedAt?, inviteeIds?, participants? }`. Ringing calls invite only users in `inviteeIds`; active calls show the join action to invitees and the overlay to joined participants. Plain arrays seed local state; getters are controlled and should be updated by your backend.",
    },
    {
      name: "callMedia",
      type: "(context: { call, kind, userId }) => ChatCallConnection",
      description:
        "Media transport factory invoked when a call starts or is accepted. The returned connection exposes `connect()`, `disconnect()`, `setMicrophoneEnabled()`, `setCameraEnabled()`, `setScreenShareEnabled()`, `onStateChange()`, `attachVideo()` and `detachVideo()`; Chat renders the tiles and controls from the reported state. Omit it to hide call actions, or use `createSimulatedCallConnection()` for demos and tests. For LiveKit use `createLiveKitCallMedia({ serverUrl, token, participants? })` from `sigproui/livekit` (optional peer `livekit-client`): it fetches a token from your backend, connects the Room, publishes mic/camera, maps participants and attaches camera/screen tracks. Keep provider API keys on your server and issue media tokens only to invited participants.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Custom composer placeholder.",
    },
    {
      name: "hasMore",
      type: "boolean",
      description: "Shows a “load older messages” action that emits `history:load`.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes on the root `.sp-chat` element.",
    },
  ],
  events: [
    {
      name: "onEvent",
      type: "(event: ChatClientEvent) => void",
      description:
        "Single typed event stream for all user intents. Events are JSON-serializable and carry conversation, message and user ids.",
    },
    {
      name: "message:send / message:edit / message:delete / message:retry / message:pin",
      type: "ChatClientEvent",
      description: "Message lifecycle actions. Thread replies include `threadId`.",
    },
    {
      name: "message:react",
      type: "ChatClientEvent",
      description: "Toggle a reaction for the current user; includes emoji and active state.",
    },
    {
      name: "message:read",
      type: "ChatClientEvent",
      description: "Individual or group read confirmation for message ids (optionally scoped to a thread).",
    },
    {
      name: "message:typing",
      type: "ChatClientEvent",
      description: "Ephemeral typing start/stop, optionally for a thread.",
    },
    {
      name: "conversation:* / member:*",
      type: "ChatClientEvent",
      description: "Create, update, pin, mute, archive, leave or delete conversations and manage group members and roles.",
    },
    {
      name: "presence:change",
      type: "ChatClientEvent",
      description: "Current user connection status change.",
    },
    {
      name: "history:load",
      type: "ChatClientEvent",
      description: "Request older messages before a cursor timestamp.",
    },
    {
      name: "call:start",
      type: "{ type, conversationId, kind, userId, inviteeIds? }",
      description: "Start an audio or video call. Direct chats ring the counterpart; group calls include the selected `inviteeIds`.",
    },
    {
      name: "call:accept / call:decline / call:leave",
      type: "{ type, conversationId, callId, userId }",
      description: "Call lifecycle intents from the current user. Hang-up emits `call:leave`; declining or missing a call can be logged as a `call-missed` system message by the backend.",
    },
    {
      name: "call:invite",
      type: "{ type, conversationId, callId, userIds, actorId }",
      description: "Invite additional members to an ongoing group call.",
    },
  ],
};
