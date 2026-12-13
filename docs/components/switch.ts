import { Switch } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const switchProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.checked === "true" ? { checked: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const switchPage: ComponentPage = {
  id: "switch",
  title: "Switch",
  description: "Interruptor de dos estados con role=\"switch\".",
  playground: {
    options: [
      {
        id: "checked",
        label: "Marcado",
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
    render: (v) =>
      div({ class: "sp-inline-flex sp-items-center sp-gap-2 demo-inline" }, [
        Switch(switchProps(v)),
        span("Notificaciones"),
      ]),
    code: (v) => `Switch(${propsCode(switchProps(v))})`,
  },
  examples: [
    {
      title: "Controlado con una señal",
      code: `const enabled = signal(true)
Switch({
  checked: enabled,
  onCheckedChange: (v) => enabled(v),
})`,
      element: div({ class: "sp-inline-flex sp-items-center sp-gap-2 demo-inline" }, [
        Switch({ checked: true }),
        span("Activo"),
        Switch({ checked: false }),
        span("Inactivo"),
        Switch({ disabled: true }),
        span("Deshabilitado"),
      ]),
    },
  ],
  options: [
    {
      name: "checked",
      type: "boolean | (() => boolean)",
      description: "Estado controlado (getter reactivo) o inicial.",
    },
    {
      name: "onCheckedChange",
      type: "(checked: boolean) => void",
      description: "Se llama al cambiar el estado.",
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
