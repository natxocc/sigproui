import { signal } from "sigpro";
import { Button, Drawer } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const drawerPage: ComponentPage = {
  id: "drawer",
  title: "Drawer",
  description: "Panel inferior tipo bottom sheet, con drag handle visual.",
  examples: [
    {
      title: "Compartir",
      code: `const open = signal(false);

Button({ variant: "outline", onclick: () => open(true) }, "Abrir drawer")
Drawer({
  open,
  onOpenChange: (v) => open(v),
  title: "Compartir",
  description: "Bottom sheet con drag handle.",
  children: p("Contenido del drawer."),
})`,
      element: [
        Button(
          { variant: "outline", onclick: () => open(true) },
          "Abrir drawer",
        ),
        Drawer({
          open,
          onOpenChange: (v) => open(v),
          title: "Compartir",
          description: "Bottom sheet con drag handle.",
          children: p("Contenido del drawer."),
        }),
      ],
    },
  ],
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Estado de apertura, normalmente una señal.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Se llama al cerrar o abrir.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Cabecera accesible del panel.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Contenido del drawer.",
    },
  ],
};
