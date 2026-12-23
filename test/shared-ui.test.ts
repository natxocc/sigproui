import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { locale } from "../src/lang/index.ts";
import { TokenInput } from "../src/components/token-input.ts";
import { FileList, type FileItem } from "../src/components/file-list.ts";
import { HtmlContent } from "../src/components/html-content.ts";
import { List } from "../src/components/list.ts";
import { Tree } from "../src/components/tree.ts";

locale("en");

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

const typeInto = (input: HTMLInputElement, value: string): void => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

const key = (el: Element, k: string): void => {
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
};

describe("TokenInput", () => {
  test("renders reactive chips, commits suggestions/separators, validates and removes", async () => {
    const values = signal<string[]>([]);
    const root = TokenInput({
      value: values,
      onValueChange: (next) => values(next),
      suggestions: [
        { value: "elena@northwind.example", label: "Elena Campos" },
        { value: "lucas@northwind.example", label: "Lucas Ferrer" },
      ],
      validate: (value) => (value.includes("@") ? true : "Invalid email"),
      placeholder: "Recipients",
    });
    document.body.appendChild(root);
    const input = root.querySelector<HTMLInputElement>(".ig-token-input-field")!;

    // Typing filters suggestions; Enter picks the highlighted match.
    typeInto(input, "elena");
    await wait();
    expect(root.querySelector(".ig-token-panel")?.textContent).toContain("Elena Campos");
    key(input, "Enter");
    await wait();
    expect(values()).toEqual(["elena@northwind.example"]);
    expect(root.querySelectorAll(".ig-token-chip")).toHaveLength(1);
    expect(root.querySelector(".ig-token-chip")?.textContent).toContain("elena@northwind.example");

    // Separator commits the free-text token through validation.
    typeInto(input, "sofia@brightlabs.example,");
    await wait();
    expect(values()).toEqual(["elena@northwind.example", "sofia@brightlabs.example"]);
    expect(input.value).toBe("");

    // Invalid token is rejected with an inline error and aria-invalid.
    typeInto(input, "not-an-email");
    await wait();
    key(input, "Enter");
    await wait();
    expect(values()).toHaveLength(2);
    expect(root.querySelector(".ig-token-error")?.textContent).toContain("Invalid email");
    expect(input.getAttribute("aria-invalid")).toBe("true");

    // Duplicates are ignored and clear the error.
    typeInto(input, "elena@northwind.example");
    await wait();
    key(input, "Enter");
    await wait();
    expect(values()).toHaveLength(2);
    expect(input.getAttribute("aria-invalid")).not.toBe("true");

    // Chip removal button.
    root.querySelector<HTMLButtonElement>(".ig-token-remove")!.click();
    await wait();
    expect(values()).toEqual(["sofia@brightlabs.example"]);
    expect(root.querySelectorAll(".ig-token-chip")).toHaveLength(1);

    // Backspace on an empty query removes the last chip.
    typeInto(input, "");
    await wait(5);
    key(input, "Backspace");
    await wait();
    expect(values()).toEqual([]);
    expect(root.querySelectorAll(".ig-token-chip")).toHaveLength(0);

    root.remove();
  });

  test("supports uncontrolled usage and keyboard navigation", async () => {
    const root = TokenInput({
      suggestions: [
        { value: "uno@example.com", label: "Uno" },
        { value: "dos@example.com", label: "Dos" },
      ],
    });
    document.body.appendChild(root);
    const input = root.querySelector<HTMLInputElement>(".ig-token-input-field")!;
    typeInto(input, "example");
    await wait();
    expect(root.querySelectorAll(".ig-token-option")).toHaveLength(2);
    key(input, "ArrowDown");
    await wait(5);
    key(input, "Enter");
    await wait();
    expect(root.querySelectorAll(".ig-token-chip")).toHaveLength(1);
    expect(root.querySelector(".ig-token-chip")?.textContent).toContain("dos@example.com");
    root.remove();
  });
});

describe("FileList", () => {
  test("renders row and chip variants with remove and download actions", async () => {
    const files = signal<FileItem[]>([
      { name: "propuesta.pdf", size: 2048, mime: "application/pdf", status: "done" },
      { name: "notas.txt", size: 120, status: "uploading" },
    ]);
    const removed: string[] = [];
    const downloaded: string[] = [];
    const rows = FileList({
      files,
      variant: "rows",
      removable: true,
      onRemove: (file) => removed.push(file.name),
      onDownload: (file) => downloaded.push(file.name),
    });
    document.body.appendChild(rows);
    await wait();

    expect(rows.getAttribute("data-variant")).toBe("rows");
    expect(rows.querySelectorAll(".ig-file-list-item")).toHaveLength(2);
    expect(rows.textContent).toContain("propuesta.pdf");
    expect(rows.querySelector(".ig-file-upload-spinner")).toBeTruthy();

    rows.querySelector<HTMLButtonElement>(".ig-file-list-download")!.click();
    expect(downloaded).toEqual(["propuesta.pdf"]);
    rows.querySelector<HTMLButtonElement>(".ig-file-upload-remove")!.click();
    expect(removed).toEqual(["propuesta.pdf"]);

    files([{ name: "contrato.pdf", size: 999, href: "https://example.test/contrato.pdf", status: "done" }]);
    await wait();
    expect(rows.querySelectorAll(".ig-file-list-item")).toHaveLength(1);
    expect(rows.textContent).toContain("contrato.pdf");

    const chipRemoved: string[] = [];
    const chips = FileList({
      files: [{ name: "factura.pdf", href: "https://example.test/factura.pdf", size: 500 }],
      variant: "chips",
      removable: true,
      onRemove: (file) => chipRemoved.push(file.name),
    });
    document.body.appendChild(chips);
    await wait();
    expect(chips.getAttribute("data-variant")).toBe("chips");
    expect(chips.querySelector<HTMLAnchorElement>("a.ig-message-file")?.getAttribute("href")).toBe(
      "https://example.test/factura.pdf",
    );
    chips.querySelector<HTMLButtonElement>(".ig-file-list-remove")!.click();
    expect(chipRemoved).toEqual(["factura.pdf"]);

    rows.remove();
    chips.remove();
  });
});

describe("HtmlContent", () => {
  test("sanitizes dangerous markup, resolves cid images and blocks remote images until allowed", async () => {
    const allow = signal(false);
    const root = HtmlContent({
      html:
        '<div><script>alert(1)</script><style>.x{color:red}</style>' +
        '<p onclick="evil()">Hello <strong>team</strong><a href="javascript:alert(1)" class="bad">bad</a></p>' +
        '<a href="https://example.com/x" class="good">good</a>' +
        '<img src="https://remote.test/banner.png" alt="remote">' +
        '<img src="cid:logo@example" alt="logo">' +
        '<img src="data:image/png;base64,AAAA" alt="inline">' +
        '<table><tr><td colspan="2">Cell</td></tr></table></div>',
      allowRemoteImages: allow,
      resolveImage: (src) => (src === "cid:logo@example" ? "blob:logo-url" : null),
    });
    document.body.appendChild(root);
    await wait();

    expect(root.querySelector("script")).toBeNull();
    expect(root.querySelector("style")).toBeNull();
    expect(root.querySelector("[onclick]")).toBeNull();
    expect(root.textContent).toContain("Hello team");
    expect(root.querySelector("table td")?.getAttribute("colspan")).toBe("2");
    expect(root.querySelector<HTMLAnchorElement>("a[href=\"#\"]")?.getAttribute("href")).toBe("#");
    expect(root.querySelector<HTMLAnchorElement>("a[href=\"https://example.com/x\"]")?.getAttribute("href")).toBe("https://example.com/x");
    expect(root.querySelector<HTMLAnchorElement>("a[href=\"https://example.com/x\"]")?.getAttribute("rel")).toContain("noopener");

    const remote = root.querySelector<HTMLImageElement>('img[alt="remote"]')!;
    expect(remote.getAttribute("src")).toBeNull();
    expect(remote.getAttribute("data-blocked")).toBe("true");
    expect(remote.getAttribute("data-blocked-src")).toBe("https://remote.test/banner.png");

    const cid = root.querySelector<HTMLImageElement>('img[alt="logo"]')!;
    expect(cid.getAttribute("src")).toBe("blob:logo-url");
    expect(root.querySelector<HTMLImageElement>('img[alt="inline"]')?.getAttribute("src")).toBe(
      "data:image/png;base64,AAAA",
    );

    allow(true);
    await wait();
    const restored = root.querySelector<HTMLImageElement>('img[alt="remote"]')!;
    expect(restored.getAttribute("src")).toBe("https://remote.test/banner.png");
    expect(restored.hasAttribute("data-blocked")).toBe(false);

    allow(false);
    await wait();
    expect(root.querySelector<HTMLImageElement>('img[alt="remote"]')?.getAttribute("src")).toBeNull();

    root.remove();
  });

  test("intercepts link clicks and calls window.open otherwise", async () => {
    const handled: string[] = [];
    const root = HtmlContent({
      html: '<a href="https://example.com/handle" class="handled">a</a><a href="https://example.com/open" class="open">b</a>',
      onLinkClick: (href) => {
        handled.push(href);
        return href.includes("handle");
      },
    });
    document.body.appendChild(root);
    await wait();

    const handledEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
    root.querySelector<HTMLAnchorElement>("a[href=\"https://example.com/handle\"]")!.dispatchEvent(handledEvent);
    expect(handledEvent.defaultPrevented).toBe(true);

    const opened: string[] = [];
    const originalOpen = window.open;
    window.open = ((url: string | URL) => {
      opened.push(String(url));
      return null;
    }) as typeof window.open;
    try {
      const openEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
      root.querySelector<HTMLAnchorElement>("a[href=\"https://example.com/open\"]")!.dispatchEvent(openEvent);
      expect(openEvent.defaultPrevented).toBe(true);
      expect(handled).toEqual(["https://example.com/handle", "https://example.com/open"]);
      expect(opened).toEqual(["https://example.com/open"]);
    } finally {
      window.open = originalOpen;
    }
    root.remove();
  });
});

describe("List sections and checkbox selection", () => {
  test("renders section labels and updates selectedIds from row checkboxes", async () => {
    const selected = signal<string[]>([]);
    const picked: string[] = [];
    const doubleClicked: string[] = [];
    const root = List({
      sections: [
        { id: "today", label: "Today", items: [{ id: "a", title: "Alpha" }, { id: "b", title: "Beta" }] },
        { id: "older", label: "Older", items: [{ id: "c", title: "Gamma" }] },
      ],
      selectedIds: selected,
      onSelectionChange: (ids) => selected(ids),
      selected: "a",
      onSelect: (id) => picked.push(id),
      onDoubleClick: (id) => doubleClicked.push(id),
    });
    document.body.appendChild(root);
    await wait();

    const labels = Array.from(root.querySelectorAll(".ig-list-section-label")).map((el) => el.textContent);
    expect(labels).toEqual(["Today", "Older"]);
    expect(root.querySelectorAll(".ig-list-item")).toHaveLength(3);

    const checkbox = root.querySelector<HTMLInputElement>('.ig-list-item[data-key="b"] .ig-list-checkbox')!;
    checkbox.click();
    await wait();
    expect(selected()).toEqual(["b"]);
    expect(checkbox.checked).toBe(true);

    root.querySelector<HTMLElement>('.ig-list-item[data-key="c"]')!.click();
    await wait();
    expect(picked).toEqual(["c"]);

    // Double-click fires only on the row itself, not on nested controls.
    checkbox.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(doubleClicked).toEqual([]);
    root.querySelector<HTMLElement>('.ig-list-item[data-key="c"]')!.dispatchEvent(
      new MouseEvent("dblclick", { bubbles: true }),
    );
    expect(doubleClicked).toEqual(["c"]);
    root.remove();
  });
});

describe("Tree badges and trailing content", () => {
  test("renders badge/trailing and reports selection", async () => {
    const picked: string[] = [];
    const root = Tree({
      items: [
        {
          id: "inbox",
          label: "Inbox",
          badge: "4",
          trailing: "•",
          children: [{ id: "custom", label: "Clientes", badge: "1" }],
        },
      ],
      expanded: ["inbox"],
      selected: "inbox",
      onSelect: (id) => picked.push(id),
      searchable: false,
    });
    document.body.appendChild(root);
    await wait();

    expect(root.querySelector(".ig-tree-badge")?.textContent).toBe("4");
    expect(root.querySelector(".ig-tree-trailing")?.textContent).toBe("•");
    expect(root.textContent).toContain("Clientes");

    root.querySelector<HTMLElement>('.ig-tree-row[data-node-id="custom"]')!.click();
    await wait();
    expect(picked).toEqual(["custom"]);
    expect(root.querySelector('.ig-tree-row[data-node-id="custom"]')?.classList.contains("is-selected")).toBe(true);
    root.remove();
  });
});
