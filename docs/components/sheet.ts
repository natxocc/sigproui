import { signal } from "sigpro";
import { Button, Sheet } from "../../src/index.ts";
import type { SheetProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

const sheetProps = (v: Record<string, string>): Record<string, unknown> => ({
  open,
  onOpenChange: (next: boolean) => open(next),
  side: v.side,
  title: "Ajustes",
  description: "Panel lateral.",
  children: p("Contenido del panel."),
});

export const sheetPage: ComponentPage = {
  id: "sheet",
  title: "Sheet",
  description:
    "Panel lateral con animación de entrada y cierre por fuera o Escape.",
  playground: {
    options: [
      {
        id: "side",
        label: "Lado",
        values: [
          { value: "right" },
          { value: "left" },
          { value: "top" },
          { value: "bottom" },
        ],
        hint: "Borde desde el que entra el panel.",
      },
    ],
    render: (v) => [
      Button({ variant: "outline", onclick: () => open(true) }, "Abrir sheet"),
      Sheet(sheetProps(v) as unknown as SheetProps),
    ],
    code: (v) => `Sheet(${propsCode({ ...sheetProps(v), open: "isOpen", onOpenChange: "(v) => isOpen(v)" })})`,
  },
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Estado de apertura, normalmente una señal.",
    },
    {
      name: "side",
      type: '"left" | "right" | "top" | "bottom"',
      default: '"right"',
      description: "Borde desde el que entra el panel.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Cabecera accesible del panel.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Contenido del panel.",
    },
    {
      name: "dismissible / showClose",
      type: "boolean",
      default: "true",
      description: "Heredados de Dialog: cierre externo y botón X.",
    },
  ],
};
