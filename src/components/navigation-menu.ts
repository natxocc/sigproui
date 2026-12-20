import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { DropdownMenu } from "./dropdown-menu.ts";
import type { MenuEntry } from "./menu.ts";
import { t } from "../lang/index.ts";

export interface NavigationItem {
  label: string;
  href?: string;
  active?: boolean;
  /** Optional dropdown submenu. */
  items?: MenuEntry[];
}

export interface NavigationMenuProps {
  items: NavigationItem[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** NavigationMenu — horizontal nav with optional dropdown sections. */
export function NavigationMenu(props: NavigationMenuProps): Element {
  const { items, class: cls, ...rest } = props;
  return h(
    "nav",
    { "aria-label": t("sp.mainNavigation"), ...rest, class: mergeClass("sp-navmenu", cls) },
    h(
      "ul",
      { class: "sp-navmenu-list" },
      items.map((item) =>
        h(
          "li",
          { class: "sp-navmenu-item" },
          item.items && item.items.length > 0
            ? DropdownMenu({
                trigger: h(
                  "button",
                  {
                    type: "button",
                    class: cn("sp-navmenu-link sp-navmenu-trigger", item.active && "is-active"),
                  },
                  [item.label, h("svg", { width:"14", height:"14", viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", "stroke-width":"2", "stroke-linecap":"round", "stroke-linejoin":"round", "aria-hidden":"true", style:"margin-left:0.25rem; opacity:.7;" }, h("path", { d:"m6 9 6 6 6-6" }))],
                ),
                items: item.items,
                align: "start",
                sideOffset: 4,
              })
            : h(
                "a",
                {
                  class: cn("sp-navmenu-link", item.active && "is-active"),
                  href: item.href ?? "#",
                  "aria-current": item.active ? "page" : undefined,
                },
                item.label,
              ),
        ),
      ),
    ),
  );
}
