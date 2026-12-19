import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { t } from "../lang/index.ts";

export interface ChatScrollProps {
  /** Distance (px) from the bottom that still counts as "pinned". Default: 64. */
  threshold?: PropValue<number>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ARROW_DOWN = () =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "18",
      height: "18",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [h("path", { d: "M12 5v14" }), h("path", { d: "m19 12-7 7-7-7" })],
  );

/**
 * ChatScroll — scroll container that sticks to the bottom while new content
 * arrives, unless the user has scrolled up. When unpinned it counts added
 * elements and offers a jump-to-latest button with the unread badge.
 *
 *   ChatScroll({ class: "h-96" }, () => messages().map(Message))
 */
export function ChatScroll(props: ChatScrollProps = {}, ...children: Child[]): Element {
  const { threshold = 64, class: cls, ...rest } = props as ChatScrollProps;
  const atBottom = signal(true);
  const unread = signal(0);

  // Guards the smooth scroll started by the jump button so intermediate
  // positions don't immediately re-show it. Cancelled by user input.
  let autoScrolling = false;
  let stickPending = false;

  const thresholdOf = (): number =>
    typeof threshold === "function" ? (threshold as () => number)() : threshold;

  const area = h("div", { class: "sp-chat-scroll-area" }, children);

  const badge = h(
    "span",
    { class: "sp-chat-scroll-count", hidden: () => unread() === 0 },
    () => String(unread()),
  );

  const jump = h(
    "button",
    {
      type: "button",
      class: "sp-chat-scroll-jump",
      hidden: () => atBottom(),
      "aria-label": t("scrollToLatest"),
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
    [ARROW_DOWN(), badge],
  );

  const el = h(
    "div",
    { ...rest, class: mergeClass("sp-chat-scroll", cls) },
    [area, jump],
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
    // the bottom otherwise (rAF-coalesced so bursts stick once).
    const observer = new MutationObserver((mutations) => {
      let added = 0;
      for (const m of mutations) {
        for (const node of m.addedNodes) if (node.nodeType === 1) added++;
      }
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