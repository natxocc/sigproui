import { h } from "ignajs";
import type { PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { DropdownMenu } from "./dropdown-menu.ts";
import { Icon } from "./icon.ts";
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
    { "aria-label": t("ig.mainNavigation"), ...rest, class: mergeClass("ig-navmenu", cls) },
    h(
      "ul",
      { class: "ig-navmenu-list" },
      items.map((item) =>
        h(
          "li",
          { class: "ig-navmenu-item" },
          item.items && item.items.length > 0
            ? DropdownMenu({
                trigger: h(
                  "button",
                  {
                    type: "button",
                    class: cn("ig-navmenu-link ig-navmenu-trigger", item.active && "is-active"),
                  },
                  [item.label, Icon({ name: "chevron-down", size: 14, style: "margin-left:0.25rem; opacity:.7;" })],
                ),
                items: item.items,
                align: "start",
                sideOffset: 4,
              })
            : h(
                "a",
                {
                  class: cn("ig-navmenu-link", item.active && "is-active"),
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
