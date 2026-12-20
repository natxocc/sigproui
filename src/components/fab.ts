import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { watchScroll } from "../core/scroller.ts";
import { t } from "../lang/index.ts";

export type FabDirection = "up" | "down";

export interface FabProps {
  /** Arrow direction. Default "up". Ignored in scrollTop mode (always up). */
  direction?: PropValue<FabDirection>;
  /** Show/hide with a fade + slide transition. Default true. */
  visible?: PropValue<boolean>;
  /**
   * Back-to-top mode: `true` reveals the button after 400px of scroll; a
   * number sets a custom threshold. Tracks the window and any scrollable
   * container holding the button, then smooth-scrolls that scroller to top.
   */
  scrollTop?: boolean | number;
  /** Accessible name (aria-label). Defaults to "Back to top" in scrollTop mode. */
  label?: PropValue<string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ARROWS: Record<FabDirection, () => Element> = {
  up: () =>
    h(
      "svg",
      { viewBox: "0 0 24 24", width: "20", height: "20", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      [h("path", { d: "M12 19V5" }), h("path", { d: "m5 12 7-7 7 7" })],
    ),
  down: () =>
    h(
      "svg",
      { viewBox: "0 0 24 24", width: "20", height: "20", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
      [h("path", { d: "M12 5v14" }), h("path", { d: "m19 12-7 7-7-7" })],
    ),
};

/**
 * Fab — floating action button: a circular icon button with an arrow.
 *
 * The primitive behind ScrollTop (its `scrollTop` mode) and Chat's
 * jump-to-latest button. It owns shape, show/hide transition and the arrow;
 * positioning is up to you (it has no `position` of its own), via the `class`
 * prop or inline styles. Extra content (badges, counters) goes in as children
 * — position them relative to the button by making it positioned first.
 *
 *   Fab({ direction: "down", visible: () => !atBottom(), onclick: jump })
 *   Fab({ scrollTop: 400 }) // back-to-top button with fixed viewport docking
 */
export function Fab(props: FabProps = {}, ...children: Child[]): Element {
  const {
    direction,
    visible = true,
    scrollTop = false,
    label,
    class: cls,
    onclick: userOnClick,
    ...rest
  } = props;

  const scrollMode = typeof scrollTop === "number" ? true : scrollTop === true;
  const threshold = typeof scrollTop === "number" ? scrollTop : 400;
  const scrollVisible = signal(false);
  let activeScroller: Element | null = null;

  const baseVisible = (): boolean =>
    typeof visible === "function" ? Boolean((visible as () => boolean)()) : visible !== false;
  const shown = (): boolean => (scrollMode ? scrollVisible() : true) && baseVisible();

  const dir = (): FabDirection => {
    if (scrollMode) return "up";
    return typeof direction === "function"
      ? (direction as () => FabDirection)()
      : (direction ?? "up");
  };

  const aria = label != null
    ? { "aria-label": label }
    : scrollMode
      ? { "aria-label": t("sp.backToTop") }
      : {};

  const el = h(
    "button",
    {
      type: "button",
      ...rest,
      ...aria,
      class: mergeClass(
        () => cn("sp-fab", scrollMode && "sp-fab--scroll-top", shown() && "is-visible"),
        cls,
      ),
      onclick: (e: MouseEvent) => {
        (userOnClick as ((ev: MouseEvent) => void) | undefined)?.(e);
        if (!scrollMode) return;
        const reduce =
          typeof matchMedia !== "undefined" &&
          matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
        if (activeScroller) activeScroller.scrollTo({ top: 0, behavior });
        else window.scrollTo({ top: 0, behavior });
      },
    },
    [() => ARROWS[dir()](), ...children],
  );

  if (typeof window !== "undefined" && scrollMode) {
    if (window.scrollY > threshold) scrollVisible(true);
    const cleanup = watchScroll(el, (y, tgt) => {
      scrollVisible(y > threshold);
      activeScroller =
        tgt === document || tgt === window ? null : (tgt as Element);
    });
    ((el as unknown as { _cln?: (() => void)[] })._cln ??= []).push(cleanup);
  }

  return el;
}