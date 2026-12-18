import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { watchScroll } from "../core/scroller.ts";

export interface NavBarProps {
  /** Content on the left. */
  start?: Child | Child[];
  /** Content in the middle. */
  center?: Child | Child[];
  /** Content on the right. */
  end?: Child | Child[];
  /** Keeps the bar fixed to the top while scrolling. Default: true. */
  sticky?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Scroll position at which the compact state kicks in. */
const COMPACT_THRESHOLD = 16;

/**
 * NavBar — flexible top bar wrapper, scroll-aware by default: once scrolled it
 * compacts and a reading-progress line runs along its bottom edge.
 *
 *   NavBar({
 *     start: [Button(...), "Logo"],
 *     center: [NavigationMenu(...)],
 *     end: [Avatar(...), Button(...)],
 *   })
 */
export function NavBar(props: NavBarProps = {}): Element {
  const { start, center, end, sticky = true, class: cls, ...rest } = props;

  const compacted = signal(false);
  const ratio = signal(0);

  const el = h(
    "header",
    {
      ...rest,
      class: mergeClass(() => cn("sp-navbar", sticky && "sp-navbar--sticky", compacted() && "sp-navbar--compact"), cls),
    },
    [
      h("div", { class: "sp-navbar-inner" }, [
        start != null ? h("div", { class: "sp-navbar-start" }, start) : null,
        center != null ? h("div", { class: "sp-navbar-center" }, center) : null,
        end != null ? h("div", { class: "sp-navbar-end" }, end) : null,
      ]),
      h("div", {
        class: "sp-navbar-progress",
        style: () => `width:${(ratio() * 100).toFixed(3)}%`,
      }),
    ],
  );

  if (typeof window !== "undefined") {
    const apply = (y: number, max: number): void => {
      compacted(y > COMPACT_THRESHOLD);
      ratio(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
    };

    // Seed in case the page loads already scrolled (history restoration).
    if (window.scrollY > 0) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      apply(window.scrollY, max);
    }

    const cleanup = watchScroll(el, (y, tgt) => {
      const scroller = tgt === document ? document.documentElement : (tgt as Element);
      const max =
        tgt === document
          ? scroller.scrollHeight - window.innerHeight
          : scroller.scrollHeight - scroller.clientHeight;
      apply(y, max);
    });

    ((el as unknown as { _cln?: (() => void)[] })._cln ??= []).push(cleanup);
  }

  return el;
}