import { ContextMenu, toast } from "../../src/index.ts";
import type { MenuEntry } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const items: MenuEntry[] = [
  { label: "Copiar", shortcut: "⌘C", onSelect: () => toast("Copiado") },
  { label: "Cortar", shortcut: "⌘X", onSelect: () => toast("Cortado") },
  "-",
  {
    label: "Eliminar",
    onSelect: () => toast({ title: "Eliminado", variant: "destructive" }),
  },
];

export const contextMenuPage: ComponentPage = {
  id: "context-menu",
  title: "ContextMenu",
  description:
    "Click derecho (o tecla ContextMenu / Shift+F10) en la zona de prueba.",
  examples: [
    {
      title: "Menú contextual",
      code: `ContextMenu({
  target: div({ class: "drop-zone", tabindex: "0" }, "Click derecho aquí"),
  items: [
    { label: "Copiar", shortcut: "⌘C", onSelect: copy },
    "-",
    { label: "Eliminar", onSelect: remove },
  ],
})`,
      element: ContextMenu({
        target: div(
          { class: "demo-context", tabindex: "0" },
          "Haz click derecho aquí",
        ),
        items,
      }),
    },
  ],
  options: [
    {
      name: "target",
      type: "Element",
      description: "Elemento que abre el menú con click derecho.",
    },
    {
      name: "items",
      type: "MenuEntry[]",
      description:
        'Items con label, shortcut, checked, disabled y onSelect; "-" inserta un separador.',
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra del panel.",
    },
  ],
};
