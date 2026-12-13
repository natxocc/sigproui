import { signal } from "sigpro";
import { Collapsible } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const collapsiblePage: ComponentPage = {
  id: "collapsible",
  title: "Collapsible",
  description: "Región desplegable controlada por signal.",
  examples: [
    {
      title: "Detalles técnicos",
      code: `const open = signal(false);

Collapsible({
  open,
  onOpenChange: (v) => open(v),
  trigger: "Detalles técnicos",
  children: p("Contenido oculto…"),
})`,
      element: [
        Collapsible({
          open,
          onOpenChange: (v) => open(v),
          trigger: "Detalles técnicos",
          children: p("El contenido se anima y queda inert mientras está cerrado."),
        }),
        p({ class: "demo-state" }, () => `open = ${open()}`),
      ],
    },
  ],
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Estado controlado (getter reactivo) o inicial.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Se llama al abrir o cerrar.",
    },
    {
      name: "trigger",
      type: "Child",
      description: "Contenido del botón que abre la región.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Contenido desplegable.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
