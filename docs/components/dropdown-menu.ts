import { Button, DropdownMenu, toast } from "../../src/index.ts";
import type { DropdownMenuProps, MenuEntry } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const menuItems: MenuEntry[] = [
  { label: "Editar", shortcut: "⌘E", onSelect: () => toast("Editar") },
  { label: "Duplicar", shortcut: "⌘D", onSelect: () => toast("Duplicar") },
  "-",
  { label: "Mostrar barra lateral", checked: true },
  { label: "Archivar", disabled: true },
];

const dropdownProps = (v: Record<string, string>): DropdownMenuProps =>
  ({
    trigger: Button({ variant: "outline" }, "Acciones"),
    items: menuItems,
    side: v.side,
    align: v.align,
  }) as DropdownMenuProps;

export const dropdownMenuPage: ComponentPage = {
  id: "dropdown-menu",
  title: "DropdownMenu",
  description:
    "Menú con separadores, atajos, items marcables y navegación por teclado.",
  playground: {
    options: [
      {
        id: "side",
        label: "Lado",
        values: [{ value: "bottom" }, { value: "top" }],
      },
      {
        id: "align",
        label: "Alineación",
        values: [{ value: "start" }, { value: "center" }, { value: "end" }],
      },
    ],
    render: (v) => div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [DropdownMenu(dropdownProps(v))]),
    code: (v) =>
      `DropdownMenu(${propsCode({ ...dropdownProps(v), trigger: "Button(…)", items: "[…]" })})`,
  },
  options: [
    {
      name: "trigger",
      type: "Element",
      description: "Elemento que abre el menú.",
    },
    {
      name: "items",
      type: "MenuEntry[]",
      description:
        'Items con label, shortcut, checked, disabled y onSelect; "-" inserta un separador.',
    },
    {
      name: "side / align / sideOffset",
      type: "posición",
      description: "Lugar donde aparece el menú respecto al trigger.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra del panel.",
    },
  ],
};
