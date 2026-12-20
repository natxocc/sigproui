import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { t } from "../lang/index.ts";
import { Fab } from "./fab.ts";
import { Spinner } from "./spinner.ts";

export interface ChatProps {
  /** Typing row under the message list: `true` shows the bouncing dots, a
   * string shows dots + that text ("Ana is typing…"). */
  typing?: PropValue<boolean | string>;
  /** Distance (px) from the bottom that still counts as "pinned". Default: 64. */
  threshold?: PropValue<number>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Chat — the complete conversation kit in one component: a scroll area that
 * sticks to the bottom while new messages arrive (unless the user scrolled up
 * to read history), a jump-to-latest button with an unread counter, and an
 * optional typing row. Compose the message list yourself with Message; put
 * your composer (Input/Editor) outside, below the chat.
 *
 *   Chat({ typing: "Ana is typing…" }, () => msgs().map(Message))
 */
export function Chat(props: ChatProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as ChatProps; }
  const { typing, threshold = 64, class: cls, ...rest } = props as ChatProps;

  const atBottom = signal(true);
  const unread = signal(0);

  // Guards the smooth scroll started by the jump button so intermediate
  // positions don't immediately re-show it. Cancelled by user input.
  let autoScrolling = false;
  let stickPending = false;

  const thresholdOf = (): number =>
    typeof threshold === "function" ? (threshold as () => number)() : threshold;

  const typingValue = (): boolean | string | undefined =>
    typeof typing === "function" ? (typing as () => boolean | string | undefined)() : typing;

  const area = h("div", { class: "sp-chat-area" }, children);

  const count = h(
    "span",
    { class: "sp-chat-count", hidden: () => unread() === 0 },
    () => String(unread()),
  );

  const jump = Fab(
    {
      direction: "down",
      visible: () => !atBottom(),
      label: t("sp.scrollToLatest"),
      onclick: () => {
        autoScrolling = true;
        unread(0);
        const reduce =
          typeof matchMedia !== "undefined" &&
          matchMedia("(prefers-reduced-motion: reduce)").matches;
        area.scrollTo({ top: area.scrollHeight, behavior: reduce ? "auto" : "smooth" });
        setTimeout(() => { autoScrolling = false; }, 1200);
      },
    },
    count,
  );

  const view = h("div", { class: "sp-chat-view" }, [area, jump]);

  const typingRow = h(
    "span",
    { class: "sp-chat-typing", hidden: () => !typingValue() },
    [
      Spinner({ variant: "typing", label: () => (typeof typingValue() === "string" ? (typingValue() as string) : t("sp.typing")()) }),
      () => (typeof typingValue() === "string" ? h("span", {}, typingValue() as string) : null),
    ],
  );

  const el = h(
    "div",
    { ...rest, class: mergeClass("sp-chat", cls) },
    [view, typingRow],
  );

  if (typeof window !== "undefined") {
    const onScroll = (): void => {
      const dist = area.scrollHeight - area.scrollTop - area.clientHeight;
      if (dist <= thresholdOf()) {
        atBottom(true);
        unread(0);
        autoScrolling = false;
      } else if (!autoScrolling) {
        atBottom(false);
      }
    };
    const cancelAuto = (): void => { autoScrolling = false; };
    area.addEventListener("scroll", onScroll, { passive: true });
    area.addEventListener("wheel", cancelAuto, { passive: true });
    area.addEventListener("touchmove", cancelAuto, { passive: true });

    // Count elements added while the user is reading history; keep pinned to
    // the bottom otherwise (rAF-coalesced so bursts stick once). Lists are
    // re-rendered wholesale by the renderer (old nodes removed, all nodes
    // re-inserted), so count the net element delta per mutation target:
    // replacing 8 messages with 9 is +1 at the list container, while inner
    // removals from cleaning detached subtrees are clamped to 0 instead of
    // subtracting from the count.
    const observer = new MutationObserver((mutations) => {
      const perTarget = new Map<Node, number>();
      for (const m of mutations) {
        let delta = perTarget.get(m.target) ?? 0;
        for (const node of m.addedNodes) if (node.nodeType === 1) delta++;
        for (const node of m.removedNodes) if (node.nodeType === 1) delta--;
        perTarget.set(m.target, delta);
      }
      let added = 0;
      for (const delta of perTarget.values()) if (delta > 0) added += delta;
      if (added === 0) return;
      if (!atBottom()) {
        unread(unread() + added);
      } else if (!stickPending) {
        stickPending = true;
        requestAnimationFrame(() => {
          stickPending = false;
          area.scrollTop = area.scrollHeight;
        });
      }
    });
    observer.observe(area, { childList: true, subtree: true });

    // Seed state from whatever is already rendered (e.g. long history at top).
    requestAnimationFrame(onScroll);

    ((el as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
      area.removeEventListener("scroll", onScroll);
      area.removeEventListener("wheel", cancelAuto);
      area.removeEventListener("touchmove", cancelAuto);
      observer.disconnect();
    });
  }

  return el;
}