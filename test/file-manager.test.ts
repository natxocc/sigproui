import "./dom-setup.ts";
import { afterEach, describe, expect, test } from "bun:test";
import { locale } from "../src/lang/index.ts";
import { FileManager } from "../src/apps/file-manager.ts";
import {
  fileManagerCanManage,
  fileManagerCanMove,
  fileManagerFolderChain,
  fileManagerFolderTree,
  fileManagerIcon,
  fileManagerKind,
  fileManagerSubtreeIds,
  fileManagerUniqueName,
  fileManagerVisibleEntries,
} from "../src/apps/file-manager-model.ts";
import type { FileManagerEntry } from "../src/apps/file-manager-model.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

const baseEntries = (): FileManagerEntry[] => [
  { id: "docs", name: "Documents", kind: "folder", parentId: null, modifiedAt: 3 },
  { id: "reports", name: "Reports", kind: "folder", parentId: "docs", modifiedAt: 2 },
  { id: "readme", name: "README.md", kind: "file", parentId: null, size: 120, mime: "text/markdown", modifiedAt: 5, favorite: true, content: "# Hello" },
  { id: "photo", name: "photo.jpg", kind: "file", parentId: null, size: 900, mime: "image/jpeg", modifiedAt: 4, url: "https://example.com/photo.jpg" },
  { id: "data", name: "budget.xlsx", kind: "file", parentId: "docs", size: 500, mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", modifiedAt: 1 },
  { id: "trash", name: "old.txt", kind: "file", parentId: null, size: 10, mime: "text/plain", modifiedAt: 0, trashed: true },
];

function buttonContaining(root: ParentNode, text: string): HTMLButtonElement {
  const button = Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find((item) =>
    item.textContent?.replace(/\s+/g, " ").trim().includes(text),
  );
  if (!button) throw new Error(`Button not found: ${text}`);
  return button;
}

function tileByName(root: ParentNode, name: string): HTMLElement {
  const tile = Array.from(root.querySelectorAll<HTMLElement>(".ig-file-manager-tile")).find((item) =>
    item.querySelector(".ig-file-manager-name")?.textContent === name,
  );
  if (!tile) throw new Error(`Tile not found: ${name}`);
  return tile;
}

function inputIn(parent: ParentNode, selector = "input"): HTMLInputElement {
  const input = parent.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`Input not found: ${selector}`);
  return input;
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function key(el: Element, value: string): void {
  el.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true }));
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("FileManager model", () => {
  test("detects kinds and icons", () => {
    expect(fileManagerKind({ kind: "folder", name: "Docs" })).toBe("folder");
    expect(fileManagerKind({ kind: "file", name: "a.PDF" })).toBe("pdf");
    expect(fileManagerKind({ kind: "file", name: "a.ts" })).toBe("code");
    expect(fileManagerKind({ kind: "file", name: "a.xlsx" })).toBe("spreadsheet");
    expect(fileManagerIcon({ kind: "file", name: "a.pptx" })).toBe("file-presentation");
    expect(fileManagerIcon({ kind: "file", name: "a.zip" })).toBe("file-archive");
    expect(fileManagerIcon({ kind: "file", name: "a.png", mime: "image/png" })).toBe("image");
    expect(fileManagerIcon({ kind: "file", name: "blob" })).toBe("file");
  });

  test("filters, sorts, resolves chains/trees and unique names", () => {
    const entries = baseEntries();
    const root = fileManagerVisibleEntries(entries, "files", null, "", "name", "asc");
    expect(root.map((entry) => entry.id)).toEqual(["docs", "photo", "readme"]);
    expect(root[0]!.id).toBe("docs");
    const docs = fileManagerVisibleEntries(entries, "files", "docs", "", "name", "asc");
    expect(docs.map((entry) => entry.id)).toEqual(["reports", "data"]);
    expect(fileManagerVisibleEntries(entries, "favorites", null, "", "name", "asc").map((e) => e.id)).toEqual(["readme"]);
    expect(fileManagerVisibleEntries(entries, "trash", null, "", "name", "asc").map((e) => e.id)).toEqual(["trash"]);
    expect(fileManagerVisibleEntries(entries, "files", null, "read", "name", "asc").map((e) => e.name)).toEqual(["README.md"]);
    expect(fileManagerFolderChain(entries, "reports").map((entry) => entry.id)).toEqual(["docs", "reports"]);
    expect(fileManagerFolderTree(entries)[0]!.children?.[0]!.id).toBe("reports");
    expect(fileManagerUniqueName(entries, null, "README.md")).toBe("README (1).md");
    expect(fileManagerUniqueName(entries, null, "New folder")).toBe("New folder");
    expect(fileManagerSubtreeIds(entries, ["docs"]).sort()).toEqual(["data", "docs", "reports"]);
    expect(fileManagerCanMove(entries, ["readme"], "docs")).toBe(true);
    expect(fileManagerCanMove(entries, ["docs"], "reports")).toBe(false);
  });

  test("ownership permissions gate management helpers", () => {
    // readOnly always wins.
    expect(fileManagerCanManage({ readOnly: true, owner: "me" }, "me")).toBe(false);
    // Owner match / mismatch.
    expect(fileManagerCanManage({ readOnly: false, owner: "me" }, "me")).toBe(true);
    expect(fileManagerCanManage({ readOnly: false, owner: "alice" }, "me")).toBe(false);
    // Without a current user, ownership is not enforced.
    expect(fileManagerCanManage({ owner: "alice" }, undefined)).toBe(true);
    // Entries without an owner stay manageable by anyone.
    expect(fileManagerCanManage({}, "me")).toBe(true);

    const owned: FileManagerEntry[] = [
      { id: "docs", name: "Documents", kind: "folder", parentId: null },
      { id: "mine", name: "mine.txt", kind: "file", parentId: null, owner: "me" },
      { id: "theirs", name: "theirs.txt", kind: "file", parentId: null, owner: "alice" },
    ];
    expect(fileManagerCanMove(owned, ["mine"], "docs", "me")).toBe(true);
    expect(fileManagerCanMove(owned, ["theirs"], "docs", "me")).toBe(false);
    expect(fileManagerCanMove(owned, ["theirs"], "docs", undefined)).toBe(true);

    // Admins bypass ownership; readOnly still wins even for admins.
    expect(fileManagerCanManage({ readOnly: false, owner: "alice" }, "me", true)).toBe(true);
    expect(fileManagerCanManage({ readOnly: true, owner: "me" }, "me", true)).toBe(false);
    expect(fileManagerCanMove(owned, ["theirs"], "docs", "me", true)).toBe(true);
  });
});

describe("FileManager UI", () => {
  test("renders folders/files, navigates, previews, searches and switches layout", async () => {
    const root = FileManager({ entries: baseEntries(), fill: false }) as HTMLElement;
    document.body.append(root);

    expect(root.querySelector(".ig-file-manager-brand-title")?.textContent).toBe("Files");
    expect(root.querySelectorAll(".ig-file-manager-tile")).toHaveLength(3);
    expect(tileByName(root, "Documents")).toBeTruthy();
    expect(root.querySelector(".ig-file-manager-nav-count")?.textContent).toBe("1");

    // Double click folder navigates and updates breadcrumb.
    tileByName(root, "Documents").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await wait();
    expect(root.querySelectorAll(".ig-file-manager-tile")).toHaveLength(2);
    expect(root.querySelector(".ig-breadcrumb-page")?.textContent).toBe("Documents");

    // Back to root via breadcrumb.
    const homeLink = root.querySelector<HTMLAnchorElement>(".ig-breadcrumb-link")!;
    homeLink.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await wait();
    expect(tileByName(root, "README.md")).toBeTruthy();

    // Single click a markdown file opens the preview panel.
    tileByName(root, "README.md").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    expect(root.querySelector(".ig-file-manager-preview.is-open")).toBeTruthy();
    expect(root.querySelector(".ig-file-manager-preview")?.textContent).toContain("Hello");

    // Search filters the grid.
    const search = inputIn(root, ".ig-file-manager-search input");
    typeInto(search, "photo");
    await wait();
    expect(root.querySelectorAll(".ig-file-manager-tile")).toHaveLength(1);
    expect(tileByName(root, "photo.jpg")).toBeTruthy();
    typeInto(search, "nope");
    await wait();
    expect(root.querySelector(".ig-file-manager-empty")?.textContent).toContain("No matches");
    typeInto(search, "");
    await wait();

    // Layout toggle switches to list rows.
    const listToggle = root.querySelector<HTMLButtonElement>(".ig-file-manager-layout-toggle button[aria-label='List view']")!;
    listToggle.click();
    await wait();
    expect(root.querySelectorAll(".ig-file-manager-row")).toHaveLength(3);
    expect(root.querySelector(".ig-file-manager-list-header")).toBeTruthy();
  });

  test("renames, creates folders, toggles favorite, moves via drag and handles trash", async () => {
    const changes: FileManagerEntry[][] = [];
    const renamed: Array<[string, string]> = [];
    const created: string[] = [];
    const root = FileManager({
      entries: baseEntries(),
      onEntriesChange: (list) => changes.push(list),
      onRename: (_entry, name) => renamed.push([_entry.id, name]),
      onCreateFolder: (name) => created.push(name),
    }) as HTMLElement;
    document.body.append(root);

    // Select a file and rename with F2.
    tileByName(root, "README.md").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    key(root, "F2");
    await wait();
    const renameInput = root.querySelector<HTMLInputElement>(".ig-file-manager-rename-input");
    expect(renameInput).toBeTruthy();
    renameInput!.value = "GUIDE.md";
    renameInput!.dispatchEvent(new Event("input", { bubbles: true }));
    key(renameInput!, "Enter");
    await wait();
    expect(tileByName(root, "GUIDE.md")).toBeTruthy();
    expect(renamed).toEqual([["readme", "GUIDE.md"]]);
    expect(changes.length).toBeGreaterThan(0);

    // Create a new folder through the dialog.
    buttonContaining(root, "New folder").click();
    await wait();
    const dialog = document.querySelector<HTMLElement>(".ig-file-manager-dialog:not([hidden])") ?? document.querySelector<HTMLElement>(".ig-file-manager-dialog");
    expect(dialog).toBeTruthy();
    const nameInput = dialog!.querySelector<HTMLInputElement>("input")!;
    nameInput.value = "Projects";
    nameInput.dispatchEvent(new Event("input", { bubbles: true }));
    key(nameInput, "Enter");
    await wait();
    expect(tileByName(root, "Projects")).toBeTruthy();
    expect(created).toEqual(["Projects"]);

    // Favorite from the selection bar.
    tileByName(root, "photo.jpg").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    const favButton = Array.from(root.querySelectorAll<HTMLButtonElement>(".ig-file-manager-selection button")).find((button) =>
      button.textContent?.includes("Add to favorites"),
    );
    expect(favButton).toBeTruthy();
    favButton!.click();
    await wait();
    expect(root.querySelector(".ig-file-manager-nav-btn .ig-file-manager-nav-count")?.textContent).toBe("2");

    // Move to trash and restore from the trash view.
    tileByName(root, "photo.jpg").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    buttonContaining(root.querySelector(".ig-file-manager-selection")!, "Move to trash").click();
    await wait();
    const confirm = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".ig-file-manager-dialog .ig-overlay-footer button"),
    ).find((button) => button.textContent?.includes("Move to trash"));
    expect(confirm).toBeTruthy();
    confirm!.click();
    await wait();
    expect(
      Array.from(root.querySelectorAll(".ig-file-manager-tile .ig-file-manager-name")).some(
        (el) => el.textContent === "photo.jpg",
      ),
    ).toBe(false);

    const trashNav = root.querySelectorAll<HTMLButtonElement>(".ig-file-manager-nav-btn")[3];
    expect(trashNav).toBeTruthy();
    trashNav!.click();
    await wait();
    expect(tileByName(root, "photo.jpg")).toBeTruthy();
    tileByName(root, "photo.jpg").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    buttonContaining(root.querySelector(".ig-file-manager-selection")!, "Restore").click();
    await wait();
    expect(tileByName(root, "old.txt")).toBeTruthy();
    expect(
      Array.from(root.querySelectorAll(".ig-file-manager-tile .ig-file-manager-name")).some(
        (el) => el.textContent === "photo.jpg",
      ),
    ).toBe(false);

    // Back to All files, then drag photo.jpg onto Documents.
    (root.querySelectorAll<HTMLButtonElement>(".ig-file-manager-nav-btn")[0]!).click();
    await wait();
    const photoTile = tileByName(root, "photo.jpg");
    photoTile.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    const dragStart = new Event("dragstart", { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(dragStart, "dataTransfer", {
      value: { setData() {}, effectAllowed: "" },
    });
    tileByName(root, "photo.jpg").dispatchEvent(dragStart);
    await wait();
    const targetFolder = tileByName(root, "Documents");
    const dragEvent = new Event("dragover", { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(dragEvent, "dataTransfer", {
      value: { types: ["text/plain"], files: [], dropEffect: "move" },
    });
    targetFolder.dispatchEvent(dragEvent);
    const dropEvent = new Event("drop", { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(dropEvent, "dataTransfer", { value: { files: [] } });
    targetFolder.dispatchEvent(dropEvent);
    await wait();
    expect(
      Array.from(root.querySelectorAll(".ig-file-manager-tile .ig-file-manager-name")).some(
        (el) => el.textContent === "photo.jpg",
      ),
    ).toBe(false);
    tileByName(root, "Documents").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await wait();
    expect(tileByName(root, "photo.jpg")).toBeTruthy();
  });

  test("renders loading skeleton and controlled callbacks", async () => {
    const root = FileManager({ entries: baseEntries(), loading: true, initialFolderId: "docs" }) as HTMLElement;
    document.body.append(root);
    expect(root.querySelectorAll(".ig-file-manager-skeleton-tile")).toHaveLength(8);
    expect(root.querySelectorAll(".ig-file-manager-tile")).toHaveLength(0);
  });

  test("currentUser makes other users' entries read-only", async () => {
    const changes: FileManagerEntry[][] = [];
    const root = FileManager({
      entries: [
        { id: "docs", name: "Documents", kind: "folder", parentId: null },
        { id: "mine", name: "mine.txt", kind: "file", parentId: null, mime: "text/plain", owner: "me" },
        { id: "theirs", name: "theirs.txt", kind: "file", parentId: null, mime: "text/plain", owner: "alice" },
      ],
      currentUser: "me",
      onEntriesChange: (list) => changes.push(list),
      fill: false,
    }) as HTMLElement;
    document.body.append(root);

    // Other users' entries are not draggable; own entries are.
    expect(tileByName(root, "theirs.txt").getAttribute("draggable")).toBeNull();
    expect(tileByName(root, "mine.txt").getAttribute("draggable")).toBe("");

    // F2 renames own entries but not other users'.
    tileByName(root, "theirs.txt").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    key(root, "F2");
    await wait();
    expect(root.querySelector(".ig-file-manager-rename-input")).toBeNull();
    tileByName(root, "mine.txt").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    key(root, "F2");
    await wait();
    expect(root.querySelector(".ig-file-manager-rename-input")).toBeTruthy();
    key(root.querySelector(".ig-file-manager-rename-input")!, "Escape");
    await wait();

    // The selection-bar delete button is disabled for other users' entries.
    tileByName(root, "theirs.txt").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    const deleteButton = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-file-manager-selection button"),
    ).find((button) => button.textContent?.includes("Move to trash"));
    expect(deleteButton?.disabled).toBe(true);

    // Locally created folders are stamped with the current user as owner.
    buttonContaining(root, "New folder").click();
    await wait();
    const dialog = document.querySelector<HTMLElement>(".ig-file-manager-dialog:not([hidden])") ?? document.querySelector<HTMLElement>(".ig-file-manager-dialog");
    const nameInput = dialog!.querySelector<HTMLInputElement>("input")!;
    typeInto(nameInput, "Projects");
    key(nameInput, "Enter");
    await wait();
    expect(changes.at(-1)?.find((entry) => entry.name === "Projects")?.owner).toBe("me");
  });

  test("isAdmin manages other users' entries and owns the trash", async () => {
    const root = FileManager({
      entries: [
        { id: "theirs", name: "theirs.txt", kind: "file", parentId: null, mime: "text/plain", owner: "alice" },
      ],
      currentUser: "me",
      isAdmin: true,
      fill: false,
    }) as HTMLElement;
    document.body.append(root);

    // Admins can drag and rename entries owned by other users.
    expect(tileByName(root, "theirs.txt").getAttribute("draggable")).toBe("");
    tileByName(root, "theirs.txt").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    key(root, "F2");
    await wait();
    expect(root.querySelector(".ig-file-manager-rename-input")).toBeTruthy();
    key(root.querySelector(".ig-file-manager-rename-input")!, "Escape");
    await wait();

    // The selection-bar delete button is enabled for admins.
    tileByName(root, "theirs.txt").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await wait();
    const deleteButton = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-file-manager-selection button"),
    ).find((button) => button.textContent?.includes("Move to trash"));
    expect(deleteButton?.disabled).toBe(false);
  });
});
