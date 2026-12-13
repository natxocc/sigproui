import { Button, Tooltip } from "../../src/index.ts";
import type { TooltipProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const tooltipProps = (v: Record<string, string>): TooltipProps =>
  ({
    content: v.content === "long" ? "Eliminar definitivamente" : "Guardar cambios",
    side: v.side,
    children: Button(
      { size: "icon", "aria-label": "Acción" },
      v.content === "long" ? "🗑" : "💾",
    ),
  }) as TooltipProps;

export const tooltipPage: ComponentPage = {
  id: "tooltip",
  title: "Tooltip",
  description: "Texto breve al pasar el ratón o enfocar, conectado con aria-describedby.",
  playground: {
    options: [
      {
        id: "content",
        label: "Texto",
        values: [
          { value: "short", label: "Corto" },
          { value: "long", label: "Largo" },
        ],
      },
      {
        id: "side",
        label: "Lado",
        values: [
          { value: "top" },
          { value: "bottom" },
          { value: "left" },
          { value: "right" },
        ],
      },
    ],
    render: (v) => div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [Tooltip(tooltipProps(v))]),
    code: (v) =>
      `Tooltip(${propsCode({ ...tooltipProps(v), children: "Button(…)" })})`,
  },
  options: [
    {
      name: "content",
      type: "Child",
      description: "Texto que muestra el tooltip.",
    },
    {
      name: "children",
      type: "Element",
      description: "Elemento que dispara el tooltip en hover/focus.",
    },
    {
      name: "side",
      type: '"top" | "bottom" | "left" | "right"',
      default: '"top"',
      description: "Posición respecto al disparador.",
    },
    {
      name: "delay",
      type: "number",
      default: "120",
      description: "Retardo de apertura en ms.",
    },
  ],
};
