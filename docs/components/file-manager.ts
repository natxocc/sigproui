import type { ComponentPage } from "../page.ts";

const demoCode = `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { FileManager } from "ignaui";

const now = Date.now();
const entries = [
  { id: "docs", name: "Documents", kind: "folder", parentId: null, modifiedAt: now - 86400000 * 2 },
  { id: "photos", name: "Photos", kind: "folder", parentId: null, modifiedAt: now - 3600000, favorite: true },
  { id: "reports", name: "Reports", kind: "folder", parentId: "docs", modifiedAt: now - 86400000 },
  { id: "welcome", name: "welcome.md", kind: "file", parentId: "docs", size: 2400, mime: "text/markdown", modifiedAt: now - 5400000,
    content: "# Welcome\\n\\nThis **FileManager** is composed entirely from existing ignaui components.\\n\\n- Navigate folders from the tree or breadcrumb\\n- Select with click, Shift+click or Ctrl/Cmd+click\\n- Rename with F2 or the context menu\\n- Drag files onto folders to move them\\n- Drop files from your desktop to upload\\n- Star items to see them under Favorites" },
  { id: "budget", name: "budget.xlsx", kind: "file", parentId: "docs", size: 48200, mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", modifiedAt: now - 86400000 * 3 },
  { id: "manual", name: "manual.pdf", kind: "file", parentId: "docs", size: 1280000, mime: "application/pdf", modifiedAt: now - 86400000 * 5 },
  { id: "mountain", name: "mountain.jpg", kind: "file", parentId: "photos", size: 284000, mime: "image/jpeg", modifiedAt: now - 7200000,
    url: "https://picsum.photos/id/1015/1200/800", previewUrl: "https://picsum.photos/id/1015/1200/800" },
  { id: "forest", name: "forest.jpg", kind: "file", parentId: "photos", size: 312000, mime: "image/jpeg", modifiedAt: now - 9000000,
    url: "https://picsum.photos/id/1018/1200/800", previewUrl: "https://picsum.photos/id/1018/1200/800" },
  { id: "readme", name: "README.md", kind: "file", parentId: null, size: 1840, mime: "text/markdown", modifiedAt: now - 1200000, favorite: true,
    content: "# Project files\\n\\nShared documents, photos and reports live here.\\n\\nTry uploading a file or creating a folder." },
  { id: "notes", name: "notes.txt", kind: "file", parentId: null, size: 128, mime: "text/plain", modifiedAt: now - 600000,
    content: "Shopping list\\n- Coffee\\n- Oat milk\\n- Notebook" },
  { id: "page", name: "index.html", kind: "file", parentId: null, size: 860, mime: "text/html", modifiedAt: now - 4000000,
    content: "<h2>Release notes</h2><p>Version <strong>2.1</strong> is ready.</p><ul><li>Files, folders and previews</li><li>Favorites and trash</li></ul>" },
  { id: "archive", name: "assets.zip", kind: "file", parentId: null, size: 4820000, mime: "application/zip", modifiedAt: now - 86400000 * 8 },
  { id: "old", name: "old-notes.txt", kind: "file", parentId: null, size: 320, mime: "text/plain", modifiedAt: now - 86400000 * 12, trashed: true },
  { id: "readonly", name: "reference.pdf", kind: "file", parentId: "reports", size: 820000, mime: "application/pdf", modifiedAt: now - 86400000 * 4, readOnly: true },
];

return div({ style: "width:100%;max-width:1180px;height:660px;display:flex;" }, [
  FileManager({
    entries,
    initialFolderId: null,
    fill: true,
  }),
]);`;

const ownershipDemoCode = `// import { FileManager } from "ignaui";

// currentUser decides what is manageable: entries owned by other users are
// read-only (no rename, no trash, no move); entries without an owner stay
// manageable by anyone. Folders/files created locally are stamped with the
// current user as owner automatically.
const me = "natxo";
const now = Date.now();
const entries = [
  { id: "team", name: "Team files", kind: "folder", parentId: null, owner: "alice", modifiedAt: now - 86400000 },
  { id: "my-folder", name: "My folder", kind: "folder", parentId: null, owner: me, modifiedAt: now - 3600000 },
  { id: "contract", name: "contract.pdf", kind: "file", parentId: "team", size: 82000, mime: "application/pdf", owner: "alice", modifiedAt: now - 7200000 },
  { id: "notes", name: "notes.md", kind: "file", parentId: null, size: 1200, mime: "text/markdown", owner: me, modifiedAt: now - 1800000,
    content: "# My notes\\n\\nOwned by me: rename, trash and move are enabled." },
  { id: "team-doc", name: "team-doc.md", kind: "file", parentId: null, size: 900, mime: "text/markdown", owner: "alice", modifiedAt: now - 900000,
    content: "# Team doc\\n\\nOwned by alice: read-only for me." },
  { id: "public", name: "public.txt", kind: "file", parentId: null, size: 64, mime: "text/plain", modifiedAt: now - 600000,
    content: "No owner: manageable by anyone." },
];

return div({ style: "width:100%;max-width:1180px;height:520px;display:flex;" }, [
  FileManager({
    entries,
    currentUser: me,
    fill: true,
  }),
]);`;

export const fileManagerPage: ComponentPage = {
  id: "file-manager",
  title: "FileManager",
  kind: "app",
  description:
    "Nextcloud-style file browser composed from existing ignaui components: Resizable sidebar with a folder Tree and quick locations, Breadcrumb navigation, toolbar with search, sort, layout switch and selection actions, grid and list views, context and dropdown menus, inline rename, new-folder and upload dialogs, drag files onto folders to move, drop files from the desktop to upload, image/audio/video/PDF/text/Markdown/HTML preview panel (Drawer on small screens), Viewer lightbox, favorites, recent, trash with restore/delete, loading skeletons and empty states. Per-user permissions: set `currentUser` and stamp `entry.owner` to make other users' entries read-only. Data is a plain `FileManagerEntry[]` (uncontrolled) or a reactive getter (controlled); every mutation emits onEntriesChange plus a specific callback so a backend adapter can be layered on later.",
  demos: [
    { id: "workspace", label: "File workspace", code: demoCode },
    { id: "ownership", label: "Ownership permissions", code: ownershipDemoCode },
  ],
  usage: `<FileManager({
  entries,              // FileManagerEntry[] or () => FileManagerEntry[]
  currentUser?,         // user id; entries owned by others become read-only
  isAdmin?,             // admin manages everything and empties the trash
  initialFolderId?,     // folder id or null for the root
  folderId?,            // controlled current folder
  onFolderChange?,
  onEntriesChange?,
  layout?,              // "grid" | "list"
  onLayoutChange?,
  loading?,
  title?,
  fill?,
  onRefresh?, onOpen?, onUpload?, onCreateFolder?, onRename?,
  onDelete?, onRestore?, onMove?, onFavoriteChange?, onDownload?,
}) />`,
  content: {
    type: "—",
    description:
      "FileManager renders its own sidebar, topbar, toolbar, listing, preview panel, dialogs and drawers. Supply folders and files through the `entries` prop.",
  },
  props: [
    {
      name: "entries",
      type: "FileManagerEntry[] | (() => FileManagerEntry[])",
      description:
        "Folders and files. A plain array seeds internal state (local edits are kept); a getter makes it controlled and expects the host to update it from the callbacks.",
      of: [
        { name: "id", type: "string", description: "Stable unique id." },
        { name: "name", type: "string", description: "File or folder name." },
        { name: "kind", type: '"folder" | "file"', description: "Entry kind." },
        { name: "parentId", type: "string | null", description: "Containing folder id; null/undefined means the root." },
        { name: "size", type: "number", description: "Size in bytes (files)." },
        { name: "mime", type: "string", description: "MIME type used for icons and preview selection." },
        { name: "modifiedAt", type: "Date | string | number", description: "Last modification date." },
        { name: "url", type: "string", description: "Download/open URL (object URLs work)." },
        { name: "previewUrl", type: "string", description: "Thumbnail or image preview URL." },
        { name: "content", type: "string", description: "Inline text, Markdown or HTML content for the preview panel." },
        { name: "readOnly", type: "boolean", description: "Hard flag: disables rename, delete and move for the entry." },
        { name: "owner", type: "string", description: "Owner user id. With `currentUser`, entries owned by other users become read-only; entries without an owner stay manageable." },
        { name: "favorite", type: "boolean", description: "Shows the entry under Favorites." },
        { name: "trashed", type: "boolean", description: "Shows the entry under Trash." },
        { name: "shared", type: "boolean", description: "Shows a shared indicator." },
        { name: "meta", type: "Record<string, unknown>", description: "Free-form metadata for host callbacks." },
      ],
    },
    { name: "initialFolderId", type: "string | null", default: "null", description: "Folder opened initially (null for the root)." },
    { name: "currentUser", type: "string | (() => string)", description: "Current user id. When set, entries whose `owner` differs are read-only (rename, trash, move and drag disabled); entries without an owner stay manageable. Locally created entries (upload, new folder) are stamped with this owner." },
    { name: "isAdmin", type: "boolean | (() => boolean)", description: "Admin role. Admins manage every entry (ownership is bypassed; `readOnly` entries stay read-only) and are the only ones who can empty the trash when `currentUser` is set." },
    { name: "folderId", type: "string | null | (() => string | null)", description: "Controlled current folder id." },
    { name: "layout", type: '"grid" | "list" | (() => ...)', default: '"grid"', description: "Controlled or initial view layout." },
    { name: "loading", type: "boolean | (() => boolean)", default: "false", description: "Shows skeleton tiles/rows instead of the listing." },
    { name: "title", type: "string", default: 'i18n "Files"', description: "Root label in the sidebar, breadcrumb and mobile drawer." },
    { name: "fill", type: "boolean", default: "true", description: "Fill the container height; false uses the default 42rem height." },
    { name: "class", type: "string", description: "Extra classes on the root `.ig-file-manager`." },
  ],
  events: [
    { name: "onFolderChange", type: "(folderId: string | null) => void", description: "Called when the current folder changes." },
    { name: "onEntriesChange", type: "(entries: FileManagerEntry[]) => void", description: "Called with the full entries array after any local mutation (favorite, rename, move, upload, trash, restore, delete)." },
    { name: "onLayoutChange", type: '(layout: "grid" | "list") => void', description: "Called when the grid/list toggle changes." },
    { name: "onRefresh", type: "() => void", description: "Shows a refresh button in the toolbar and adds Refresh to the empty-area context menu." },
    { name: "onOpen", type: "(entry: FileManagerEntry) => void", description: "Called when a file is opened (double click, Enter, context menu)." },
    { name: "onUpload", type: "(files: File[], folderId: string | null) => void", description: "Called with files chosen in the upload dialog or dropped on the listing (or onto a folder)." },
    { name: "onCreateFolder", type: "(name: string, parentId: string | null) => void", description: "Called after a folder is created." },
    { name: "onRename", type: "(entry: FileManagerEntry, name: string) => void", description: "Called after an entry is renamed." },
    { name: "onDelete", type: "(entries: FileManagerEntry[], permanent: boolean) => void", description: "Called after entries are moved to Trash (`permanent` false) or deleted forever from Trash (`permanent` true). Includes folder descendants." },
    { name: "onRestore", type: "(entries: FileManagerEntry[]) => void", description: "Called after entries are restored from Trash." },
    { name: "onMove", type: "(entries: FileManagerEntry[], targetId: string | null) => void", description: "Called when entries are dragged onto a folder." },
    { name: "onFavoriteChange", type: "(entry: FileManagerEntry, favorite: boolean) => void", description: "Called for each entry whose favorite state changes." },
    { name: "onDownload", type: "(entry: FileManagerEntry) => void", description: "Called for downloads; without it, `entry.url` triggers a browser download." },
  ],
};
