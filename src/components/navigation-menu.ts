import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { Button } from "./button.ts";
import { DropdownMenu } from "./dropdown-menu.ts";
import type { MenuEntry } from "./menu.ts";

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
    { "aria-label": "Navegación principal", ...rest, class: mergeClass("sp-navmenu", cls) },
    h(
      "ul",
      { class: "sp-navmenu-list" },
      items.map((item) =>
        h(
          "li",
          { class: "sp-navmenu-item" },
          item.items && item.items.length > 0
            ? DropdownMenu({
                trigger: Button(
                  {
                    variant: "ghost",
                    size: "sm",
                    class: cn("sp-navmenu-trigger", item.active && "is-active"),
                  },
                  item.label,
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
