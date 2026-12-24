import { h, signal } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import { useStateValue } from "../core/state.ts";
import { formatFileSize } from "../core/format.ts";
import { locale, t } from "../lang/index.ts";
import { formatDate } from "../lang/format.ts";
import { Aura } from "../components/aura.ts";
import { Breadcrumb } from "../components/breadcrumb.ts";
import type { BreadcrumbItem } from "../components/breadcrumb.ts";
import { Button } from "../components/button.ts";
import { Checkbox } from "../components/checkbox.ts";
import { ContextMenu } from "../components/context-menu.ts";
import { Dialog } from "../components/dialog.ts";
import { Drawer } from "../components/sheet.ts";
import { DropdownMenu } from "../components/dropdown-menu.ts";
import { Empty } from "../components/empty.ts";
import { FileUpload } from "../components/file-upload.ts";
import { HtmlContent } from "../components/html-content.ts";
import { Icon } from "../components/icon.ts";
import { Input } from "../components/input.ts";
import { Markdown } from "../components/markdown.ts";
import { Skeleton } from "../components/misc.ts";
import { Resizable } from "../components/resizable.ts";
import { Select } from "../components/select.ts";
import { toast } from "../components/toast.ts";
import { ToggleGroup } from "../components/toggle-group.ts";
import { Toolbar } from "../components/toolbar.ts";
import { Tree } from "../components/tree.ts";
import type { TreeItem } from "../components/tree.ts";
import { Viewer } from "../components/viewer.ts";
import "./file-manager-lang.ts";
import {
  fileManagerCanManage,
  fileManagerCanMove,
  fileManagerFolderChain,
  fileManagerFolderTree,
  fileManagerIcon,
  fileManagerIsTextPreview,
  fileManagerKind,
  fileManagerSubtreeIds,
  fileManagerUniqueName,
  fileManagerVisibleEntries,
} from "./file-manager-model.ts";
import type {
  FileManagerEntry,
  FileManagerFolderNode,
  FileManagerKind,
  FileManagerLayout,
  FileManagerSortDirection,
  FileManagerSortKey,
  FileManagerView,
} from "./file-manager-model.ts";
import type { MenuEntry } from "../components/menu.ts";

export type {
  FileManagerEntry,
  FileManagerKind,
  FileManagerLayout,
  FileManagerSortDirection,
  FileManagerSortKey,
  FileManagerView,
} from "./file-manager-model.ts";

export interface FileManagerProps {
  /** Folders and files. A plain array seeds internal state; a getter makes it controlled. */
  entries: PropValue<FileManagerEntry[]>;
  /**
   * Current user id. When set, entries whose `owner` differs become read-only
   * (rename, trash, move and drag are disabled for them). Entries without an
   * owner and `readOnly: false` entries stay manageable by anyone.
   */
  currentUser?: PropValue<string>;
  /**
   * True when the current user is an administrator. Admins manage every
   * entry (ownership is bypassed) and are the only ones who can empty the
   * trash when `currentUser` is set. `readOnly` entries stay read-only.
   */
  isAdmin?: PropValue<boolean>;
  /** Initial folder id (null/undefined for the root). */
  initialFolderId?: string | null;
  /** Controlled current folder id. */
  folderId?: PropValue<string | null>;
  onFolderChange?: (folderId: string | null) => void;
  /** Emitted after any local mutation (create, rename, move, delete, upload, favorite). */
  onEntriesChange?: (entries: FileManagerEntry[]) => void;
  layout?: PropValue<FileManagerLayout>;
  onLayoutChange?: (layout: FileManagerLayout) => void;
  loading?: PropValue<boolean>;
  title?: string;
  /** Fill the container height (default true) or use the default 42rem height. */
  fill?: boolean;
  onRefresh?: () => void;
  onOpen?: (entry: FileManagerEntry) => void;
  onUpload?: (files: File[], folderId: string | null) => void;
  onCreateFolder?: (name: string, parentId: string | null) => void;
  onRename?: (entry: FileManagerEntry, name: string) => void;
  onDelete?: (entries: FileManagerEntry[], permanent: boolean) => void;
  onRestore?: (entries: FileManagerEntry[]) => void;
  onMove?: (entries: FileManagerEntry[], targetId: string | null) => void;
  onFavoriteChange?: (entry: FileManagerEntry, favorite: boolean) => void;
  onDownload?: (entry: FileManagerEntry) => void;
  /** Permanently delete everything currently in the trash. */
  onEmptyTrash?: () => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const L = (key: string, vars?: Record<string, string | number>): string =>
  t(key.startsWith("ig.") ? key : `ig.fileManager.${key}`, vars)();

const VIEW_META: Record<FileManagerView, { icon: string; label: string }> = {
  files: { icon: "folder", label: "ig.fileManager.files" },
  favorites: { icon: "star", label: "ig.fileManager.favorites" },
  recent: { icon: "clock", label: "ig.fileManager.recent" },
  trash: { icon: "trash-2", label: "ig.fileManager.trash" },
};

const KIND_LABEL: Record<FileManagerKind, string> = {
  folder: "ig.fileManager.folderType",
  image: "ig.fileManager.imageType",
  audio: "ig.fileManager.audioType",
  video: "ig.fileManager.videoType",
  pdf: "ig.fileManager.pdfType",
  archive: "ig.fileManager.archiveType",
  code: "ig.fileManager.codeType",
  spreadsheet: "ig.fileManager.spreadsheetType",
  presentation: "ig.fileManager.presentationType",
  markdown: "ig.fileManager.markdownType",
  html: "ig.fileManager.htmlType",
  text: "ig.fileManager.textType",
  other: "ig.fileManager.otherType",
};

let entryCounter = 0;
const nextEntryId = (): string =>
  `fm-${Date.now().toString(36)}-${(++entryCounter).toString(36)}`;

const kindLabel = (entry: FileManagerEntry): string =>
  L(KIND_LABEL[fileManagerKind(entry)] ?? KIND_LABEL.other);

const isNarrowViewport = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(max-width: 900px)").matches;

/**
 * FileManager — Nextcloud-style file browser composed from existing ignaui
 * components (`Resizable`, `Tree`, `Breadcrumb`, `Toolbar`, `ContextMenu`,
 * `DropdownMenu`, `Dialog`, `Drawer`, `FileUpload`, `Viewer`, `Markdown`,
 * `HtmlContent`, `Empty`, `Skeleton`).
 *
 *   FileManager({
 *     entries,
 *     onEntriesChange: setEntries,
 *     initialFolderId: null,
 *     fill: true,
 *   })
 */
export function FileManager(props: FileManagerProps): Element {
  const {
    entries,
    currentUser,
    isAdmin,
    initialFolderId = null,
    folderId,
    onFolderChange,
    onEntriesChange,
    layout,
    onLayoutChange,
    loading,
    title,
    fill = true,
    onRefresh,
    onOpen,
    onUpload,
    onCreateFolder,
    onRename,
    onDelete,
    onRestore,
    onMove,
    onFavoriteChange,
    onDownload,
    onEmptyTrash,
    class: cls,
    ...rest
  } = props;

  const entriesState = useStateValue<FileManagerEntry[]>(entries, [], onEntriesChange);
  const folderState = useStateValue<string | null>(folderId, initialFolderId, onFolderChange);
  const layoutState = useStateValue<FileManagerLayout>(layout, "grid", onLayoutChange);
  const view = signal<FileManagerView>("files");
  const search = signal("");
  const sortKey = signal<FileManagerSortKey>("name");
  const sortDir = signal<FileManagerSortDirection>("asc");
  const selectedIds = signal<string[]>([]);
  const anchorId = signal<string | null>(null);
  const renamingId = signal<string | null>(null);
  const renameValue = signal("");
  const newFolderOpen = signal(false);
  const emptyTrashOpen = signal(false);
  const renameDialogOpen = signal(false);
  const renameDialogTarget = signal<FileManagerEntry | null>(null);
  const renameDialogName = signal("");
  const treeContextId = signal<string | null>(null);
  const newFolderName = signal("");
  const uploadOpen = signal(false);
  const deleteOpen = signal(false);
  const deleteTargets = signal<FileManagerEntry[]>([]);
  const previewId = signal<string | null>(null);
  const previewDrawerOpen = signal(false);
  const navOpen = signal(false);
  const viewerOpen = signal(false);
  const viewerIndex = signal(0);
  const dropOver = signal(false);
  const dropTargetId = signal<string | null>(null);
  const draggingIds = signal<string[]>([]);
  const contextTargetId = signal<string | null>(null);
  let dragDepth = 0;

  const initialHistory: Array<{ view: FileManagerView; folderId: string | null }> = [
    { view: "files", folderId: initialFolderId ?? null },
  ];
  const navHistory = signal(initialHistory);
  const historyIndex = signal(0);

  const getEntries = (): FileManagerEntry[] => entriesState.read() ?? [];
  const titleText = (): string => title ?? L("title");
  const isLoading = (): boolean => Boolean(readProp(loading));
  const currentView = (): FileManagerView => view();
  const currentFolder = (): string | null => folderState.read() ?? null;

  /** Current user id (static or reactive); null when the host does not track users. */
  const currentUserId = (): string | null => {
    const value = readProp(currentUser);
    return typeof value === "string" && value ? value : null;
  };

  /** True when the current user is an administrator (bypasses ownership). */
  const isAdminUser = (): boolean => Boolean(readProp(isAdmin));

  /** True when the current user may rename, trash, move or drag the entry. */
  const canManage = (entry: FileManagerEntry): boolean =>
    fileManagerCanManage(entry, currentUserId(), isAdminUser());

  const folderChain = (): FileManagerEntry[] =>
    fileManagerFolderChain(getEntries(), currentFolder());

  const initialExpanded = getEntries()
    .filter((entry) => entry.kind === "folder" && !entry.trashed && !(entry.parentId ?? null))
    .map((entry) => entry.id);
  const expanded = signal<string[]>(initialExpanded);

  const effectiveSort = (): { key: FileManagerSortKey; dir: FileManagerSortDirection } => {
    if (view() === "recent" && sortKey() === "name") {
      return { key: "modifiedAt", dir: "desc" };
    }
    return { key: sortKey(), dir: sortDir() };
  };

  const visible = (): FileManagerEntry[] => {
    const sort = effectiveSort();
    return fileManagerVisibleEntries(
      getEntries(),
      view(),
      currentFolder(),
      search(),
      sort.key,
      sort.dir,
    );
  };

  const selectedEntries = (): FileManagerEntry[] => {
    const ids = new Set(selectedIds());
    return getEntries().filter((entry) => ids.has(entry.id));
  };

  const previewEntry = (): FileManagerEntry | null => {
    const id = previewId();
    if (!id) return null;
    return getEntries().find((entry) => entry.id === id && !entry.trashed) ?? null;
  };

  const imageEntries = (): FileManagerEntry[] =>
    getEntries().filter(
      (entry) =>
        !entry.trashed &&
        entry.kind === "file" &&
        fileManagerKind(entry) === "image" &&
        Boolean(entry.previewUrl ?? entry.url),
    );

  const childCount = (folderId: string): number =>
    getEntries().filter((entry) => !entry.trashed && (entry.parentId ?? null) === folderId).length;

  const trashCount = (): number => {
    const byId = new Map(getEntries().map((entry) => [entry.id, entry]));
    return getEntries().filter((entry) => {
      if (!entry.trashed) return false;
      const parent = entry.parentId ? byId.get(entry.parentId) : undefined;
      return !parent?.trashed;
    }).length;
  };

  const favoriteCount = (): number =>
    getEntries().filter((entry) => !entry.trashed && entry.favorite).length;

  const recentCount = (): number =>
    getEntries().filter((entry) => !entry.trashed && entry.kind === "file").length;

  /* ------------------------------ selection ------------------------------ */

  const clearSelection = (): void => {
    selectedIds([]);
    anchorId(null);
  };

  const selectOnly = (id: string): void => {
    selectedIds([id]);
    anchorId(id);
  };

  const setSelected = (id: string, checked: boolean): void => {
    const set = new Set(selectedIds());
    if (checked) set.add(id);
    else set.delete(id);
    selectedIds([...set]);
    anchorId(id);
  };

  const toggleSelected = (id: string): void => setSelected(id, !selectedIds().includes(id));

  const selectAllVisible = (): void => {
    const list = visible();
    selectedIds(list.map((entry) => entry.id));
    anchorId(list.length ? list[0]!.id : null);
  };

  /* ------------------------------ navigation ----------------------------- */

  const rememberFolder = (folderId: string | null): void => {
    if (!folderId) return;
    const chain = fileManagerFolderChain(getEntries(), folderId);
    const ids = chain.map((entry) => entry.id).filter((id) => !expanded().includes(id));
    if (ids.length) expanded([...expanded(), ...ids]);
  };

  const pushHistory = (nextView: FileManagerView, nextFolder: string | null): void => {
    const list = navHistory().slice(0, historyIndex() + 1);
    list.push({ view: nextView, folderId: nextFolder });
    navHistory(list);
    historyIndex(list.length - 1);
  };

  const navigate = (
    nextView: FileManagerView,
    nextFolder: string | null,
    push = true,
  ): void => {
    view(nextView);
    if (nextFolder !== currentFolder()) folderState.write(nextFolder);
    if (nextFolder) rememberFolder(nextFolder);
    clearSelection();
    renamingId(null);
    previewId(null);
    if (push) pushHistory(nextView, nextFolder);
    navOpen(false);
  };

  const goFolder = (id: string | null): void => navigate("files", id);
  const goView = (v: FileManagerView): void =>
    navigate(v, currentFolder());

  const goBack = (): void => {
    if (historyIndex() <= 0) return;
    const idx = historyIndex() - 1;
    const target = navHistory()[idx]!;
    historyIndex(idx);
    view(target.view);
    if (target.folderId !== currentFolder()) folderState.write(target.folderId);
    clearSelection();
    renamingId(null);
    previewId(null);
  };

  const goForward = (): void => {
    const list = navHistory();
    if (historyIndex() >= list.length - 1) return;
    const idx = historyIndex() + 1;
    const target = list[idx]!;
    historyIndex(idx);
    view(target.view);
    if (target.folderId !== currentFolder()) folderState.write(target.folderId);
    clearSelection();
    renamingId(null);
    previewId(null);
  };

  const goUp = (): void => {
    if (view() !== "files") return;
    const current = currentFolder();
    if (!current) return;
    const folder = getEntries().find((entry) => entry.id === current);
    goFolder(folder?.parentId ?? null);
  };

  /* ------------------------------ preview -------------------------------- */

  const openViewer = (entry: FileManagerEntry): void => {
    const list = imageEntries();
    const idx = list.findIndex((item) => item.id === entry.id);
    if (idx < 0) return;
    viewerIndex(idx);
    viewerOpen(true);
  };

  const openPreview = (entry: FileManagerEntry, forDrawer = false): void => {
    if (entry.kind !== "file" || entry.trashed) return;
    previewId(entry.id);
    if (forDrawer && isNarrowViewport()) previewDrawerOpen(true);
  };

  const openEntry = (entry: FileManagerEntry): void => {
    if (entry.trashed) return;
    if (entry.kind === "folder") {
      goFolder(entry.id);
      return;
    }
    previewId(entry.id);
    if (isNarrowViewport()) previewDrawerOpen(true);
    if (fileManagerKind(entry) === "image" && (entry.previewUrl ?? entry.url)) {
      openViewer(entry);
    }
    onOpen?.(entry);
  };

  const handleEntryClick = (entry: FileManagerEntry, event: MouseEvent): void => {
    if (event.shiftKey && anchorId()) {
      const list = visible();
      const fromId = anchorId()!;
      const a = list.findIndex((item) => item.id === fromId);
      const b = list.findIndex((item) => item.id === entry.id);
      if (a >= 0 && b >= 0) {
        const [from, to] = a <= b ? [a, b] : [b, a];
        selectedIds(list.slice(from, to + 1).map((item) => item.id));
        return;
      }
    }
    if (event.metaKey || event.ctrlKey) {
      toggleSelected(entry.id);
      return;
    }
    selectOnly(entry.id);
    if (entry.kind === "file" && !entry.trashed) {
      previewId(entry.id);
    }
  };

  /* ------------------------------ mutations ------------------------------ */

  const downloadEntry = (entry: FileManagerEntry): void => {
    if (entry.kind !== "file") return;
    if (onDownload) {
      onDownload(entry);
      return;
    }
    if (entry.url && typeof document !== "undefined") {
      const anchor = document.createElement("a");
      anchor.href = entry.url;
      anchor.download = entry.name;
      anchor.rel = "noopener";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
    }
  };

  const toggleFavorite = (targets: FileManagerEntry[]): void => {
    if (targets.length === 0) return;
    const nextFavorite = !targets.every((entry) => entry.favorite);
    const ids = new Set(targets.map((entry) => entry.id));
    entriesState.write(
      getEntries().map((entry) =>
        ids.has(entry.id) ? { ...entry, favorite: nextFavorite } : entry,
      ),
    );
    for (const entry of targets) onFavoriteChange?.(entry, nextFavorite);
  };

  const applyRename = (entry: FileManagerEntry, rawInput: string): boolean => {
    const raw = rawInput.trim();
    if (!raw || raw === entry.name) return false;
    const name = fileManagerUniqueName(
      getEntries(),
      entry.parentId ?? null,
      raw,
      entry.id,
    );
    if (name === entry.name) return false;
    entriesState.write(
      getEntries().map((item) =>
        item.id === entry.id ? { ...item, name, modifiedAt: new Date() } : item,
      ),
    );
    onRename?.(entry, name);
    toast(L("renamed"));
    return true;
  };

  const commitRename = (entry: FileManagerEntry): void => {
    if (renamingId() !== entry.id) return;
    const raw = renameValue();
    renamingId(null);
    renameValue("");
    applyRename(entry, raw);
  };

  const startRename = (entry: FileManagerEntry): void => {
    if (!canManage(entry) || entry.trashed) return;
    renamingId(entry.id);
    renameValue(entry.name);
  };

  const openRenameDialog = (entry: FileManagerEntry): void => {
    if (!canManage(entry) || entry.trashed) return;
    renameDialogTarget(entry);
    renameDialogName(entry.name);
    renameDialogOpen(true);
  };

  const closeRenameDialog = (): void => {
    renameDialogOpen(false);
    renameDialogTarget(null);
    renameDialogName("");
  };

  const confirmRenameDialog = (): void => {
    const target = renameDialogTarget();
    if (!target) {
      closeRenameDialog();
      return;
    }
    applyRename(target, renameDialogName());
    closeRenameDialog();
  };

  const cancelRename = (): void => {
    renamingId(null);
    renameValue("");
  };

  const openNewFolderDialog = (): void => {
    newFolderName(fileManagerUniqueName(getEntries(), currentFolder(), L("newFolder")));
    newFolderOpen(true);
  };

  const createFolder = (): void => {
    const raw = newFolderName().trim();
    if (!raw) return;
    const parent = currentFolder();
    const name = fileManagerUniqueName(getEntries(), parent, raw);
    const entry: FileManagerEntry = {
      id: nextEntryId(),
      name,
      kind: "folder",
      parentId: parent,
      modifiedAt: new Date(),
      owner: currentUserId() ?? undefined,
    };
    entriesState.write([...getEntries(), entry]);
    if (parent && !expanded().includes(parent)) expanded([...expanded(), parent]);
    onCreateFolder?.(name, parent);
    toast(L("folderCreated"));
    newFolderOpen(false);
    newFolderName("");
  };

  const addEntriesFromFiles = (files: File[], parentId: string | null): void => {
    if (files.length === 0) return;
    const parent = parentId
      ? getEntries().find((entry) => entry.id === parentId && entry.kind === "folder" && !entry.trashed)
      : null;
    if (parentId && !parent) return;
    const now = new Date();
    let next = [...getEntries()];
    const added: FileManagerEntry[] = [];
    for (const file of files) {
      const name = fileManagerUniqueName(next, parentId, file.name);
      const kind = fileManagerKind({ kind: "file", name, mime: file.type });
      const url =
        typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(file)
          : undefined;
      const entry: FileManagerEntry = {
        id: nextEntryId(),
        name,
        kind: "file",
        parentId,
        size: file.size,
        mime: file.type || undefined,
        modifiedAt: now,
        url,
        previewUrl: kind === "image" ? url : undefined,
        owner: currentUserId() ?? undefined,
      };
      added.push(entry);
      next = [...next, entry];
      if (
        fileManagerIsTextPreview(kind) &&
        file.size <= 256 * 1024 &&
        typeof file.text === "function"
      ) {
        void file
          .text()
          .then((content) => {
            if (!getEntries().some((item) => item.id === entry.id)) return;
            entriesState.write(
              getEntries().map((item) =>
                item.id === entry.id ? { ...item, content } : item,
              ),
            );
          })
          .catch(() => {});
      }
    }
    entriesState.write(next);
    onUpload?.(files, parentId);
    toast(L("uploaded", { count: files.length }));
    uploadOpen(false);
  };

  const restoreEntries = (targets: FileManagerEntry[]): void => {
    if (targets.length === 0) return;
    if (targets.some((entry) => !canManage(entry))) return;
    const ids = new Set(fileManagerSubtreeIds(getEntries(), targets.map((entry) => entry.id)));
    const restored = getEntries()
      .filter((entry) => ids.has(entry.id))
      .map((entry) => ({ ...entry, trashed: false }));
    entriesState.write(
      getEntries().map((entry) =>
        ids.has(entry.id) ? { ...entry, trashed: false } : entry,
      ),
    );
    onRestore?.(restored);
    toast(L("restored"));
    clearSelection();
  };

  const requestDelete = (targets: FileManagerEntry[]): void => {
    if (targets.length === 0) return;
    if (targets.some((entry) => !canManage(entry))) return;
    deleteTargets(targets);
    deleteOpen(true);
  };

  const pendingDeleteIds = (): string[] =>
    fileManagerSubtreeIds(
      getEntries(),
      deleteTargets().map((entry) => entry.id),
    );

  const confirmDelete = (): void => {
    const permanent = view() === "trash";
    const ids = new Set(pendingDeleteIds());
    if (ids.size === 0) {
      deleteOpen(false);
      return;
    }
    const affected = getEntries().filter((entry) => ids.has(entry.id));
    if (permanent) {
      entriesState.write(getEntries().filter((entry) => !ids.has(entry.id)));
      toast(L("deleted"));
    } else {
      entriesState.write(
        getEntries().map((entry) =>
          ids.has(entry.id)
            ? { ...entry, trashed: true, favorite: false }
            : entry,
        ),
      );
      toast(L("trashDone"));
    }
    onDelete?.(affected, permanent);
    if (previewId() && ids.has(previewId()!)) previewId(null);
    clearSelection();
    deleteOpen(false);
  };

  const moveEntries = (ids: string[], targetId: string | null): void => {
    if (!fileManagerCanMove(getEntries(), ids, targetId, currentUserId(), isAdminUser())) return;
    const movedIds = new Set(ids);
    const moved = getEntries()
      .filter((entry) => movedIds.has(entry.id))
      .map((entry) => ({ ...entry, parentId: targetId, modifiedAt: new Date() }));
    entriesState.write(
      getEntries().map((entry) =>
        movedIds.has(entry.id)
          ? { ...entry, parentId: targetId, modifiedAt: new Date() }
          : entry,
      ),
    );
    onMove?.(moved, targetId);
    toast(L("moved"));
    clearSelection();
    draggingIds([]);
    dropTargetId(null);
  };

  /* ------------------------------ menu ----------------------------------- */

  const contextTargets = (entry: FileManagerEntry): FileManagerEntry[] =>
    selectedIds().includes(entry.id) ? selectedEntries() : [entry];

  const itemMenuEntries = (entry: FileManagerEntry): MenuEntry[] => {
    const targets = contextTargets(entry);
    const single = targets.length === 1;
    const items: MenuEntry[] = [];
    if (!entry.trashed) {
      if (entry.kind === "folder") {
        items.push({ label: t("ig.fileManager.open"), onSelect: () => openEntry(entry) });
      } else {
        items.push({ label: t("ig.fileManager.preview"), onSelect: () => openEntry(entry) });
        if (entry.previewUrl ?? entry.url) {
          items.push({ label: t("ig.fileManager.open"), onSelect: () => openEntry(entry) });
        }
      }
      if (entry.kind === "file" && (entry.url || onDownload)) {
        items.push({
          label: t("ig.fileManager.download"),
          onSelect: () => targets.filter((target) => target.kind === "file").forEach(downloadEntry),
        });
      }
      items.push("-");
      if (single && canManage(entry)) {
        items.push({
          label: t("ig.fileManager.rename"),
          shortcut: "F2",
          onSelect: () => startRename(entry),
        });
      }
      const allFavorite = targets.every((target) => target.favorite);
      items.push({
        label: allFavorite
          ? t("ig.fileManager.removeFavorite")
          : t("ig.fileManager.addFavorite"),
        onSelect: () => toggleFavorite(targets),
      });
      items.push("-");
      items.push({
        label: t("ig.fileManager.delete"),
        shortcut: "Del",
        disabled: targets.some((target) => !canManage(target)),
        onSelect: () => requestDelete(targets),
      });
    } else {
      const manageable = targets.every((target) => canManage(target));
      items.push({
        label: t("ig.fileManager.restore"),
        disabled: !manageable,
        onSelect: () => restoreEntries(targets),
      });
      items.push({
        label: t("ig.fileManager.deletePermanent"),
        disabled: !manageable,
        onSelect: () => requestDelete(targets),
      });
    }
    return items;
  };

  const contextMenuEntries = (): MenuEntry[] => {
    const id = contextTargetId();
    const entry = id ? getEntries().find((item) => item.id === id) : undefined;
    if (entry) return itemMenuEntries(entry);
    const items: MenuEntry[] = [];
    if (view() === "files") {
      items.push({ label: t("ig.fileManager.newFolder"), onSelect: openNewFolderDialog });
      items.push({ label: t("ig.fileManager.upload"), onSelect: () => uploadOpen(true) });
    }
    items.push({ label: t("ig.fileManager.selectAll"), onSelect: selectAllVisible });
    if (onRefresh) {
      items.push({ label: t("ig.fileManager.refresh"), onSelect: () => onRefresh() });
    }
    return items;
  };

  /* ------------------------------ icons / bits --------------------------- */

  const iconFor = (entry: FileManagerEntry, size = 20): Element =>
    Icon({ name: fileManagerIcon(entry), size, class: "ig-file-manager-kind-icon" });

  const kindBadge = (entry: FileManagerEntry): Element =>
    h("span", {
      class: "ig-file-manager-kind",
      "data-kind": fileManagerKind(entry),
    }, iconFor(entry, 20));

  const favoriteButton = (entry: FileManagerEntry): Element =>
    Button({
      variant: "ghost",
      size: "icon",
      class: () => cn(
        "ig-file-manager-icon-btn ig-file-manager-favorite-btn",
        Boolean(entry.favorite) && "is-active",
      ),
      "aria-label": entry.favorite
        ? t("ig.fileManager.removeFavorite")
        : t("ig.fileManager.addFavorite"),
      "aria-pressed": () => String(Boolean(entry.favorite)),
      onclick: (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite([entry]);
      },
      ondblclick: (event: MouseEvent) => event.stopPropagation(),
    }, Icon({ name: "star", size: 15 }));

  const moreButton = (entry: FileManagerEntry): Element =>
    DropdownMenu({
      trigger: Button({
        variant: "ghost",
        size: "icon",
        class: "ig-file-manager-icon-btn",
        "aria-label": t("ig.moreOptions"),
        onclick: (event: MouseEvent) => event.stopPropagation(),
        ondblclick: (event: MouseEvent) => event.stopPropagation(),
      }, Icon({ name: "more-vertical", size: 16 })),
      items: itemMenuEntries(entry),
      size: "sm",
      align: "end",
    });

  const selectBox = (entry: FileManagerEntry): Element =>
    h(
      "span",
      {
        class: "ig-file-manager-check",
        onclick: (event: MouseEvent) => event.stopPropagation(),
        ondblclick: (event: MouseEvent) => event.stopPropagation(),
      },
      Checkbox({
        size: "sm",
        checked: () => selectedIds().includes(entry.id),
        onCheckedChange: (checked: boolean) => setSelected(entry.id, checked),
        "aria-label": t("ig.fileManager.selectItem", { name: entry.name }),
      }),
    );

  const inlineRenameInput = (entry: FileManagerEntry): Element => {
    const input = Input({
      type: "text",
      size: "sm",
      class: "ig-file-manager-rename-input",
      value: () => renameValue(),
      oninput: (event: Event) => renameValue((event.target as HTMLInputElement).value),
      onkeydown: (event: KeyboardEvent) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          event.preventDefault();
          commitRename(entry);
        } else if (event.key === "Escape") {
          event.preventDefault();
          cancelRename();
        }
      },
      onblur: () => commitRename(entry),
      onclick: (event: MouseEvent) => event.stopPropagation(),
      ondblclick: (event: MouseEvent) => event.stopPropagation(),
    }) as HTMLInputElement;
    queueMicrotask(() => {
      if (renamingId() === entry.id) {
        input.focus?.();
        input.select?.();
      }
    });
    return input;
  };

  const nameView = (entry: FileManagerEntry): Child => {
    if (renamingId() === entry.id) return inlineRenameInput(entry);
    return h("span", { class: "ig-file-manager-name", title: entry.name }, entry.name);
  };

  const metaFor = (entry: FileManagerEntry): string => {
    if (entry.kind === "folder") {
      return L("itemsCount", { count: childCount(entry.id) });
    }
    return formatFileSize(entry.size ?? 0);
  };

  const modifiedLabel = (entry: FileManagerEntry): string => {
    if (entry.modifiedAt == null) return "—";
    const date = new Date(entry.modifiedAt);
    if (Number.isNaN(date.getTime())) return "—";
    return formatDate(date, locale(), true);
  };

  const itemHandlers = (entry: FileManagerEntry): Record<string, unknown> => {
    const isFolder = entry.kind === "folder" && !entry.trashed;
    return {
      "data-entry-id": entry.id,
      role: "listitem",
      tabindex: "0",
      draggable: canManage(entry) && !entry.trashed,
      onclick: (event: MouseEvent) => handleEntryClick(entry, event),
      ondblclick: (event: MouseEvent) => {
        event.preventDefault();
        openEntry(entry);
      },
      onkeydown: (event: KeyboardEvent) => {
        if (event.key === "Enter") {
          event.preventDefault();
          openEntry(entry);
        } else if (event.key === " ") {
          event.preventDefault();
          toggleSelected(entry.id);
        }
      },
      ondragstart: (event: DragEvent) => {
        if (!canManage(entry) || entry.trashed) {
          event.preventDefault();
          return;
        }
        const ids = selectedIds().includes(entry.id) ? selectedIds() : [entry.id];
        draggingIds(ids);
        try {
          event.dataTransfer?.setData("text/plain", ids.join(","));
          if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
        } catch {}
      },
      ondragend: () => {
        draggingIds([]);
        dropTargetId(null);
      },
      ...(isFolder
        ? {
            ondragover: (event: DragEvent) => {
              const drag = event.dataTransfer;
              const hasFiles = drag
                ? Array.from(drag.types ?? []).includes("Files")
                : false;
              if (!hasFiles) {
                const ids = draggingIds();
                if (!fileManagerCanMove(getEntries(), ids, entry.id, currentUserId(), isAdminUser())) return;
              }
              event.preventDefault();
              if (drag) drag.dropEffect = hasFiles ? "copy" : "move";
              dropTargetId(entry.id);
            },
            ondragleave: () => {
              if (dropTargetId() === entry.id) dropTargetId(null);
            },
            ondrop: (event: DragEvent) => {
              event.preventDefault();
              event.stopPropagation();
              dropTargetId(null);
              const files = Array.from(event.dataTransfer?.files ?? []);
              if (files.length) {
                addEntriesFromFiles(files, entry.id);
                return;
              }
              const ids = draggingIds();
              draggingIds([]);
              if (ids.length) moveEntries(ids, entry.id);
            },
          }
        : {}),
    };
  };

  const tile = (entry: FileManagerEntry): Element => {
    const kind = fileManagerKind(entry);
    const thumbSrc = kind === "image" ? (entry.previewUrl ?? entry.url) : undefined;
    return h(
      "div",
      {
        ...itemHandlers(entry),
        class: () => cn(
          "ig-file-manager-tile",
          selectedIds().includes(entry.id) && "is-selected",
          Boolean(entry.favorite) && "is-favorite",
          dropTargetId() === entry.id && "is-drop-target",
          draggingIds().includes(entry.id) && "is-dragging",
          entry.trashed && "is-trashed",
          !canManage(entry) && "is-readonly",
        ),
      },
      [
        h("div", { class: "ig-file-manager-tile-top" }, [
          selectBox(entry),
          h("span", { class: "ig-file-manager-tile-actions" }, [
            favoriteButton(entry),
            moreButton(entry),
          ]),
        ]),
        h(
          "div",
          {
            class: "ig-file-manager-tile-thumb",
            "data-kind": kind,
            onclick: (event: MouseEvent) => {
              if (entry.kind === "file" && thumbSrc) {
                event.stopPropagation();
                openViewer(entry);
              }
            },
          },
          thumbSrc
            ? h("img", { src: thumbSrc, alt: "", loading: "lazy" })
            : iconFor(entry, 34),
        ),
        h("div", { class: "ig-file-manager-tile-name" }, () => nameView(entry)),
        h("div", { class: "ig-file-manager-tile-meta" }, () => metaFor(entry)),
      ],
    );
  };

  const row = (entry: FileManagerEntry): Element => {
    const kind = fileManagerKind(entry);
    const thumbSrc = kind === "image" ? (entry.previewUrl ?? entry.url) : undefined;
    return h(
      "div",
      {
        ...itemHandlers(entry),
        class: () => cn(
          "ig-file-manager-row",
          selectedIds().includes(entry.id) && "is-selected",
          Boolean(entry.favorite) && "is-favorite",
          dropTargetId() === entry.id && "is-drop-target",
          draggingIds().includes(entry.id) && "is-dragging",
          entry.trashed && "is-trashed",
          !canManage(entry) && "is-readonly",
        ),
      },
      [
        selectBox(entry),
        h(
          "div",
          { class: "ig-file-manager-row-main" },
          [
            h(
              "span",
              { class: "ig-file-manager-row-thumb", "data-kind": kind },
              thumbSrc
                ? h("img", { src: thumbSrc, alt: "", loading: "lazy" })
                : iconFor(entry, 18),
            ),
            h("div", { class: "ig-file-manager-row-name" }, () => nameView(entry)),
            entry.shared ? h("span", { class: "ig-file-manager-row-badge" }, "↗") : null,
          ],
        ),
        h("div", { class: "ig-file-manager-row-size" }, () => metaFor(entry)),
        h("div", { class: "ig-file-manager-row-modified" }, () => modifiedLabel(entry)),
        h("span", { class: "ig-file-manager-row-actions" }, [
          favoriteButton(entry),
          moreButton(entry),
        ]),
      ],
    );
  };

  const sortHeaderButton = (key: FileManagerSortKey, labelKey: string, className: string): Element =>
    Button({
      variant: "ghost",
      size: "sm",
      class: cn("ig-file-manager-sort-btn", className),
      onclick: () => {
        if (sortKey() === key) sortDir(sortDir() === "asc" ? "desc" : "asc");
        else {
          sortKey(key);
          sortDir(key === "modifiedAt" ? "desc" : "asc");
        }
      },
    }, () => `${L(labelKey)}${sortKey() === key ? (sortDir() === "asc" ? " ▲" : " ▼") : ""}`);

  const listView = (list: FileManagerEntry[]): Element =>
    h("div", { class: "ig-file-manager-list", role: "list" }, [
      h("div", { class: "ig-file-manager-list-header" }, [
        Checkbox({
          size: "sm",
          class: "ig-file-manager-select-all",
          checked: () => list.length > 0 && list.every((entry) => selectedIds().includes(entry.id)),
          indeterminate: () => {
            const count = list.filter((entry) => selectedIds().includes(entry.id)).length;
            return count > 0 && count < list.length;
          },
          onCheckedChange: (checked: boolean) => {
            if (checked) selectAllVisible();
            else clearSelection();
          },
          "aria-label": t("ig.fileManager.selectAll"),
        }),
        sortHeaderButton("name", "ig.fileManager.nameColumn", "ig-file-manager-col-name"),
        sortHeaderButton("size", "ig.fileManager.sizeColumn", "ig-file-manager-col-size"),
        sortHeaderButton("modifiedAt", "ig.fileManager.modifiedColumn", "ig-file-manager-col-modified"),
        h("span", { class: "ig-file-manager-col-actions", "aria-hidden": "true" }),
      ]),
      list.map(row),
    ]);

  const gridView = (list: FileManagerEntry[]): Element =>
    h("div", { class: "ig-file-manager-grid", role: "list" }, list.map(tile));

  /* ------------------------------ empty / loading ------------------------ */

  const emptyState = (): Element => {
    const query = search().trim();
    const v = view();
    let iconName = "folder-open";
    let titleKey = "ig.fileManager.emptyFolder";
    let descKey = "ig.fileManager.emptyFolderHint";
    let showUpload = true;
    if (query) {
      iconName = "search";
      titleKey = "ig.fileManager.noResults";
      descKey = "ig.fileManager.noResultsHint";
      showUpload = false;
    } else if (v === "favorites") {
      iconName = "star";
      titleKey = "ig.fileManager.emptyFavorites";
      descKey = "ig.fileManager.emptyFavoritesHint";
      showUpload = false;
    } else if (v === "recent") {
      iconName = "clock";
      titleKey = "ig.fileManager.emptyRecent";
      descKey = "ig.fileManager.emptyRecentHint";
      showUpload = false;
    } else if (v === "trash") {
      iconName = "trash-2";
      titleKey = "ig.fileManager.emptyTrash";
      descKey = "ig.fileManager.emptyTrashHint";
      showUpload = false;
    }
    const actions: Element[] = [];
    if (showUpload) {
      actions.push(
        Button({ variant: "outline", size: "sm", onclick: () => uploadOpen(true) }, Icon({ name: "upload", size: 14 }), () => L("upload")),
        Button({ variant: "outline", size: "sm", onclick: openNewFolderDialog }, Icon({ name: "folder-plus", size: 14 }), () => L("newFolder")),
      );
    } else if (v !== "files") {
      actions.push(
        Button({ variant: "outline", size: "sm", onclick: () => navigate("files", null) }, Icon({ name: "folder", size: 14 }), () => L("files")),
      );
    }
    return Empty({
      icon: Icon({ name: iconName, size: 32 }),
      title: () => L(titleKey),
      description: () => L(descKey),
      action: actions.length ? Toolbar({ group: true }, actions) : undefined,
      variant: "outline",
      class: "ig-file-manager-empty",
    });
  };

  const loadingState = (): Element => {
    const count = 8;
    if (layoutState.read() === "list") {
      return h("div", { class: "ig-file-manager-list ig-file-manager-list-skeleton" },
        Array.from({ length: count }, () => h("div", { class: "ig-file-manager-row ig-file-manager-row-skeleton" }, [
          Skeleton({ class: "ig-file-manager-skeleton-check" }),
          Skeleton({ class: "ig-file-manager-skeleton-thumb" }),
          Skeleton({ class: "ig-file-manager-skeleton-line" }),
          Skeleton({ class: "ig-file-manager-skeleton-line ig-file-manager-skeleton-short" }),
        ])),
      );
    }
    return h("div", { class: "ig-file-manager-grid ig-file-manager-grid-skeleton" },
      Array.from({ length: count }, () => h("div", { class: "ig-file-manager-skeleton-tile" }, [
        Skeleton({ class: "ig-file-manager-skeleton-thumb-lg" }),
        Skeleton({ class: "ig-file-manager-skeleton-line" }),
        Skeleton({ class: "ig-file-manager-skeleton-line ig-file-manager-skeleton-short" }),
      ])),
    );
  };

  const viewportContent = (): Child => {
    if (isLoading()) return loadingState();
    const list = visible();
    if (list.length === 0) return emptyState();
    return layoutState.read() === "list" ? listView(list) : gridView(list);
  };

  /* ------------------------------ preview panel -------------------------- */

  const previewPanel = (entry: FileManagerEntry): Element => {
    const kind = fileManagerKind(entry);
    const src = entry.previewUrl ?? entry.url;
    const body = (): Child => {
      if (kind === "image" && src) {
        return h("img", {
          class: "ig-file-manager-preview-image",
          src,
          alt: entry.name,
          onclick: () => openViewer(entry),
        });
      }
      if (kind === "audio" && src) {
        return h("audio", { controls: true, src, class: "ig-file-manager-preview-audio" });
      }
      if (kind === "video" && src) {
        return h("video", { controls: true, src, class: "ig-file-manager-preview-video" });
      }
      if (kind === "pdf" && src) {
        return h("iframe", { src, title: entry.name, class: "ig-file-manager-preview-pdf" });
      }
      if (kind === "markdown" && entry.content != null) {
        return h("div", { class: "ig-file-manager-preview-doc" }, Markdown({ content: entry.content }));
      }
      if (kind === "html" && entry.content != null) {
        return h("div", { class: "ig-file-manager-preview-doc" }, HtmlContent({ html: entry.content }));
      }
      if (fileManagerIsTextPreview(kind) && entry.content != null) {
        return h("pre", { class: "ig-file-manager-preview-text" }, entry.content);
      }
      return Empty({
        icon: Icon({ name: fileManagerIcon(entry), size: 32 }),
        title: () => L("noPreview"),
        description: () => L("noPreviewHint"),
        variant: "outline",
        class: "ig-file-manager-preview-empty",
      });
    };
    const actions: Element[] = [];
    if (kind === "image" && src) {
      actions.push(
        Button({
          variant: "outline",
          size: "sm",
          onclick: () => openViewer(entry),
        }, Icon({ name: "eye", size: 14 }), () => L("open")),
      );
    }
    if (entry.kind === "file" && (entry.url || onDownload)) {
      actions.push(
        Button({
          variant: "outline",
          size: "sm",
          onclick: () => downloadEntry(entry),
        }, Icon({ name: "download", size: 14 }), () => L("download")),
      );
    }
    const metaRows: Array<[string, Child]> = [
      [L("ig.fileManager.sortKind"), () => kindLabel(entry)],
      [
        L("ig.fileManager.sizeColumn"),
        () => (entry.kind === "folder" ? L("ig.fileManager.folderType") : formatFileSize(entry.size ?? 0)),
      ],
      [L("ig.fileManager.modifiedColumn"), () => modifiedLabel(entry)],
    ];
    return h("div", { class: "ig-file-manager-preview-inner" }, [
      h("div", { class: "ig-file-manager-preview-head" }, [
        h("div", { class: "ig-file-manager-preview-title" }, [
          kindBadge(entry),
          h("span", { title: entry.name }, entry.name),
        ]),
        Button({
          variant: "ghost",
          size: "icon",
          class: "ig-file-manager-icon-btn",
          "aria-label": t("ig.fileManager.previewClose"),
          onclick: () => {
            previewId(null);
            previewDrawerOpen(false);
          },
        }, Icon({ name: "x", size: 16 })),
      ]),
      h("div", { class: "ig-file-manager-preview-body" }, () => body()),
      actions.length
        ? Toolbar({ class: "ig-file-manager-preview-actions" }, actions)
        : null,
      h(
        "dl",
        { class: "ig-file-manager-meta" },
        metaRows.flatMap(([label, value]) => [
          h("dt", {}, label),
          h("dd", {}, () => typeof value === "function" ? value() : value),
        ]),
      ),
    ]);
  };

  /* ------------------------------ sidebar -------------------------------- */

  const treeItems = (): TreeItem[] => {
    const mapNode = (node: FileManagerFolderNode): TreeItem => ({
      id: node.id,
      label: node.label,
      icon: () => Icon({ name: "folder", size: 15 }),
      children: node.children?.map(mapNode),
    });
    return fileManagerFolderTree(getEntries()).map(mapNode);
  };

  const locationMenuEntries = (v: FileManagerView): MenuEntry[] => {
    const items: MenuEntry[] = [
      {
        label: t("ig.fileManager.open"),
        onSelect: () => {
          if (v === "files") navigate("files", null);
          else navigate(v, currentFolder());
        },
      },
    ];
    if (v === "trash") {
      items.push({
        label: L("emptyTrashAction"),
        disabled: trashCount() === 0 || !onEmptyTrash || (currentUserId() !== null && !isAdminUser()),
        onSelect: () => emptyTrashOpen(true),
      });
    }
    if (onRefresh) {
      items.push("-");
      items.push({ label: L("refresh"), onSelect: () => onRefresh() });
    }
    return items;
  };

  const withLocationMenu = (v: FileManagerView, trigger: Element): Element =>
    ContextMenu({
      trigger,
      items: () => locationMenuEntries(v),
    });

  const treeContextEntry = (): FileManagerEntry | undefined =>
    getEntries().find((entry) => entry.id === treeContextId() && entry.kind === "folder" && !entry.trashed);

  const treeMenuEntries = (): MenuEntry[] => {
    const folder = treeContextEntry();
    if (!folder) return [];
    const items: MenuEntry[] = [
      { label: t("ig.fileManager.open"), onSelect: () => navigate("files", folder.id) },
    ];
    if (canManage(folder)) {
      items.push({ label: t("ig.fileManager.rename"), shortcut: "F2", onSelect: () => openRenameDialog(folder) });
    }
    items.push({
      label: folder.favorite ? L("removeFavorite") : L("addFavorite"),
      onSelect: () => toggleFavorite([folder]),
    });
    if (canManage(folder)) {
      items.push("-");
      items.push({ label: t("ig.fileManager.delete"), onSelect: () => requestDelete([folder]) });
    }
    return items;
  };

  const navButton = (
    v: FileManagerView,
    iconName: string,
    count?: () => number,
  ): Element =>
    withLocationMenu(
      v,
      Button({
        variant: "ghost",
        size: "sm",
        class: () => cn(
          "ig-file-manager-nav-btn",
          view() === v && "is-active",
          v === "trash" && "ig-file-manager-nav-btn--trash",
        ),
        onclick: () => {
          if (v === "files") navigate("files", null);
          else navigate(v, currentFolder());
        },
      },
      Icon({ name: iconName, size: 16 }),
      h("span", { class: "ig-file-manager-nav-label" }, () => L(VIEW_META[v].label)),
      count
        ? h("span", { class: "ig-file-manager-nav-count" }, () => {
            const value = count();
            return value > 0 ? String(value) : "";
          })
        : null),
    );

  const treeWithMenu = (): Element => {
    const wrap = h(
      "div",
      {
        class: "ig-file-manager-tree-wrap",
        oncontextmenu: (event: MouseEvent) => {
          const target = event.target as Element | null;
          const node = target?.closest?.("[data-node-id]");
          treeContextId(node?.getAttribute("data-node-id") ?? null);
        },
      },
      [
        h("div", { class: "ig-file-manager-section-label" }, () => L("folders")),
        Tree({
          items: treeItems,
          selected: () => (view() === "files" ? currentFolder() : null),
          onSelect: (id) => navigate("files", id),
          expanded: () => expanded(),
          onExpandedChange: (ids) => expanded(ids),
          searchable: true,
          searchPlaceholder: L("searchFolders"),
          empty: L("noResults"),
        }),
      ],
    );
    return ContextMenu({ trigger: wrap, items: () => treeMenuEntries() });
  };

  const sidebarBody = (): Element =>
    h("div", { class: "ig-file-manager-sidebar" }, [
      h("div", { class: "ig-file-manager-brand" }, [
        h("div", { class: "ig-file-manager-brand-title" }, () => titleText()),
      ]),
      h("div", { class: "ig-file-manager-nav" }, [
        h("div", { class: "ig-file-manager-section-label" }, () => L("locations")),
        navButton("files", "folder"),
        navButton("favorites", "star", favoriteCount),
        navButton("recent", "clock", recentCount),
        navButton("trash", "trash-2", trashCount),
      ]),
      treeWithMenu(),
    ]);

  /* ------------------------------ topbar --------------------------------- */

  const pathView = (): Element => {
    if (view() !== "files") {
      const meta = VIEW_META[view()];
      return h("div", { class: "ig-file-manager-view-title" }, [
        Icon({ name: meta.icon, size: 18 }),
        h("span", {}, () => L(meta.label)),
      ]);
    }
    const chain = folderChain();
    const items: BreadcrumbItem[] = chain.length === 0
      ? [{ label: titleText() }]
      : [
          { label: titleText(), href: "#files" },
          ...chain.map((folder, index) =>
            index === chain.length - 1
              ? { label: folder.name }
              : { label: folder.name, href: `#folder-${folder.id}` },
          ),
        ];
    return Breadcrumb({
      items,
      onNavigate: (_item, index, event) => {
        event.preventDefault();
        if (index === 0) goFolder(null);
        else {
          const target = chain[index - 1];
          if (target) goFolder(target.id);
        }
      },
    });
  };

  const sortItems = [
    { value: "name", label: L("sortName") },
    { value: "size", label: L("sortSize") },
    { value: "kind", label: L("sortKind") },
    { value: "modifiedAt", label: L("sortModified") },
  ];

  const topbar = Toolbar(
    { class: "ig-file-manager-topbar", role: "toolbar", "aria-label": () => titleText() },
    Button({
      variant: "ghost",
      size: "icon",
      class: "ig-file-manager-icon-btn ig-file-manager-menu-btn",
      "aria-label": t("ig.fileManager.menu"),
      onclick: () => navOpen(true),
    }, Icon({ name: "menu", size: 18 })),
    Toolbar({ group: true, class: "ig-file-manager-nav-tools" }, [
      Button({
        variant: "ghost",
        size: "icon",
        class: "ig-file-manager-icon-btn",
        "aria-label": t("ig.fileManager.back"),
        disabled: () => historyIndex() <= 0,
        onclick: goBack,
      }, Icon({ name: "arrow-left", size: 16 })),
      Button({
        variant: "ghost",
        size: "icon",
        class: "ig-file-manager-icon-btn",
        "aria-label": t("ig.fileManager.forward"),
        disabled: () => historyIndex() >= navHistory().length - 1,
        onclick: goForward,
      }, Icon({ name: "arrow-right", size: 16 })),
      Button({
        variant: "ghost",
        size: "icon",
        class: "ig-file-manager-icon-btn",
        "aria-label": t("ig.fileManager.up"),
        disabled: () => view() !== "files" || currentFolder() === null,
        onclick: goUp,
      }, Icon({ name: "arrow-up", size: 16 })),
    ]),
    h("div", { class: "ig-file-manager-path" }, () => pathView()),
    Input({
      type: "search",
      size: "sm",
      class: "ig-file-manager-search",
      placeholder: L("search"),
      "aria-label": L("search"),
      value: () => search(),
      oninput: (event: Event) => search((event.target as HTMLInputElement).value),
    }),
  );

  const actionsBar = Toolbar(
    { class: "ig-file-manager-actions", role: "toolbar", "aria-label": () => L("actions") },
    Button({
      variant: "default",
      size: "sm",
      class: "ig-file-manager-action-btn",
      style: () => ({ display: view() === "files" ? "" : "none" }),
      onclick: () => uploadOpen(true),
    }, Icon({ name: "upload", size: 15 }), () => L("upload")),
    Button({
      variant: "outline",
      size: "sm",
      class: "ig-file-manager-action-btn",
      style: () => ({ display: view() === "files" ? "" : "none" }),
      onclick: openNewFolderDialog,
    }, Icon({ name: "folder-plus", size: 15 }), () => L("newFolder")),
    onRefresh
      ? Button({
          variant: "ghost",
          size: "icon",
          class: "ig-file-manager-icon-btn",
          "aria-label": t("ig.fileManager.refresh"),
          onclick: () => onRefresh(),
        }, Icon({ name: "refresh-cw", size: 16 }))
      : null,
    h("span", { class: "ig-file-manager-actions-spacer" }),
    Select({
      items: sortItems,
      value: () => sortKey(),
      onValueChange: (value: string) => sortKey(value as FileManagerSortKey),
      size: "sm",
      class: "ig-file-manager-sort-select",
      "aria-label": L("sort"),
    }),
    Button({
      variant: "ghost",
      size: "icon",
      class: "ig-file-manager-icon-btn",
      "aria-label": () => L(sortDir() === "asc" ? "sortAsc" : "sortDesc"),
      onclick: () => sortDir(sortDir() === "asc" ? "desc" : "asc"),
    }, Icon({
      name: () => (sortDir() === "asc" ? "arrow-up" : "arrow-down"),
      size: 16,
    })),
    ToggleGroup({
      items: [
        { value: "grid", label: Icon({ name: "layout-grid", size: 16 }), ariaLabel: L("grid") },
        { value: "list", label: Icon({ name: "list", size: 16 }), ariaLabel: L("list") },
      ],
      value: () => layoutState.read(),
      onValueChange: (value: string) => layoutState.write(value as FileManagerLayout),
      variant: "outline",
      size: "sm",
      class: "ig-file-manager-layout-toggle",
    }),
  );

  const selectionBar = (): Element | null => {
    const targets = selectedEntries();
    if (targets.length === 0) return null;
    const single = targets.length === 1;
    const editable = targets.every((entry) => canManage(entry));
    const trash = view() === "trash";
    const buttons: Element[] = [];
    if (trash) {
      buttons.push(
        Button({
          variant: "outline",
          size: "sm",
          disabled: !editable,
          onclick: () => restoreEntries(targets),
        }, Icon({ name: "undo-2", size: 14 }), () => L("restore")),
        Button({
          variant: "error",
          size: "sm",
          disabled: !editable,
          onclick: () => requestDelete(targets),
        }, Icon({ name: "trash-2", size: 14 }), () => L("deletePermanent")),
      );
    } else {
      if (targets.some((entry) => entry.kind === "file" && (entry.url || onDownload))) {
        buttons.push(
          Button({
            variant: "ghost",
            size: "sm",
            onclick: () =>
              targets.filter((entry) => entry.kind === "file").forEach(downloadEntry),
          }, Icon({ name: "download", size: 14 }), () => L("download")),
        );
      }
      if (single && editable) {
        buttons.push(
          Button({
            variant: "ghost",
            size: "sm",
            onclick: () => startRename(targets[0]!),
          }, Icon({ name: "pencil", size: 14 }), () => L("rename")),
        );
      }
      const allFavorite = targets.every((entry) => entry.favorite);
      buttons.push(
        Button({
          variant: "ghost",
          size: "sm",
          onclick: () => toggleFavorite(targets),
        }, Icon({ name: "star", size: 14 }),
        () => (allFavorite ? L("removeFavorite") : L("addFavorite"))),
        Button({
          variant: "ghost",
          size: "sm",
          disabled: () => !editable,
          onclick: () => requestDelete(targets),
        }, Icon({ name: "trash-2", size: 14 }), () => L("delete")),
      );
    }
    buttons.push(
      Button({
        variant: "ghost",
        size: "sm",
        onclick: clearSelection,
      }, Icon({ name: "x", size: 14 }), () => L("clearSelection")),
    );
    return Toolbar(
      { class: "ig-file-manager-selection", role: "toolbar", "aria-label": () => L("selectedCount", { count: targets.length }) },
      h("span", { class: "ig-file-manager-selection-count" }, () => L("selectedCount", { count: selectedEntries().length })),
      Toolbar({ group: true }, buttons),
    );
  };

  const viewport = h(
    "div",
    {
      class: () => cn(
        "ig-file-manager-viewport",
        dropOver() && "is-dropping",
      ),
      tabindex: "-1",
      onclick: (event: MouseEvent) => {
        if (event.target === viewport) clearSelection();
      },
      oncontextmenu: (event: MouseEvent) => {
        const el = (event.target as Element | null)?.closest?.("[data-entry-id]");
        const id = el?.getAttribute("data-entry-id") ?? null;
        contextTargetId(id);
        if (id && !selectedIds().includes(id)) selectOnly(id);
      },
      ondragenter: (event: DragEvent) => {
        const drag = event.dataTransfer;
        const hasFiles = drag ? Array.from(drag.types ?? []).includes("Files") : false;
        if (!hasFiles || view() !== "files") return;
        dragDepth++;
        dropOver(true);
      },
      ondragover: (event: DragEvent) => {
        const drag = event.dataTransfer;
        const hasFiles = drag ? Array.from(drag.types ?? []).includes("Files") : false;
        if (!hasFiles || view() !== "files") return;
        event.preventDefault();
        if (drag) drag.dropEffect = "copy";
        dropOver(true);
      },
      ondragleave: () => {
        if (dragDepth > 0) dragDepth--;
        if (dragDepth === 0) dropOver(false);
      },
      ondrop: (event: DragEvent) => {
        const files = Array.from(event.dataTransfer?.files ?? []);
        dragDepth = 0;
        dropOver(false);
        if (files.length === 0 || view() !== "files") return;
        event.preventDefault();
        addEntriesFromFiles(files, currentFolder());
      },
    },
    () => viewportContent(),
  );

  const viewportRoot = ContextMenu({
    trigger: viewport,
    items: () => contextMenuEntries(),
  });

  const previewAside = h(
    "aside",
    {
      class: () => cn("ig-file-manager-preview", Boolean(previewEntry()) && "is-open"),
    },
    () => {
      const entry = previewEntry();
      return entry ? previewPanel(entry) : null;
    },
  );

  const mainContent = h("div", { class: "ig-file-manager-main" }, [
    h("div", { class: "ig-file-manager-top" }, [topbar]),
    h("div", { class: "ig-file-manager-controls" }, [
      actionsBar,
      () => selectionBar(),
    ]),
    h("div", { class: "ig-file-manager-work" }, [
      h("div", { class: "ig-file-manager-viewport-wrap" }, [viewportRoot]),
      previewAside,
    ]),
    h("div", { class: "ig-file-manager-status" }, [
      h("span", {}, () => {
        const selected = selectedEntries().length;
        if (selected > 0) return L("selectedCount", { count: selected });
        return L("itemsCount", { count: visible().length });
      }),
    ]),
  ]);

  /* ------------------------------ dialogs / drawers ---------------------- */

  const uploadDialog = Dialog({
    open: uploadOpen,
    onOpenChange: (open: boolean) => uploadOpen(open),
    title: () => L("uploadTitle"),
    class: "ig-file-manager-dialog",
    footer: Button({
      variant: "outline",
      onclick: () => uploadOpen(false),
    }, t("ig.cancel")),
  }, () => FileUpload({
    hideList: true,
    multiple: true,
    label: L("uploadLabel"),
    hint: L("uploadHint"),
    onPick: (files: File[]) => addEntriesFromFiles(files, currentFolder()),
  }));

  const newFolderDialog = Dialog({
    open: newFolderOpen,
    onOpenChange: (open: boolean) => newFolderOpen(open),
    title: () => L("newFolderTitle"),
    class: "ig-file-manager-dialog",
    footer: [
      Button({ variant: "outline", onclick: () => newFolderOpen(false) }, t("ig.cancel")),
      Button({
        variant: "default",
        disabled: () => !newFolderName().trim(),
        onclick: createFolder,
      }, () => L("create")),
    ],
  },
    Input({
      type: "text",
      value: () => newFolderName(),
      placeholder: L("newFolderPlaceholder"),
      "aria-label": L("newFolderPlaceholder"),
      "data-autofocus": "",
      oninput: (event: Event) => newFolderName((event.target as HTMLInputElement).value),
      onkeydown: (event: KeyboardEvent) => {
        if (event.key === "Enter") {
          event.preventDefault();
          createFolder();
        }
      },
    }),
  );

  const deleteDialog = Dialog({
    open: deleteOpen,
    onOpenChange: (open: boolean) => deleteOpen(open),
    title: () => view() === "trash" ? L("deletePermanentTitle") : L("deleteTitle"),
    description: () => view() === "trash"
      ? L("deletePermanentDesc", { count: pendingDeleteIds().length })
      : L("deleteDesc", { count: pendingDeleteIds().length }),
    class: "ig-file-manager-dialog",
    footer: [
      Button({ variant: "outline", onclick: () => deleteOpen(false) }, t("ig.cancel")),
      Button({
        variant: "error",
        onclick: confirmDelete,
      }, () => (view() === "trash" ? L("deletePermanent") : L("delete"))),
    ],
  });

  const renameDialog = Dialog({
    open: renameDialogOpen,
    onOpenChange: (open: boolean) => {
      if (!open) closeRenameDialog();
    },
    title: () => L("rename"),
    class: "ig-file-manager-dialog",
    footer: [
      Button({ variant: "outline", onclick: closeRenameDialog }, t("ig.cancel")),
      Button({
        variant: "default",
        disabled: () => !renameDialogName().trim(),
        onclick: confirmRenameDialog,
      }, () => L("rename")),
    ],
  },
    Input({
      type: "text",
      value: () => renameDialogName(),
      "aria-label": L("rename"),
      "data-autofocus": "",
      autofocus: true,
      oninput: (event: Event) => renameDialogName((event.target as HTMLInputElement).value),
      onkeydown: (event: KeyboardEvent) => {
        if (event.key === "Enter") {
          event.preventDefault();
          confirmRenameDialog();
        }
      },
    }),
  );

  const emptyTrashDialog = Dialog({
    open: emptyTrashOpen,
    onOpenChange: (open: boolean) => emptyTrashOpen(open),
    title: () => L("emptyTrashTitle"),
    description: () => L("emptyTrashDesc"),
    class: "ig-file-manager-dialog",
    footer: [
      Button({ variant: "outline", onclick: () => emptyTrashOpen(false) }, t("ig.cancel")),
      Button({
        variant: "error",
        onclick: () => {
          emptyTrashOpen(false);
          onEmptyTrash?.();
        },
      }, () => L("emptyTrashAction")),
    ],
  });

  const previewDrawer = Drawer({
    open: previewDrawerOpen,
    onOpenChange: (open: boolean) => {
      previewDrawerOpen(open);
      if (!open && previewEntry() == null) previewId(null);
    },
    side: "right",
    title: () => previewEntry()?.name ?? L("preview"),
    class: "ig-file-manager-preview-drawer",
  }, () => {
    const entry = previewEntry();
    return entry ? previewPanel(entry) : null;
  });

  const navDrawer = Drawer({
    open: navOpen,
    onOpenChange: (open: boolean) => navOpen(open),
    side: "left",
    title: () => titleText(),
    class: "ig-file-manager-nav-drawer",
  }, sidebarBody());

  const dropOverlay = h(
    "div",
    {
      class: () => cn("ig-file-manager-drop", dropOver() && "is-visible"),
      "aria-hidden": () => String(!dropOver()),
    },
    Aura({
      variant: "glow",
      class: "ig-file-manager-drop-aura",
    }, h("div", { class: "ig-file-manager-drop-card" }, [
      Icon({ name: "upload", size: 28 }),
      h("span", {}, () => L("dropHint")),
    ])),
  );

  const viewer = Viewer({
    images: () =>
      imageEntries().map((entry) => ({
        src: (entry.previewUrl ?? entry.url)!,
        alt: entry.name,
        caption: entry.name,
      })),
    open: viewerOpen,
    onOpenChange: (open: boolean) => viewerOpen(open),
    index: viewerIndex,
    onIndexChange: (index: number) => viewerIndex(index),
  });

  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass(() => cn("ig-file-manager", fill && "ig-file-manager--fill"), cls),
      "data-view": () => view(),
      "data-layout": () => layoutState.read(),
      tabindex: "-1",
      onkeydown: (event: KeyboardEvent) => {
        const target = event.target as HTMLElement | null;
        if (target?.closest?.("input, textarea, select, [contenteditable='true']")) return;
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
          event.preventDefault();
          selectAllVisible();
          return;
        }
        if (event.key === "Escape") {
          if (renamingId()) cancelRename();
          else {
            clearSelection();
            previewId(null);
          }
          return;
        }
        if (event.key === "F2") {
          const selected = selectedEntries();
          if (selected.length === 1) {
            event.preventDefault();
            startRename(selected[0]!);
          }
          return;
        }
        if (event.key === "Delete" && selectedEntries().length > 0) {
          event.preventDefault();
          requestDelete(selectedEntries());
        }
      },
    },
    [
      Resizable({
        orientation: "horizontal",
        defaultSize: 22,
        min: 16,
        max: 34,
        class: "ig-file-manager-split",
        first: sidebarBody(),
        second: mainContent,
      }),
      uploadDialog,
      newFolderDialog,
      deleteDialog,
      emptyTrashDialog,
      renameDialog,
      previewDrawer,
      navDrawer,
      viewer,
      dropOverlay,
    ],
  ) as HTMLElement;

  return root;
}
