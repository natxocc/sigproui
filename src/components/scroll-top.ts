import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { watchScroll } from "../core/scroller.ts";
import { t } from "../lang/index.ts";

export interface ScrollTopProps {
  /** Scroll position (px) at which the button appears. Default: 400. */
  threshold?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ARROW_UP = () =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [h("path", { d: "M12 19V5" }), h("path", { d: "m5 12 7-7 7 7" })],
  );

/**
 * ScrollTop — floating back-to-top button.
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

  const el = h(
    "button",
    {
      type: "button",
      ...rest,
      class: mergeClass(() => cn("sp-scroll-top", visible() && "is-visible"), cls),
      "aria-label": t("backToTop"),
      onclick: () => {
        const reduce =
          typeof matchMedia !== "undefined" &&
          matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
        if (activeScroller) activeScroller.scrollTo({ top: 0, behavior });
        else window.scrollTo({ top: 0, behavior });
      },
    },
    ARROW_UP(),
  );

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