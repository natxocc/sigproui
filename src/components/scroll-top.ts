import { signal } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { watchScroll } from "../core/scroller.ts";
import { t } from "../lang/index.ts";
import { Fab } from "./fab.ts";

export interface ScrollTopProps {
  /** Scroll position (px) at which the button appears. Default: 400. */
  threshold?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * ScrollTop — floating back-to-top button (a `Fab` with scroll awareness).
 *
 * Appears (fade + slide) once the page is scrolled past `threshold` px and
 * smooth-scrolls to the top on click. Position it with the `class` prop or
 * inline styles; by default it floats at the bottom-right corner.
 *
 *   ScrollTop({ threshold: 400 })
 */
export function ScrollTop(props: ScrollTopProps = {}): Element {
  const { threshold = 400, class: cls, ...rest } = props;
  const visible = signal(false);
  // Last scroller that moved (element or null for the viewport). Clicking the
  // button returns *that* scroller to the top.
  let activeScroller: Element | null = null;

  const el = Fab({
    direction: "up",
    visible,
    label: t("backToTop"),
    class: mergeClass("sp-scroll-top", cls),
    ...rest,
    onclick: () => {
      const reduce =
        typeof matchMedia !== "undefined" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
      if (activeScroller) activeScroller.scrollTo({ top: 0, behavior });
      else window.scrollTo({ top: 0, behavior });
    },
  });

  if (typeof window !== "undefined") {
    if (window.scrollY > threshold) visible(true); // history restoration
    const cleanup = watchScroll(el, (y, tgt) => {
      visible(y > threshold);
      activeScroller = tgt === document || tgt === window ? null : (tgt as Element);
    });
    ((el as unknown as { _cln?: (() => void)[] })._cln ??= []).push(cleanup);
  }

  return el;
}