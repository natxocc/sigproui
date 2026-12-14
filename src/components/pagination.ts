import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface PaginationProps {
  page: PropValue<number>;
  /** Total number of pages (>= 1). */
  pageCount: number | (() => number);
  onPageChange?: (page: number) => void;
  /** How many numbered buttons to show around the current page. */
  siblings?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ELLIPSIS = "ellipsis";

function pageRange(
  current: number,
  total: number,
  siblings: number,
): (number | typeof ELLIPSIS)[] {
  const totalNumbers = siblings * 2 + 5;
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const left = Math.max(current - siblings, 1);
  const right = Math.min(current + siblings, total);
  const showLeft = left > 2;
  const showRight = right < total - 1;

  const out: (number | typeof ELLIPSIS)[] = [1];
  if (showLeft) out.push(ELLIPSIS);
  for (let p = Math.max(left, 2); p <= Math.min(right, total - 1); p++) out.push(p);
  if (showRight) out.push(ELLIPSIS);
  out.push(total);
  return out;
}

/** Pagination — page numbers with previous/next controls. */
export function Pagination(props: PaginationProps): Element {
  const {
    page,
    pageCount,
    onPageChange,
    siblings = 1,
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
      "aria-label": "pagination",
      ...rest,
      class: mergeClass("sp-pagination", cls),
    },
    h("ul", { class: "sp-pagination-list" }, [
      h("li", {}, [
        h(
          "button",
          {
            type: "button",
            class: "sp-pagination-btn",
            "aria-label": "Página anterior",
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
                  class: "sp-pagination-btn",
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
            "aria-label": "Página siguiente",
            disabled: () => read() >= count(),
            onclick: () => go(read() + 1),
          },
          "›",
        ),
      ]),
    ]),
  );
}
