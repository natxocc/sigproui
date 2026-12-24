import { describe, expect, test } from "bun:test";
import { unmount } from "ignajs";
import { locale } from "../src/lang/index.ts";
import { Notifier } from "../src/apps/notifier.ts";
import { createNotifierDemo } from "../src/apps/notifier-demo.ts";
import type { NotifierNoticeInput, NotifierTarget } from "../src/apps/notifier-model.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

function buttonByText(root: ParentNode, text: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
    (button) => button.textContent?.replace(/\s+/g, " ").trim() === text,
  );
}

function filterByText(root: ParentNode, text: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>(".ig-notifier-filter")).find((button) =>
    button.textContent?.replace(/\s+/g, " ").trim().startsWith(text),
  );
}

function liveNotice(patch: Partial<NotifierNoticeInput> = {}): NotifierNoticeInput {
  return {
    id: "live-1",
    groupKey: "live-1",
    title: "Nueva mención urgente",
    body: "Revisa esto cuando puedas.",
    priority: "high",
    createdAt: Date.now(),
    target: { path: "/chat/live", label: "Chat" },
    actions: [
      { id: "open-chat", label: "Open in Chat", kind: "open", primary: true },
      { id: "mark-read", label: "Mark as read", kind: "quick" },
    ],
    ...patch,
  };
}

describe("Notifier component", () => {
  test("starts as a bubble, opens the compact panel and recommends the next step", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    const bubble = root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!;
    expect(bubble.getAttribute("aria-label")).toBe("Notifications: 5 unread");
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("5");
    expect(root.querySelector(".ig-notifier-peek")).toBeNull();
    expect(root.classList.contains("is-open")).toBe(false);

    bubble.click();
    await wait(0);
    expect(root.classList.contains("is-compact")).toBe(true);
    const panel = root.querySelector(".ig-notifier-panel")!;
    expect(panel.textContent).toContain("Recommended next");
    expect(panel.querySelector(".ig-notifier-recommend")?.textContent).toContain("Claim conversation");
    expect(panel.querySelector(".ig-notifier-recommend")?.textContent).toContain("nadie la ha reclamado");
    expect(panel.textContent).toContain("Relevant alerts can interrupt you.");
    expect(panel.textContent).toContain("Chatwoot");
    expect(panel.querySelectorAll(".ig-notifier-item").length).toBeGreaterThanOrEqual(4);
    unmount(root);
  });

  test("an open action marks the notice read and delegates the target to the host", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const opened: Array<{ target: NotifierTarget; title: string }> = [];
    const root = Notifier({
      sources: demo.sources,
      onOpen: (target, notice) => opened.push({ target, title: notice.title }),
    });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".ig-notifier-panel")!;
    buttonByText(panel, "Open in Chat")!.click();
    await wait(20);

    expect(opened).toHaveLength(1);
    expect(opened[0]!.target.path).toBe("/chat/launch");
    expect(opened[0]!.target.source).toBe("chat");
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("4");
    expect(root.classList.contains("is-compact")).toBe(false);
    unmount(root);
  });

  test("a quick action delegates to the source, removes the notice and updates the recommendation", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".ig-notifier-panel")!;
    buttonByText(panel, "Claim conversation")!.click();
    await wait(40);

    expect(panel.querySelector(".ig-notifier-feedback")?.textContent).toContain(
      "Conversation claimed in Chatwoot.",
    );
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("4");
    expect(panel.querySelector(".ig-notifier-recommend")?.textContent).toContain("Factura duplicada de marzo");
    expect(panel.textContent).not.toContain("Conversación sin responder: Carlos Méndez");
    unmount(root);
  });

  test("live notices peek while closed, respect Busy, and can be dismissed", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    demo.chat.push(liveNotice({ id: "live-high", groupKey: "live-high", title: "Nueva mención urgente" }));
    await wait(0);
    let peek = root.querySelector(".ig-notifier-peek");
    expect(peek).not.toBeNull();
    expect(peek?.textContent).toContain("Nueva mención urgente");
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("6");
    root.querySelector<HTMLButtonElement>(".ig-notifier-peek-close")!.click();
    await wait(0);
    expect(root.querySelector(".ig-notifier-peek")).toBeNull();

    // Switch to Busy from the compact panel's presence selector.
    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".ig-notifier-panel")!;
    panel.querySelector<HTMLButtonElement>(".ig-notifier-mode-select .ig-select-trigger")!.click();
    await wait(0);
    const optionLabels = Array.from(document.querySelectorAll<HTMLElement>(".ig-select-option")).map((option) =>
      option.textContent?.trim(),
    );
    expect(optionLabels).toEqual(["Online", "Away", "Busy", "Offline"]);
    const busyOption = Array.from(document.querySelectorAll<HTMLElement>(".ig-select-option")).find(
      (option) => option.textContent?.trim() === "Busy",
    );
    expect(busyOption).toBeDefined();
    busyOption!.click();
    await wait(0);
    expect(root.classList.contains("mode-busy")).toBe(true);
    expect(panel.textContent).toContain("Only critical alerts interrupt you.");

    // Close the panel; a high-priority notice is muted, a critical one peeks through.
    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    demo.chat.push(liveNotice({ id: "busy-high", groupKey: "busy-high", title: "Aviso alto ocupado", priority: "high" }));
    await wait(0);
    expect(root.querySelector(".ig-notifier-peek")).toBeNull();
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("7");

    demo.chat.push(
      liveNotice({
        id: "busy-critical",
        groupKey: "busy-critical",
        title: "Crítico ocupado",
        priority: "critical",
        actions: [{ id: "open-chat", label: "Open in Chat", kind: "open", primary: true }],
      }),
    );
    await wait(0);
    peek = root.querySelector(".ig-notifier-peek");
    expect(peek).not.toBeNull();
    expect(peek?.textContent).toContain("Crítico ocupado");
    unmount(root);
  });

  test("status is controlled by mode and emits onModeChange", async () => {
    const { signal } = await import("ignajs");
    const demo = createNotifierDemo({ now: Date.now() });
    const external = signal<"online" | "away" | "busy" | "offline">("online");
    const changes: string[] = [];
    const root = Notifier({
      sources: demo.sources,
      mode: external,
      onModeChange: (mode) => {
        changes.push(mode);
        external(mode);
      },
    });
    document.body.appendChild(root);
    await wait(0);
    expect(root.classList.contains("mode-online")).toBe(true);

    external("offline");
    await wait(0);
    expect(root.classList.contains("mode-offline")).toBe(true);
    expect(root.querySelector(".ig-notifier-mode-select")?.textContent).toContain("Offline");

    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".ig-notifier-panel")!;
    expect(panel.textContent).toContain("All alerts are muted while you are offline.");
    panel.querySelector<HTMLButtonElement>(".ig-notifier-mode-select .ig-select-trigger")!.click();
    await wait(0);
    const awayOption = Array.from(document.querySelectorAll<HTMLElement>(".ig-select-option")).find(
      (option) => option.textContent?.trim() === "Away",
    );
    awayOption!.click();
    await wait(0);
    expect(changes).toEqual(["away"]);
    expect(root.classList.contains("mode-away")).toBe(true);
    unmount(root);
  });

  test("the full center adds search, source and state filters, back navigation and Escape", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    buttonByText(root.querySelector(".ig-notifier-panel")!, "View all notifications")!.click();
    await wait(0);
    expect(root.classList.contains("is-full")).toBe(true);
    const center = root.querySelector(".ig-notifier-center")!;
    expect(center.textContent).toContain("Notification center");
    expect(center.querySelectorAll(".ig-notifier-item").length).toBe(5);

    const search = center.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = "duplicada";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(0);
    expect(center.querySelectorAll(".ig-notifier-item").length).toBe(1);
    expect(center.querySelector(".ig-notifier-item")?.textContent).toContain("Factura duplicada de marzo");

    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(0);
    filterByText(center.querySelector(".ig-notifier-filters")!, "Snoozed")!.click();
    await wait(0);
    expect(center.querySelectorAll(".ig-notifier-item").length).toBe(0);
    expect(center.querySelector(".ig-notifier-empty")?.textContent).toContain("No notifications match these filters.");
    filterByText(center.querySelector(".ig-notifier-filters")!, "All")!.click();
    await wait(0);
    expect(center.querySelectorAll(".ig-notifier-item").length).toBe(5);

    center.querySelector<HTMLButtonElement>('button[aria-label="Back"]')!.click();
    await wait(0);
    expect(root.classList.contains("is-compact")).toBe(true);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(0);
    expect(root.classList.contains("is-open")).toBe(false);
    unmount(root);
  });

  test("snoozing moves a notice out of pending and it can be woken from the center", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".ig-notifier-panel")!;
    const item = panel.querySelector(".ig-notifier-item")!;
    const title = item.querySelector(".ig-notifier-item-title")!.textContent!;
    buttonByText(item, "Snooze 1 hour")!.click();
    await wait(20);
    expect(panel.querySelectorAll(".ig-notifier-item").length).toBe(3);
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("4");

    buttonByText(panel, "View all notifications")!.click();
    await wait(0);
    const center = root.querySelector(".ig-notifier-center")!;
    filterByText(center.querySelector(".ig-notifier-filters")!, "Snoozed")!.click();
    await wait(0);
    const snoozed = center.querySelectorAll(".ig-notifier-item");
    expect(snoozed.length).toBe(1);
    expect(snoozed[0]!.textContent).toContain(title);
    buttonByText(snoozed[0]!, "Wake now")!.click();
    await wait(20);
    expect(center.querySelectorAll(".ig-notifier-item").length).toBe(0);
    expect(center.querySelector(".ig-notifier-filters")?.textContent).toContain("Snoozed0");
    unmount(root);
  });

  test("mark all read clears the bubble badge without hiding pending notices", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".ig-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".ig-notifier-panel")!;
    buttonByText(panel, "Mark all read")!.click();
    await wait(0);
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("");
    expect(panel.querySelector(".ig-notifier-feedback")?.textContent).toContain("marked as read");
    expect(panel.querySelectorAll(".ig-notifier-item").length).toBeGreaterThan(0);
    unmount(root);
  });
});
