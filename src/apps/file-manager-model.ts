/** A folder or file rendered by `FileManager`. */
export interface FileManagerEntry {
  id: string;
  name: string;
  kind: "folder" | "file";
  /** Folder id containing this entry; null/undefined means the root. */
  parentId?: string | null;
  /** Size in bytes (files only). */
  size?: number;
  mime?: string;
  /** Last modification date; accepts Date, timestamp or ISO string. */
  modifiedAt?: Date | string | number;
  /** Download / open URL. Local object URLs work too. */
  url?: string;
  /** Optional thumbnail or preview image URL. */
  previewUrl?: string;
  /** Text/Markdown/HTML content for inline preview. */
  content?: string;
  /** Hard read-only flag: disables rename, trash, move and drag for the entry. */
  readOnly?: boolean;
  /** Owner user id. With `FileManager({ currentUser })`, entries owned by other users become read-only. */
  owner?: string;
  favorite?: boolean;
  trashed?: boolean;
  shared?: boolean;
  /** Optional extra metadata forwarded to `onOpen` / renderers. */
  meta?: Record<string, unknown>;
}

export type FileManagerView = "files" | "favorites" | "recent" | "trash";
export type FileManagerLayout = "grid" | "list";
export type FileManagerSortKey = "name" | "size" | "kind" | "modifiedAt";
export type FileManagerSortDirection = "asc" | "desc";

export type FileManagerKind =
  | "folder"
  | "image"
  | "audio"
  | "video"
  | "pdf"
  | "archive"
  | "code"
  | "spreadsheet"
  | "presentation"
  | "markdown"
  | "html"
  | "text"
  | "other";

const EXTENSIONS: Record<string, FileManagerKind> = {
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  avif: "image",
  bmp: "image",
  heic: "image",
  mp3: "audio",
  wav: "audio",
  ogg: "audio",
  flac: "audio",
  m4a: "audio",
  aac: "audio",
  mp4: "video",
  webm: "video",
  mov: "video",
  mkv: "video",
  avi: "video",
  pdf: "pdf",
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  tar: "archive",
  gz: "archive",
  bz2: "archive",
  xz: "archive",
  js: "code",
  mjs: "code",
  cjs: "code",
  ts: "code",
  tsx: "code",
  jsx: "code",
  json: "code",
  css: "code",
  scss: "code",
  xml: "code",
  yml: "code",
  yaml: "code",
  sh: "code",
  py: "code",
  go: "code",
  rs: "code",
  java: "code",
  c: "code",
  h: "code",
  cpp: "code",
  php: "code",
  rb: "code",
  sql: "code",
  csv: "spreadsheet",
  tsv: "spreadsheet",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  ods: "spreadsheet",
  ppt: "presentation",
  pptx: "presentation",
  odp: "presentation",
  key: "presentation",
  md: "markdown",
  markdown: "markdown",
  html: "html",
  htm: "html",
  txt: "text",
  log: "text",
  rtf: "text",
  doc: "text",
  docx: "text",
  odt: "text",
};

const MIME_PREFIXES: Array<[string, FileManagerKind]> = [
  ["image/", "image"],
  ["audio/", "audio"],
  ["video/", "video"],
  ["text/markdown", "markdown"],
  ["text/html", "html"],
  ["text/", "text"],
  ["application/pdf", "pdf"],
  ["application/zip", "archive"],
  ["application/x-rar", "archive"],
  ["application/x-7z", "archive"],
  ["application/x-tar", "archive"],
  ["application/gzip", "archive"],
  ["application/json", "code"],
  ["application/javascript", "code"],
  ["application/xml", "code"],
  ["application/vnd.ms-excel", "spreadsheet"],
  ["application/vnd.openxmlformats-officedocument.spreadsheetml", "spreadsheet"],
  ["application/vnd.oasis.opendocument.spreadsheet", "spreadsheet"],
  ["application/vnd.ms-powerpoint", "presentation"],
  ["application/vnd.openxmlformats-officedocument.presentationml", "presentation"],
  ["application/msword", "text"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml", "text"],
];

const EXT_OF = (name: string): string => {
  const base = name.trim().toLowerCase();
  const dot = base.lastIndexOf(".");
  return dot > 0 && dot < base.length - 1 ? base.slice(dot + 1) : "";
};

/** Resolve a coarse file kind from MIME type or filename extension. */
export function fileManagerKind(entry: Pick<FileManagerEntry, "kind" | "name" | "mime">): FileManagerKind {
  if (entry.kind === "folder") return "folder";
  const mime = (entry.mime ?? "").toLowerCase();
  if (mime) {
    for (const [prefix, kind] of MIME_PREFIXES) {
      if (mime.startsWith(prefix)) return kind;
    }
  }
  return EXTENSIONS[EXT_OF(entry.name)] ?? "other";
}

/** Built-in icon name used for an entry. */
export function fileManagerIcon(entry: Pick<FileManagerEntry, "kind" | "name" | "mime">): string {
  const kind = fileManagerKind(entry);
  switch (kind) {
    case "folder":
      return "folder";
    case "image":
      return "image";
    case "audio":
      return "file-audio";
    case "video":
      return "file-video";
    case "pdf":
      return "file-pdf";
    case "archive":
      return "file-archive";
    case "code":
    case "html":
      return "file-code";
    case "spreadsheet":
      return "file-spreadsheet";
    case "presentation":
      return "file-presentation";
    case "markdown":
    case "text":
      return "file-text";
    default:
      return "file";
  }
}

export const fileManagerIsTextPreview = (kind: FileManagerKind): boolean =>
  kind === "text" || kind === "code" || kind === "markdown" || kind === "html";

/** Fold families to avoid repeated allocations while filtering. */
export function fileManagerFold(value: string): string {
  return value.toLocaleLowerCase();
}

const timestampOf = (value: FileManagerEntry["modifiedAt"]): number => {
  if (value == null) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const fileManagerModifiedTime = (entry: FileManagerEntry): number =>
  timestampOf(entry.modifiedAt);

/** Root → current folder chain (empty at the root). */
export function fileManagerFolderChain(
  entries: FileManagerEntry[],
  folderId: string | null,
): FileManagerEntry[] {
  if (!folderId) return [];
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const chain: FileManagerEntry[] = [];
  const seen = new Set<string>();
  let current = byId.get(folderId);
  while (current && current.kind === "folder" && !seen.has(current.id)) {
    seen.add(current.id);
    chain.unshift(current);
    const parent = current.parentId ?? null;
    current = parent ? byId.get(parent) : undefined;
  }
  return chain;
}

/** Nested folder tree used by the sidebar `Tree`. */
export interface FileManagerFolderNode {
  id: string;
  label: string;
  children?: FileManagerFolderNode[];
}

export function fileManagerFolderTree(entries: FileManagerEntry[]): FileManagerFolderNode[] {
  const folders = entries
    .filter((entry) => entry.kind === "folder" && !entry.trashed)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
  const ids = new Set(folders.map((folder) => folder.id));
  const nodes = new Map<string, FileManagerFolderNode>();
  for (const folder of folders) nodes.set(folder.id, { id: folder.id, label: folder.name, children: [] });
  const roots: FileManagerFolderNode[] = [];
  for (const folder of folders) {
    const node = nodes.get(folder.id)!;
    const parentId = folder.parentId ?? null;
    const parent = parentId && ids.has(parentId) ? nodes.get(parentId) : undefined;
    if (parent) parent.children!.push(node);
    else roots.push(node);
  }
  const prune = (node: FileManagerFolderNode): FileManagerFolderNode => {
    if (!node.children || node.children.length === 0) {
      const { children: _children, ...leaf } = node;
      return leaf;
    }
    node.children = node.children.map(prune);
    return node;
  };
  return roots.map(prune);
}

const isDescendant = (
  entries: FileManagerEntry[],
  candidateId: string,
  ancestorId: string,
): boolean => {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  let current = byId.get(candidateId);
  const seen = new Set<string>();
  while (current) {
    const parentId = current.parentId ?? null;
    if (!parentId) return false;
    if (parentId === ancestorId) return true;
    if (seen.has(parentId)) return false;
    seen.add(parentId);
    current = byId.get(parentId);
  }
  return false;
};

export const fileManagerIsDescendant = isDescendant;

/** Ids of `ids` plus every descendant folder/file. */
export function fileManagerSubtreeIds(entries: FileManagerEntry[], ids: string[]): string[] {
  const out = new Set(ids);
  let changed = true;
  while (changed) {
    changed = false;
    for (const entry of entries) {
      const parent = entry.parentId ?? null;
      if (parent && out.has(parent) && !out.has(entry.id)) {
        out.add(entry.id);
        changed = true;
      }
    }
  }
  return [...out];
}

/**
 * True when the current user may manage the entry (rename, trash, move).
 *
 * `readOnly` always wins. Admins manage everything. Otherwise, when
 * `currentUser` is set, an entry is manageable only when it has no `owner`
 * or the owner matches. Without a current user, ownership is not enforced
 * (everything stays manageable).
 */
export function fileManagerCanManage(
  entry: Pick<FileManagerEntry, "readOnly" | "owner">,
  currentUser?: string | null,
  isAdmin?: boolean,
): boolean {
  if (entry.readOnly) return false;
  if (isAdmin) return true;
  if (!currentUser) return true;
  return entry.owner == null || entry.owner === currentUser;
}

/** True when the entries can be moved into `targetId` (folder or root null). */
export function fileManagerCanMove(
  entries: FileManagerEntry[],
  ids: string[],
  targetId: string | null,
  currentUser?: string | null,
  isAdmin?: boolean,
): boolean {
  if (ids.length === 0) return false;
  const target = targetId ? entries.find((entry) => entry.id === targetId) : null;
  if (targetId && (!target || target.kind !== "folder" || target.trashed)) return false;
  for (const id of ids) {
    const entry = entries.find((item) => item.id === id);
    if (!entry || entry.trashed || !fileManagerCanManage(entry, currentUser, isAdmin)) return false;
    const parentId = entry.parentId ?? null;
    if (parentId === targetId) return false;
    if (targetId && (id === targetId || isDescendant(entries, targetId, id))) return false;
  }
  return true;
}

/** Build a non-colliding name inside a folder (`Report (1).pdf`, …). */
export function fileManagerUniqueName(
  entries: FileManagerEntry[],
  parentId: string | null,
  desired: string,
  ignoreId?: string,
): string {
  const siblings = new Set(
    entries
      .filter((entry) => (entry.parentId ?? null) === parentId && entry.id !== ignoreId)
      .map((entry) => fileManagerFold(entry.name)),
  );
  const clean = desired.trim() || "Untitled";
  if (!siblings.has(fileManagerFold(clean))) return clean;
  const dot = clean.lastIndexOf(".");
  const hasExt = dot > 0 && dot < clean.length - 1;
  const base = hasExt ? clean.slice(0, dot) : clean;
  const ext = hasExt ? clean.slice(dot) : "";
  for (let i = 1; i < 10000; i++) {
    const candidate = `${base} (${i})${ext}`;
    if (!siblings.has(fileManagerFold(candidate))) return candidate;
  }
  return `${base} (${Date.now()})${ext}`;
}

/** Filter entries for a view, folder and search query, then sort them. */
export function fileManagerVisibleEntries(
  entries: FileManagerEntry[],
  view: FileManagerView,
  folderId: string | null,
  query: string,
  sortKey: FileManagerSortKey,
  sortDir: FileManagerSortDirection,
): FileManagerEntry[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const needle = fileManagerFold(query.trim());
  let list: FileManagerEntry[];
  if (view === "files") {
    const parent = folderId ?? null;
    list = entries.filter((entry) => !entry.trashed && (entry.parentId ?? null) === parent);
  } else if (view === "favorites") {
    list = entries.filter((entry) => !entry.trashed && entry.favorite);
  } else if (view === "recent") {
    list = entries.filter((entry) => !entry.trashed && entry.kind === "file");
  } else {
    list = entries.filter((entry) => {
      if (!entry.trashed) return false;
      const parentId = entry.parentId ?? null;
      const parent = parentId ? byId.get(parentId) : undefined;
      return !parent?.trashed;
    });
  }
  if (needle) {
    list = list.filter((entry) => fileManagerFold(entry.name).includes(needle));
  }
  const dir = sortDir === "desc" ? -1 : 1;
  list.sort((a, b) => {
    const aFolder = a.kind === "folder";
    const bFolder = b.kind === "folder";
    if (aFolder !== bFolder) return aFolder ? -1 : 1;
    let result = 0;
    if (sortKey === "name") {
      result = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
    } else if (sortKey === "size") {
      result = (a.size ?? 0) - (b.size ?? 0);
    } else if (sortKey === "kind") {
      result = fileManagerKind(a).localeCompare(fileManagerKind(b)) || a.name.localeCompare(b.name);
    } else {
      result = timestampOf(a.modifiedAt) - timestampOf(b.modifiedAt);
    }
    return result * dir;
  });
  return list;
}
