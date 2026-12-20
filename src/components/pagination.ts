import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";
import { cva } from "../core/variants.ts";

const paginationStyles = cva("sp-pagination", {
  variants: {
    size: {
      sm: "sp-pagination--sm",
      lg: "sp-pagination--lg",
    },
  },
});

export type PaginationSize = "sm" | "default" | "lg";

export interface PaginationProps {
  page: PropValue<number>;
  /** Total number of pages (>= 1). */
  pageCount: number | (() => number);
  onPageChange?: (page: number) => void;
  /** How many numbered buttons to show around the current page. */
  siblings?: number;
  size?: PropValue<PaginationSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ELLIPSIS = "ellipsis";

/**
 * Page window for pagination. Fixed slot count so arrows/edges don't jump.
 * Ellipsis is shown only when there is a real gap.
 */
function pageRange(
  current: number,
  total: number,
  siblings: number,
): (number | typeof ELLIPSIS)[] {
  const windowSize = siblings * 2 + 1;
  // Fixed layout: [1, slot, ...window..., slot, total] = windowSize + 4
  if (total <= windowSize + 4) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const showLeft = current > 2 + siblings;
  const showRight = current < total - (1 + siblings);

  if (!showLeft && showRight) {
    // Near start: 1,2,3,4,5,...,total (no left ellipsis; extra page on right)
    const end = 1 + (windowSize + 1);
    const out: (number | typeof ELLIPSIS)[] = [];
    for (let p = 1; p <= end; p++) out.push(p);
    out.push(ELLIPSIS, total);
    return out;
  }

  if (showLeft && !showRight) {
    // Near end: 1,...,8,9,10,11,12 (no right ellipsis; extra page on left)
    const start = total - (windowSize + 1);
    const out: (number | typeof ELLIPSIS)[] = [1, ELLIPSIS];
    for (let p = start; p <= total; p++) out.push(p);
    return out;
  }

  // Middle: 1,...,4,5,6,...,12
  const start = current - siblings;
  const end = current + siblings;
  const out: (number | typeof ELLIPSIS)[] = [1, ELLIPSIS];
  for (let p = start; p <= end; p++) out.push(p);
  out.push(ELLIPSIS, total);
  return out;
}

/** Pagination — page numbers with previous/next controls. */
export function Pagination(props: PaginationProps): Element {
  const {
    page,
    pageCount,
    onPageChange,
    siblings = 1,
    size,
    class: cls,
    ...rest
  } = props;
  const count = (): number =>
    Math.max(1, typeof pageCount === "function" ? pageCount() : pageCount);
  const read = (): number =>
    Math.min(Math.max(typeof page === "function" ? page() : page, 1), count());

  const go = (p: number): void => {
    const next = Math.min(Math.max(p, 1), count());
    if (next !== read()) onPageChange?.(next);
  };

  return h(
    "nav",
    {
      "aria-label": t("sp.pagination"),
      ...rest,
      // Expose the digit count of the largest page number so every numbered
      // button can share one fixed width (see .sp-pagination-num in CSS).
      style: (): Record<string, string> => ({
        "--sp-pagination-digits": `${String(count()).length}`,
      }),
      class: mergeClass(paginationStyles({ size }), cls),
    },
    h("ul", { class: "sp-pagination-list" }, [
      h("li", {}, [
        h(
          "button",
          {
            type: "button",
            class: "sp-pagination-btn",
            "aria-label": t("sp.previousPage"),
            disabled: () => read() <= 1,
            onclick: () => go(read() - 1),
          },
          "‹",
        ),
      ]),
      () => pageRange(read(), count(), siblings).map((p) =>
        p === ELLIPSIS
          ? h(
              "li",
              {},
              h("span", { class: "sp-pagination-ellipsis", "aria-hidden": "true" }, "…"),
            )
          : h("li", {}, [
              h(
                "button",
                {
                  type: "button",
                  class: "sp-pagination-btn sp-pagination-num",
                  "aria-current": () => (read() === p ? "page" : undefined),
                  onclick: () => go(p),
                },
                String(p),
              ),
            ]),
      ),
      h("li", {}, [
        h(
          "button",
          {
            type: "button",
            class: "sp-pagination-btn",
            "aria-label": t("sp.nextPage"),
            disabled: () => read() >= count(),
            onclick: () => go(read() + 1),
          },
          "›",
        ),
      ]),
    ]),
  );
}
