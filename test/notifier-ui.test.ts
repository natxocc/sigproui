import { describe, expect, test } from "bun:test";
import { unmount } from "ignajs";
import { locale } from "../src/lang/index.ts";
import { Notifier } from "../src/apps/notifier.ts";
import { createNotifierDemo } from "../src/apps/notifier-demo.ts";
import type { NotifierTarget } from "../src/apps/notifier-model.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

function buttonByText(root: ParentNode, text: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
    (button) => button.textContent?.replace(/\s+/g, " ").trim() === text,
  );
}

function openPanel(root: Element): Element {
  root.querySelector<HTMLButtonElement>(".ig-notifier-trigger")!.click();
  return root.querySelector(".ig-notifier-panel")!;
}

describe("Notifier component", () => {
  test("shows a bell with the unread count and opens the list of summaries", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    const trigger = root.querySelector<HTMLButtonElement>(".ig-notifier-trigger")!;
    expect(trigger.getAttribute("aria-label")).toBe("Notifications: 5 unread");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("5");
    expect(root.classList.contains("is-open")).toBe(false);

    const panel = openPanel(root);
    await wait(0);
    expect(root.classList.contains("is-open")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(panel.textContent).toContain("5 unread");
    expect(panel.querySelectorAll(".ig-notifier-item")).toHaveLength(5);
    expect(panel.textContent).toContain("Chatwoot");
    expect(panel.textContent).toContain("Factura duplicada de marzo");
    expect(panel.querySelector(".ig-notifier-item.is-unread")).not.toBeNull();
    unmount(root);
  });

  test("opens a notice target through the host and closes the panel", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const opened: Array<{ target: NotifierTarget; title: string }> = [];
    const root = Notifier({
      sources: demo.sources,
      onOpen: (target, notice) => opened.push({ target, title: notice.title }),
    });
    document.body.appendChild(root);
    await wait(0);

    const panel = openPanel(root);
    await wait(0);
    const main = Array.from(panel.querySelectorAll<HTMLButtonElement>(".ig-notifier-item-main")).find((button) =>
      button.textContent?.includes("@Mara te ha mencionado"),
    )!;
    main.click();
    await wait(0);

    expect(opened).toHaveLength(1);
    expect(opened[0]!.target.path).toBe("/chat/launch");
    expect(opened[0]!.target.source).toBe("chat");
    expect(opened[0]!.title).toContain("@Mara");
    expect(root.classList.contains("is-open")).toBe(false);
    unmount(root);
  });

  test("a quick action delegates to the source and updates the badge from its new list", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    const panel = openPanel(root);
    await wait(0);
    buttonByText(panel, "Claim conversation")!.click();
    await wait(20);

    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("4");
    expect(panel.querySelectorAll(".ig-notifier-item")).toHaveLength(4);
    expect(panel.textContent).not.toContain("Conversación sin responder: Carlos Méndez");
    expect(panel.querySelector(".ig-notifier-feedback")).toBeNull();
    unmount(root);
  });

  test("live source changes and retractions refresh the bell", async () => {
    const demo = createNotifierDemo({ now: Date.now() });
    const root = Notifier({ sources: demo.sources });
    document.body.appendChild(root);
    await wait(0);

    demo.chat.push({
      id: "live-1",
      title: "Nueva mención urgente",
      body: "Tienes una mención pendiente en Chat.",
      priority: "high",
      createdAt: Date.now(),
      target: { path: "/chat/live", label: "Chat" },
    });
    await wait(0);
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("6");

    const panel = root.querySelector(".ig-notifier-panel")!;
    expect(panel.textContent).toContain("Nueva mención urgente");

    demo.chat.retract("live-1");
    await wait(0);
    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("5");
    expect(panel.textContent).not.toContain("Nueva mención urgente");
    unmount(root);
  });

  test("empty sources show a caught-up state and no badge", async () => {
    const root = Notifier({ sources: [] });
    document.body.appendChild(root);
    await wait(0);

    expect(root.querySelector(".ig-notifier-badge")?.textContent).toBe("");
    const panel = openPanel(root);
    await wait(0);
    expect(panel.querySelector(".ig-notifier-empty")?.textContent).toContain("You're all caught up");
    unmount(root);
  });

  test("Escape and outside clicks close the panel; action errors stay in the panel", async () => {
    const root = Notifier({
      sources: [
        {
          id: "broken",
          name: "Broken",
          list: () => [
            {
              id: "b1",
              title: "Fallo",
              createdAt: Date.now(),
              actions: [{ id: "run", label: "Run" }],
            },
          ],
          execute: () => {
            throw new Error("No se pudo");
          },
        },
      ],
    });
    document.body.appendChild(root);
    await wait(0);

    let panel = openPanel(root);
    await wait(0);
    buttonByText(panel, "Run")!.click();
    await wait(20);
    expect(panel.querySelector(".ig-notifier-feedback")?.textContent).toContain("No se pudo");

    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(0);
    expect(root.classList.contains("is-open")).toBe(false);

    panel = openPanel(root);
    await wait(0);
    document.body.click();
    await wait(0);
    expect(root.classList.contains("is-open")).toBe(false);
    unmount(root);
  });
});
