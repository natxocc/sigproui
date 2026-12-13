import { Toggle } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const toggleProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  size: v.size,
  ...(v.pressed === "true" ? { pressed: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const togglePage: ComponentPage = {
  id: "toggle",
  title: "Toggle",
  description: "Botón de dos estados (aria-pressed).",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: [{ value: "default" }, { value: "outline" }],
      },
      {
        id: "size",
        label: "Tamaño",
        values: [{ value: "sm" }, { value: "default" }, { value: "lg" }],
        default: "default",
      },
      {
        id: "pressed",
        label: "Pulsado",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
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
    render: (v) => Toggle(toggleProps(v), "★ Favorito"),
    code: (v) => `Toggle(${propsCode(toggleProps(v))}, "★ Favorito")`,
  },
  options: [
    {
      name: "pressed",
      type: "boolean | (() => boolean)",
      description: "Estado controlado (getter reactivo) o inicial.",
    },
    {
      name: "onPressedChange",
      type: "(pressed: boolean) => void",
      description: "Se llama al cambiar el estado.",
    },
    {
      name: "variant",
      type: '"default" | "outline"',
      default: '"default"',
      description: "Estilo visual.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Tamaño del botón.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva la interacción.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
