import { h } from "sigpro";
import { cn } from "../core/cn.ts";
import { Icon } from "./icon.ts";

/* ==========================================================================
   Internal pager parts shared by Carousel and Viewer: a row of position dots
   and a directional arrow button. Geometry lives in the shared CSS rules
   (.sp-pager-dots / .sp-pager-dot); each component skins them with its own
   classes. Not exported publicly.
   ========================================================================== */

export interface PagerDotsOptions {
  /** Reactive number of dots. */
  count: () => number;
  /** Reactive selected index. */
  index: () => number;
  onSelect: (index: number) => void;
  /** Accessible label per dot. */
  label: (index: number, count: number) => string;
  /** Extra class for the dots container (component skin). */
  class?: string;
  /** Extra class for each dot (component skin). */
  dotClass?: string;
  /** Hide the whole row when there are fewer than two items. */
  hideWhenSingle?: boolean;
}

/** Row of position dots, rebuilt reactively when `count` changes. */
export function pagerDots(opts: PagerDotsOptions): HTMLElement {
  return h(
    "div",
    {
      class: () =>
        cn(
          "sp-pager-dots",
          opts.class,
          opts.hideWhenSingle && opts.count() < 2 && "sp-pager-dots--hidden",
        ),
    },
    () =>
      Array.from({ length: opts.count() }, (_, i) =>
        h("button", {
          type: "button",
          class: () =>
            cn("sp-pager-dot", opts.dotClass, opts.index() === i && "is-active"),
          "aria-label": () => opts.label(i, opts.count()),
          "aria-current": () => (opts.index() === i ? "true" : undefined),
          onclick: () => opts.onSelect(i),
        }),
      ),
  ) as HTMLElement;
}

export interface PagerArrowOptions {
  dir: "left" | "right";
  onSelect: () => void;
  /** Accessible label (reactive). */
  label: () => string;
  /** Extra class for the arrow button (component skin/position). */
  class?: string;
  /** Reactive disabled state. */
  disabled?: () => boolean;
  /** Icon size in px. Default 16. */
  size?: number;
}

/** Directional arrow button (chevron icon) for paging. */
export function pagerArrow(opts: PagerArrowOptions): Element {
  return h(
    "button",
    {
      type: "button",
      class: () => cn("sp-pager-arrow", opts.class),
      "aria-label": opts.label,
      disabled: () => opts.disabled?.() ?? false,
      onclick: opts.onSelect,
    },
    Icon({
      name: opts.dir === "left" ? "chevron-left" : "chevron-right",
      size: opts.size ?? 16,
    }),
  );
}