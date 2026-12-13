import { Button, Input, Label, Popover } from "../../src/index.ts";
import type { PopoverProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const popoverProps = (v: Record<string, string>): PopoverProps =>
  ({
    trigger: Button({ variant: "outline" }, "Abrir popover"),
    autoFocus: v.autoFocus === "true",
    side: v.side,
    content: div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [
      Label({ htmlFor: "pop-name" }, "Nombre"),
      Input({ id: "pop-name", placeholder: "Ada Lovelace" }),
      p({ class: "demo-state" }, "El contenido puede ser interactivo."),
    ]),
  }) as PopoverProps;

export const popoverPage: ComponentPage = {
  id: "popover",
  title: "Popover",
  description:
    "Panel flotante anclado al trigger, con cierre por click fuera o Escape.",
  playground: {
    options: [
      {
        id: "autoFocus",
        label: "Auto focus",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
        hint: "Enfoca el primer campo al abrir.",
      },
      {
        id: "side",
        label: "Lado",
        values: [{ value: "bottom" }, { value: "top" }],
      },
    ],
    render: (v) => div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [Popover(popoverProps(v))]),
    code: (v) =>
      `Popover(${propsCode({ ...popoverProps(v), trigger: "Button(…)", content: "div(…)" })})`,
  },
  options: [
    {
      name: "trigger",
      type: "Element",
      description: "Elemento ancla (normalmente un Button).",
    },
    {
      name: "content / children",
      type: "Child | Child[]",
      description: "Contenido del panel.",
    },
    {
      name: "open / onOpenChange",
      type: "boolean | (() => boolean) y callback",
      description: "Estado controlado opcional.",
    },
    {
      name: "autoFocus",
      type: "boolean",
      default: "false",
      description: "Enfoca el primer elemento interactivo al abrir.",
    },
    {
      name: "side / align",
      type: '"top" | "bottom" | "left" | "right" y alineación',
      description: "Posición respecto al trigger.",
    },
  ],
};
