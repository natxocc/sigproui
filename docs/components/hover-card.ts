import { h } from "sigpro";
import { Avatar, Button, HoverCard } from "../../src/index.ts";
import type { HoverCardProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const hoverProps = (v: Record<string, string>): HoverCardProps =>
  ({
    content: [
      h("strong", {}, "Ada Lovelace"),
      p({ class: "demo-state" }, "Matemática británica, primera programadora."),
      Button({ size: "sm", variant: "outline" }, "Ver perfil"),
    ],
    side: v.side,
    children: Avatar({ alt: "Ada Lovelace" }),
  }) as HoverCardProps;

export const hoverCardPage: ComponentPage = {
  id: "hover-card",
  title: "HoverCard",
  description:
    "Tarjeta enriquecida con contenido interactivo al pasar el ratón o enfocar.",
  playground: {
    options: [
      {
        id: "side",
        label: "Lado",
        values: [{ value: "bottom" }, { value: "top" }, { value: "right" }],
      },
    ],
    render: (v) => div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [HoverCard(hoverProps(v))]),
    code: (v) =>
      `HoverCard(${propsCode({ ...hoverProps(v), content: "[…]", children: "Avatar(…)" })})`,
  },
  options: [
    {
      name: "content",
      type: "Child | Child[]",
      description: "Contenido enriquecido (puede ser interactivo).",
    },
    {
      name: "children",
      type: "Element",
      description: "Elemento que dispara la tarjeta.",
    },
    {
      name: "side / align",
      type: "posición",
      default: '"bottom"',
      description: "Posición respecto al disparador.",
    },
    {
      name: "delay",
      type: "number",
      default: "200",
      description: "Retardo de apertura en ms.",
    },
  ],
};
