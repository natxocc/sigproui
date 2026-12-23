import { describe, expect, test } from "bun:test";
import { unmount } from "sigpro";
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
  return Array.from(root.querySelectorAll<HTMLButtonElement>(".sp-notifier-filter")).find((button) =>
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

    const bubble = root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!;
    expect(bubble.getAttribute("aria-label")).toBe("Notifications: 5 unread");
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("5");
    expect(root.querySelector(".sp-notifier-peek")).toBeNull();
    expect(root.classList.contains("is-open")).toBe(false);

    bubble.click();
    await wait(0);
    expect(root.classList.contains("is-compact")).toBe(true);
    const panel = root.querySelector(".sp-notifier-panel")!;
    expect(panel.textContent).toContain("Recommended next");
    expect(panel.querySelector(".sp-notifier-recommend")?.textContent).toContain("Claim conversation");
    expect(panel.querySelector(".sp-notifier-recommend")?.textContent).toContain("nadie la ha reclamado");
    expect(panel.textContent).toContain("Relevant alerts can interrupt you.");
    expect(panel.textContent).toContain("Chatwoot");
    expect(panel.querySelectorAll(".sp-notifier-item").length).toBeGreaterThanOrEqual(4);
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

    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".sp-notifier-panel")!;
    buttonByText(panel, "Open in Chat")!.click();
    await wait(20);

    expect(opened).toHaveLength(1);
    expect(opened[0]!.target.path).toBe("/chat/launch");
    expect(opened[0]!.target.source).toBe("chat");
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("4");
    expect(root.classList.contains("is-compact")).toBe(false);
    unmount(root);
  });

  test("a quick action delegates to the source, removes the notice and updates the recommendation", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".sp-notifier-panel")!;
    buttonByText(panel, "Claim conversation")!.click();
    await wait(40);

    expect(panel.querySelector(".sp-notifier-feedback")?.textContent).toContain(
      "Conversation claimed in Chatwoot.",
    );
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("4");
    expect(panel.querySelector(".sp-notifier-recommend")?.textContent).toContain("Factura duplicada de marzo");
    expect(panel.textContent).not.toContain("Conversación sin responder: Carlos Méndez");
    unmount(root);
  });

  test("live notices peek while closed, respect Focus, and can be dismissed", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    demo.chat.push(liveNotice({ id: "live-high", groupKey: "live-high", title: "Nueva mención urgente" }));
    await wait(0);
    let peek = root.querySelector(".sp-notifier-peek");
    expect(peek).not.toBeNull();
    expect(peek?.textContent).toContain("Nueva mención urgente");
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("6");
    root.querySelector<HTMLButtonElement>(".sp-notifier-peek-close")!.click();
    await wait(0);
    expect(root.querySelector(".sp-notifier-peek")).toBeNull();

    // Switch to Focus from the compact panel's mode selector.
    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".sp-notifier-panel")!;
    panel.querySelector<HTMLButtonElement>(".sp-notifier-mode-select .sp-select-trigger")!.click();
    await wait(0);
    const focusOption = Array.from(document.querySelectorAll<HTMLElement>(".sp-select-option")).find(
      (option) => option.textContent?.trim() === "Focus",
    );
    expect(focusOption).toBeDefined();
    focusOption!.click();
    await wait(0);
    expect(root.classList.contains("mode-focus")).toBe(true);
    expect(panel.textContent).toContain("Only critical alerts interrupt you.");

    // Close the panel; a high-priority notice is muted, a critical one peeks through.
    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    demo.chat.push(liveNotice({ id: "focus-high", groupKey: "focus-high", title: "Aviso alto en enfoque", priority: "high" }));
    await wait(0);
    expect(root.querySelector(".sp-notifier-peek")).toBeNull();
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("7");

    demo.chat.push(
      liveNotice({
        id: "focus-critical",
        groupKey: "focus-critical",
        title: "Crítico en enfoque",
        priority: "critical",
        actions: [{ id: "open-chat", label: "Open in Chat", kind: "open", primary: true }],
      }),
    );
    await wait(0);
    peek = root.querySelector(".sp-notifier-peek");
    expect(peek).not.toBeNull();
    expect(peek?.textContent).toContain("Crítico en enfoque");
    unmount(root);
  });

  test("the full center adds search, source and state filters, back navigation and Escape", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    buttonByText(root.querySelector(".sp-notifier-panel")!, "View all notifications")!.click();
    await wait(0);
    expect(root.classList.contains("is-full")).toBe(true);
    const center = root.querySelector(".sp-notifier-center")!;
    expect(center.textContent).toContain("Notification center");
    expect(center.querySelectorAll(".sp-notifier-item").length).toBe(5);

    const search = center.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = "duplicada";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(0);
    expect(center.querySelectorAll(".sp-notifier-item").length).toBe(1);
    expect(center.querySelector(".sp-notifier-item")?.textContent).toContain("Factura duplicada de marzo");

    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(0);
    filterByText(center.querySelector(".sp-notifier-filters")!, "Snoozed")!.click();
    await wait(0);
    expect(center.querySelectorAll(".sp-notifier-item").length).toBe(0);
    expect(center.querySelector(".sp-notifier-empty")?.textContent).toContain("No notifications match these filters.");
    filterByText(center.querySelector(".sp-notifier-filters")!, "All")!.click();
    await wait(0);
    expect(center.querySelectorAll(".sp-notifier-item").length).toBe(5);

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

    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".sp-notifier-panel")!;
    const item = panel.querySelector(".sp-notifier-item")!;
    const title = item.querySelector(".sp-notifier-item-title")!.textContent!;
    buttonByText(item, "Snooze 1 hour")!.click();
    await wait(20);
    expect(panel.querySelectorAll(".sp-notifier-item").length).toBe(3);
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("4");

    buttonByText(panel, "View all notifications")!.click();
    await wait(0);
    const center = root.querySelector(".sp-notifier-center")!;
    filterByText(center.querySelector(".sp-notifier-filters")!, "Snoozed")!.click();
    await wait(0);
    const snoozed = center.querySelectorAll(".sp-notifier-item");
    expect(snoozed.length).toBe(1);
    expect(snoozed[0]!.textContent).toContain(title);
    buttonByText(snoozed[0]!, "Wake now")!.click();
    await wait(20);
    expect(center.querySelectorAll(".sp-notifier-item").length).toBe(0);
    expect(center.querySelector(".sp-notifier-filters")?.textContent).toContain("Snoozed0");
    unmount(root);
  });

  test("mark all read clears the bubble badge without hiding pending notices", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    root.querySelector<HTMLButtonElement>(".sp-notifier-bubble")!.click();
    await wait(0);
    const panel = root.querySelector(".sp-notifier-panel")!;
    buttonByText(panel, "Mark all read")!.click();
    await wait(0);
    expect(root.querySelector(".sp-notifier-badge")?.textContent).toBe("");
    expect(panel.querySelector(".sp-notifier-feedback")?.textContent).toContain("marked as read");
    expect(panel.querySelectorAll(".sp-notifier-item").length).toBeGreaterThan(0);
    unmount(root);
  });
});
