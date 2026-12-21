import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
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
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Breadcrumb — accessible trail of links. */
export function Breadcrumb(props: BreadcrumbProps): Element {
  const { items, separator, class: cls, ...rest } = props;
  const sep =
    separator ??
    Icon({ name: "chevron-right", size: 14, class: "sp-breadcrumb-sep" });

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
            : h("a", { class: "sp-breadcrumb-link", href: item.href }, item.label),
          last ? null : sep,
        ]);
      }),
    ),
  );
}
