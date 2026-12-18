import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { watchScroll } from "../core/scroller.ts";

/** Scroll behavior modes for the NavBar. */
export type NavBarScrollMode = "hide" | "compact" | "line";

export interface NavBarProps {
  /** Content on the left. */
  start?: Child | Child[];
  /** Content in the middle. */
  center?: Child | Child[];
  /** Content on the right. */
  end?: Child | Child[];
  /** Keeps the bar fixed to the top while scrolling. */
  sticky?: boolean;
  /**
   * Scroll behavior (implies sticky positioning):
   * - "hide": hides when scrolling down, reappears when scrolling up.
   * - "compact": densifies the bar (smaller height + shadow) once scrolled.
   * - "line": shows a reading-progress line along the bottom edge.
   */
  onScroll?: NavBarScrollMode;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Pixels of downward scroll required before hiding (hysteresis band). */
const HIDE_THRESHOLD = 10;
/** Scroll position at which the compact mode kicks in. */
const COMPACT_THRESHOLD = 16;

/**
 * NavBar — flexible top bar wrapper.
 *
 *   NavBar({
 *     start: [Button(...), "Logo"],
 *     center: [NavigationMenu(...)],
 *     end: [Avatar(...), Button(...)],
 *     onScroll: "hide",
 *   })
 */
export function NavBar(props: NavBarProps = {}): Element {
  const { start, center, end, sticky = false, onScroll, class: cls, ...rest } = props;

  const hidden = signal(false);
  const compacted = signal(false);
  const progress = signal(0);

  const el = h(
    "header",
    {
      ...rest,
      class: mergeClass(
        () =>
          cn(
            "sp-navbar",
            (sticky || onScroll) && "sp-navbar--sticky",
            onScroll === "hide" && hidden() && "sp-navbar--hidden",
            onScroll === "compact" && compacted() && "sp-navbar--compact",
          ),
        cls,
      ),
    },
    [
      h("div", { class: "sp-navbar-inner" }, [
        start != null ? h("div", { class: "sp-navbar-start" }, start) : null,
        center != null ? h("div", { class: "sp-navbar-center" }, center) : null,
        end != null ? h("div", { class: "sp-navbar-end" }, end) : null,
      ]),
      onScroll === "line"
        ? h("div", {
            class: "sp-navbar-progress",
            style: () => `width:${(progress() * 100).toFixed(3)}%`,
          })
        : null,
    ],
  );

  if (onScroll && typeof window !== "undefined") {
    const lastByTarget = new Map<EventTarget, number>();
    let acc = 0; // signed scroll accumulation since the last state change

    const cleanup = watchScroll(el, (y, tgt) => {
      let last = lastByTarget.get(tgt);
      if (last == null) lastByTarget.set(tgt, y); // seed baseline on first event
      const dy = y - (last ?? y);
      lastByTarget.set(tgt, y);
      if (dy === 0) return;

      if (onScroll === "hide") {
        acc += dy;
        // Show when scrolling up or back at the top; hide after a downward hysteresis band.
        if (hidden() && (acc < -HIDE_THRESHOLD || y <= 0)) {
          hidden(false);
          acc = 0;
        } else if (!hidden() && acc > HIDE_THRESHOLD) {
          hidden(true);
          acc = 0;
        }
      }

      if (onScroll === "compact") compacted(y > COMPACT_THRESHOLD);

      if (onScroll === "line") {
        const scroller = tgt === document ? document.documentElement : (tgt as Element);
        const max =
          tgt === document
            ? scroller.scrollHeight - window.innerHeight
            : scroller.scrollHeight - scroller.clientHeight;
        progress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
      }
    });

    ((el as unknown as { _cln?: (() => void)[] })._cln ??= []).push(cleanup);
  }

  return el;
}