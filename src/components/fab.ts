import { h, signal } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Icon } from "./icon.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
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
  up: () => Icon({ name: "arrow-up", size: 20 }),
  down: () => Icon({ name: "arrow-down", size: 20 }),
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
    readProp(visible, true) !== false;
  const shown = (): boolean => (scrollMode ? scrollVisible() : true) && baseVisible();

  const dir = (): FabDirection => {
    if (scrollMode) return "up";
    return readProp(direction, "up");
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
    onCleanup(el, cleanup);
  }

  return el;
}