import { h } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { Button } from "./button.ts";
import { DropdownMenu } from "./dropdown-menu.ts";
import type { MenuEntry } from "./menu.ts";

export interface MenubarMenu {
  label: string;
  items: MenuEntry[];
}

export interface MenubarProps {
  menus: MenubarMenu[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Menubar — application menu bar built from DropdownMenus. */
export function Menubar(props: MenubarProps): Element {
  const { menus, class: cls, ...rest } = props;
  return h(
    "div",
    { role: "menubar", ...rest, class: mergeClass("sp-menubar", cls) },
    menus.map((menu) =>
      DropdownMenu({
        trigger: Button(
          { variant: "ghost", size: "sm", class: "sp-menubar-trigger" },
          menu.label,
        ),
        items: menu.items,
        align: "start",
        sideOffset: 4,
      }),
    ),
  );
}
