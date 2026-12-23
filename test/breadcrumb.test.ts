import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { Breadcrumb } from "../src/components/breadcrumb.ts";
import { Icon, iconNames } from "../src/components/icon.ts";
import { builtinIcons } from "../src/components/icon-data.ts";
import { breadcrumbPage } from "../docs/components/breadcrumb.ts";

describe("Breadcrumb", () => {
  test("renders links for navigable crumbs and the current crumb as text", () => {
    const root = Breadcrumb({
      items: [
        { label: "Home", href: "/home" },
        { label: "Files", href: "/files" },
        { label: "Reports" },
      ],
    });
    const links = root.querySelectorAll<HTMLAnchorElement>(".ig-breadcrumb-link");
    expect(links).toHaveLength(2);
    expect(links[0]!.getAttribute("href")).toBe("/home");
    expect(root.querySelector("[aria-current='page']")?.textContent).toBe("Reports");
  });

  test("renders a separator after every non-last item", () => {
    const root = Breadcrumb({
      items: [
        { label: "Home", href: "/home" },
        { label: "Files", href: "/files" },
        { label: "Reports" },
      ],
    });
    expect(root.querySelectorAll(".ig-breadcrumb-sep")).toHaveLength(2);
  });

  test("calls onNavigate with the crumb and allows preventing default", () => {
    const calls: Array<{ label: unknown; index: number }> = [];
    const root = Breadcrumb({
      items: [
        { label: "Home", href: "/home" },
        { label: "Files", href: "/files" },
        { label: "Reports" },
      ],
      onNavigate: (item, index, event) => {
        calls.push({ label: item.label, index });
        event.preventDefault();
      },
    });
    document.body.append(root);
    const link = root.querySelector<HTMLAnchorElement>(".ig-breadcrumb-link")!;
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    expect(calls).toEqual([{ label: "Home", index: 0 }]);
    expect(event.defaultPrevented).toBe(true);
    root.remove();
  });

  test("leaves modified clicks to the browser", () => {
    let calls = 0;
    const root = Breadcrumb({
      items: [
        { label: "Home", href: "/home" },
        { label: "Current" },
      ],
      onNavigate: () => {
        calls++;
      },
    });
    const link = root.querySelector<HTMLAnchorElement>(".ig-breadcrumb-link")!;
    link.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ctrlKey: true }),
    );
    link.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, button: 1 }),
    );
    expect(calls).toBe(0);
  });

  test("documents the SPA navigation demo", () => {
    const demo = breadcrumbPage.demos?.find((d) => d.id === "navigation");
    expect(demo).toBeTruthy();
    expect(breadcrumbPage.content).toBeTruthy();
    expect(breadcrumbPage.events?.some((e) => e.name === "onNavigate")).toBe(true);
    expect(breadcrumbPage.props?.some((p) => p.name === "onNavigate")).toBeFalsy();
  });
});

describe("File manager icons", () => {
  const added = [
    "file-audio",
    "file-video",
    "file-pdf",
    "file-archive",
    "file-code",
    "file-spreadsheet",
    "file-presentation",
    "arrow-left",
    "arrow-right",
    "folder-plus",
    "refresh-cw",
    "layout-grid",
    "scissors",
    "clipboard-paste",
    "share-2",
    "hard-drive",
    "server",
    "cloud",
    "lock",
    "unlock",
  ];

  test("are registered as built-in icons and render svg nodes", () => {
    for (const name of added) {
      expect(builtinIcons[name]).toBeTruthy();
      expect(iconNames()).toContain(name);
    }
    const el = Icon({ name: "file-pdf" });
    expect(el.querySelectorAll("path").length).toBeGreaterThan(0);
  });
});
