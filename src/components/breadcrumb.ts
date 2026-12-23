import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";
import { Icon } from "./icon.ts";

export interface BreadcrumbItem {
  label: Child;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  /** Custom separator (defaults to a chevron). */
  separator?: Child;
  /** Called when a navigable crumb is activated (with `href` and not the last
   *  item). Call `event.preventDefault()` to handle SPA navigation yourself;
   *  modified clicks (Ctrl/Cmd/Shift/Alt) stay native. */
  onNavigate?: (item: BreadcrumbItem, index: number, event: MouseEvent) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Breadcrumb — accessible trail of links. */
export function Breadcrumb(props: BreadcrumbProps): Element {
  const { items, separator, onNavigate, class: cls, ...rest } = props;
  const sep = (): Child => {
    if (separator === undefined)
      return Icon({ name: "chevron-right", size: 14, class: "ig-breadcrumb-sep" });
    return separator instanceof Node ? (separator.cloneNode(true) as Child) : separator;
  };

  return h(
    "nav",
    { "aria-label": t("ig.breadcrumb"), ...rest, class: mergeClass("ig-breadcrumb", cls) },
    h(
      "ol",
      { class: "ig-breadcrumb-list" },
      items.map((item, i) => {
        const last = i === items.length - 1;
        return h("li", { class: "ig-breadcrumb-item" }, [
          last || !item.href
            ? h(
                "span",
                {
                  class: "ig-breadcrumb-page",
                  "aria-current": last ? "page" : undefined,
                },
                item.label,
              )
            : h(
                "a",
                {
                  class: "ig-breadcrumb-link",
                  href: item.href,
                  onclick: (event: MouseEvent) => {
                    if (
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    ) return;
                    onNavigate?.(item, i, event);
                  },
                },
                item.label,
              ),
          last ? null : sep(),
        ]);
      }),
    ),
  );
}
