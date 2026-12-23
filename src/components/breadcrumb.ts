import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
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
      return Icon({ name: "chevron-right", size: 14, class: "sp-breadcrumb-sep" });
    return separator instanceof Node ? (separator.cloneNode(true) as Child) : separator;
  };

  return h(
    "nav",
    { "aria-label": t("sp.breadcrumb"), ...rest, class: mergeClass("sp-breadcrumb", cls) },
    h(
      "ol",
      { class: "sp-breadcrumb-list" },
      items.map((item, i) => {
        const last = i === items.length - 1;
        return h("li", { class: "sp-breadcrumb-item" }, [
          last || !item.href
            ? h(
                "span",
                {
                  class: "sp-breadcrumb-page",
                  "aria-current": last ? "page" : undefined,
                },
                item.label,
              )
            : h(
                "a",
                {
                  class: "sp-breadcrumb-link",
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
