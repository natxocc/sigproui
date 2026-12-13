import { Button } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const variants = [
  "default",
  "secondary",
  "destructive",
  "outline",
  "ghost",
  "link",
] as const;
const sizes = ["xs", "sm", "default", "lg", "icon"] as const;

const buttonProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  size: v.size,
  ...(v.size === "icon" ? { "aria-label": "Favorito" } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

const buttonLabel = (v: Record<string, string>): string =>
  v.size === "icon" ? "★" : "Button";

export const buttonPage: ComponentPage = {
  id: "button",
  title: "Button",
  description:
    "Botón auto-estilizado con seis variantes y cinco tamaños. El consumidor no escribe clases.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: variants.map((value) => ({ value })),
        hint: "Estilo visual: color de fondo, borde y texto.",
      },
      {
        id: "size",
        label: "Tamaño",
        values: sizes.map((value) => ({ value })),
        default: "default",
        hint: "Altura, padding y tipografía del botón.",
      },
      {
        id: "disabled",
        label: "Deshabilitado",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
      },
    ],
    render: (v) => Button(buttonProps(v), buttonLabel(v)),
    code: (v) =>
      `Button(${propsCode(buttonProps(v))}, ${JSON.stringify(buttonLabel(v))})`,
  },
  examples: [
    {
      title: "Todas las variantes",
      code: `Button({ variant: "default" }, "Default")
Button({ variant: "secondary" }, "Secondary")
Button({ variant: "destructive" }, "Destructive")
Button({ variant: "outline" }, "Outline")
Button({ variant: "ghost" }, "Ghost")
Button({ variant: "link" }, "Link")`,
      element: div(
        { class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" },
        variants.map((variant) => Button({ variant }, variant)),
      ),
    },
    {
      title: "Tamaños",
      code: `Button({ size: "xs" }, "Extra small")
Button({ size: "sm" }, "Small")
Button({}, "Default")
Button({ size: "lg" }, "Large")
Button({ size: "icon", "aria-label": "Favorito" }, "★")
Button({ disabled: true }, "Disabled")`,
      element: div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
        Button({ size: "xs" }, "Extra small"),
        Button({ size: "sm" }, "Small"),
        Button({}, "Default"),
        Button({ size: "lg" }, "Large"),
        Button({ size: "icon", "aria-label": "Favorito" }, "★"),
        Button({ disabled: true }, "Disabled"),
      ]),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "secondary" | "destructive" | "outline" | "ghost" | "link"',
      default: '"default"',
      description: "Estilo visual del botón.",
    },
    {
      name: "size",
      type: '"xs" | "sm" | "default" | "lg" | "icon"',
      default: '"default"',
      description: "Altura, padding y tipografía.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva la interacción y reduce la opacidad.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
    {
      name: "onclick, onpointerdown…",
      type: "Event handlers",
      description: "Cualquier listener DOM se reenvía al botón.",
    },
  ],
};
