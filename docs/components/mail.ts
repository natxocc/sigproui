import type { ComponentPage } from "../page.ts";

const workspaceCode = `// import { Mail, createMailDemo } from "sigproui/apps";
// import "sigproui/apps.css";

const demo = createMailDemo();
const store = demo.store;

return div({ style: "width:100%;max-width:1180px;height:760px;display:flex;" }, [
  Mail({
    fill: true,
    accounts: () => store.accounts(),
    mailboxes: () => store.mailboxes(),
    messages: () => store.messages(),
    identities: () => store.accounts().flatMap((account) => account.identities ?? []),
    contacts: demo.contacts,
    selectedAccountId: () => store.accountId(),
    onAccountChange: (id) => { void store.selectAccount(id); },
    selectedMailboxId: () => store.mailboxId(),
    onMailboxChange: (id) => { void store.selectMailbox(id); },
    onEvent: (event) => { void store.applyClientEvent(event); },
    uploadFile: (file, { accountId }) => store.uploadAttachment(accountId, file),
  }),
]);`;

const gatewayCode = `// import { Mail, createMailStore } from "sigproui/apps";
// import "sigproui/apps.css";
// import { createMailDemoSeed, createMemoryMailGateway } from "sigproui/apps";
// import "sigproui/apps.css";

// Any MailGateway works here. For a real server:
//   const gateway = createJmapGateway({
//     sessionUrl: "https://mail.example.com/.well-known/jmap",
//     accessToken: () => getAccessToken(), // your OAuth/Bearer flow
//   });
// IMAP needs a server-side bridge:
//   const gateway = createImapBridgeGateway({ baseUrl: "/api/imap-bridge" });
const gateway = createMemoryMailGateway(createMailDemoSeed());
const store = createMailStore(gateway);

return div({ style: "width:100%;max-width:1180px;height:760px;display:flex;" }, [
  Mail({
    fill: true,
    accounts: () => store.accounts(),
    mailboxes: () => store.mailboxes(),
    messages: () => store.messages(),
    identities: () => store.accounts().flatMap((account) => account.identities ?? []),
    selectedAccountId: () => store.accountId(),
    onAccountChange: (id) => { void store.selectAccount(id); },
    selectedMailboxId: () => store.mailboxId(),
    onMailboxChange: (id) => { void store.selectMailbox(id); },
    onEvent: (event) => { void store.applyClientEvent(event); },
    uploadFile: (file, { accountId }) => store.uploadAttachment(accountId, file),
    loading: () => store.loading(),
  }),
]);`;

export const mailPage: ComponentPage = {
  id: "mail",
  title: "Mail",
  kind: "app",
  description:
    "Complete email client workspace: multiple accounts and sender identities, folder tree with nested projects, threaded message list with date buckets, filter views, search, reading pane, reply / reply-all / forward, double-click a message to open it in a detached floating `Winbox` viewer, floating non-blocking `Winbox` composer with rich text, attachments with upload hook, flags, move/archive/trash, bulk actions, remote-image blocking, inline `cid:` images, keyboard shortcuts and a responsive master-detail layout. It is transport-agnostic: `Mail()` only renders props and emits intents through `onEvent`. Connect it to `createMailStore` over a `MailGateway`: `createJmapGateway` for JMAP servers such as Stalwart, `createImapBridgeGateway` for an IMAP→REST bridge (browsers cannot open IMAP sockets), or `createMemoryMailGateway` for fixtures. Shared primitives (`List` with sections/checkbox selection, `Tree`, `TokenInput`, `HtmlContent`, `FileList`, `Editor`) compose the UI; no native HTML controls are used.",
  demos: [
    { id: "workspace", label: "Full workspace", code: workspaceCode },
    { id: "gateway", label: "Store + gateway pipeline", code: gatewayCode },
  ],
  usage: `<Mail({
  accounts, mailboxes, messages, identities?, contacts?,
  selectedAccountId?, onAccountChange?, selectedMailboxId?, onMailboxChange?,
  selectedMessageId?, onMessageChange?, onEvent?, uploadFile?, accept?,
  threaded?, loading?, fill?, class?,
}) />`,
  props: [
    {
      name: "accounts",
      type: "PropValue<MailAccount[]>",
      description: "Accounts available in the workspace. Each account may carry its own identities.",
    },
    {
      name: "mailboxes",
      type: "PropValue<MailMailbox[]>",
      description:
        "Folder/mailbox tree for every account. Roles map built-in folders (inbox, drafts, sent, archive, junk, trash, outbox); `custom` folders can nest via `parentId`.",
    },
    {
      name: "messages",
      type: "PropValue<MailMessage[]>",
      description:
        "Loaded messages across accounts/folders. The UI filters, sorts, threads and groups them by date; list state changes are emitted through `onEvent`.",
    },
    {
      name: "identities",
      type: "PropValue<MailIdentity[]>",
      description: "Sender identities/aliases for composing. Falls back to `account.identities` and the account email.",
    },
    {
      name: "contacts",
      type: "PropValue<MailAddress[]>",
      description: "Directory used for recipient autocomplete alongside senders already present in messages.",
    },
    {
      name: "selectedAccountId",
      type: "PropValue<string | null>",
      description: "Active account id. A getter makes it controlled; a plain value seeds it. Callback: `onAccountChange`.",
    },
    {
      name: "selectedMailboxId",
      type: "PropValue<string | null>",
      description: "Active folder id. Controlled with a getter or seeded with a value. Callback: `onMailboxChange`.",
    },
    {
      name: "selectedMessageId",
      type: "PropValue<string | null>",
      description: "Open message id. Controlled with a getter or seeded with a value. Callback: `onMessageChange`.",
    },
    {
      name: "onEvent",
      type: "(event: MailClientEvent) => void",
      description:
        "Every user intent: send, save/discard draft, set flags, move, delete, archive, select mailbox, search, refresh. Forward it to your gateway/store or backend.",
    },
    {
      name: "uploadFile",
      type: "(file: File, context: { accountId: string }) => Promise<MailAttachment | string> | MailAttachment | string",
      description:
        "Attachment upload hook. Without it, picked files get a local object URL. Return a `MailAttachment` or a URL string.",
    },
    {
      name: "accept",
      type: "string",
      description: "File type filter forwarded to the attachment picker.",
    },
    {
      name: "threaded",
      type: "PropValue<boolean>",
      default: "true",
      description: "Group messages by conversation (`threadId` or references) with a message count badge.",
    },
    {
      name: "loading",
      type: "PropValue<boolean>",
      default: "false",
      description: "Shows a loading state in the message list while the host fetches a folder/page.",
    },
    {
      name: "fill",
      type: "boolean",
      default: "true",
      description: "Fill the container height (100%) instead of sizing to `42rem`.",
    },
    {
      name: "class",
      type: "PropValue<string>",
      description: "Extra classes on the root `.sp-mail` element.",
    },
  ],
  events: [
    {
      name: "mail:send",
      type: "{ draft: MailDraft }",
      description: "User pressed Send. Submit the normalized draft through the gateway.",
    },
    {
      name: "mail:save-draft",
      type: "{ draft: MailDraft }",
      description: "Draft closed or explicitly saved; persist it in the Drafts folder.",
    },
    {
      name: "mail:discard-draft",
      type: "{ draftId?: string; replyToMessageId?: string }",
      description: "Draft discarded; delete the stored draft if it had an id.",
    },
    {
      name: "mail:set-flags",
      type: "{ messageIds: string[]; flags: Partial<MailMessageFlags> }",
      description: "Read/unread, flag, answered, forwarded or urgent changed. Threaded actions expand to all thread messages.",
    },
    {
      name: "mail:move",
      type: "{ messageIds: string[]; mailboxId: string; fromMailboxId?: string }",
      description: "Messages moved to another folder (including label moves).",
    },
    {
      name: "mail:archive",
      type: "{ messageIds: string[] }",
      description: "Messages archived; move them to the account archive folder.",
    },
    {
      name: "mail:delete",
      type: "{ messageIds: string[]; permanent?: boolean }",
      description: "Messages moved to trash, or permanently removed when already in trash / no trash folder exists.",
    },
    {
      name: "mail:select-mailbox",
      type: "{ accountId: string; mailboxId: string }",
      description: "Folder selected in the tree; useful for lazy-loading messages from the backend.",
    },
    {
      name: "mail:search",
      type: "{ query: MailQuery }",
      description: "Search submitted (Enter). The parsed query includes from/to/subject/text/unread/flagged/attachment filters.",
    },
    {
      name: "mail:refresh",
      type: "{ accountId?: string; mailboxId?: string }",
      description: "Toolbar refresh requested.",
    },
  ],
};
