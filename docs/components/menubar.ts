import { Menubar, toast } from "../../src/index.ts";
import type { MenubarMenu } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const menus: MenubarMenu[] = [
  {
    label: "Archivo",
    items: [
      { label: "Nuevo", shortcut: "⌘N", onSelect: () => toast("Nuevo") },
      { label: "Abrir…", shortcut: "⌘O", onSelect: () => toast("Abrir") },
      "-",
      { label: "Salir", onSelect: () => toast("Salir") },
    ],
  },
  {
    label: "Editar",
    items: [
      { label: "Deshacer", shortcut: "⌘Z", onSelect: () => toast("Deshacer") },
      { label: "Rehacer", shortcut: "⇧⌘Z", disabled: true },
    ],
  },
  {
    label: "Ver",
    items: [
      { label: "Barra lateral", checked: true },
      { label: "Pantalla completa" },
    ],
  },
];

export const menubarPage: ComponentPage = {
  id: "menubar",
  title: "Menubar",
  description: "Barra de menús de aplicación con submenús y atajos.",
  examples: [
    {
      title: "Menús de aplicación",
      code: `Menubar({
  menus: [
    { label: "Archivo", items: [
      { label: "Nuevo", shortcut: "⌘N", onSelect: create },
      "-",
      { label: "Salir", onSelect: quit },
    ]},
    { label: "Editar", items: [
      { label: "Deshacer", shortcut: "⌘Z" },
      { label: "Rehacer", shortcut: "⇧⌘Z", disabled: true },
    ]},
  ],
})`,
      element: div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [Menubar({ menus })]),
    },
  ],
  options: [
    {
      name: "menus",
      type: "MenubarMenu[]",
      description:
        'Cada menú con label e items (label, shortcut, checked, disabled, onSelect); "-" separa.',
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
