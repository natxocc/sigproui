import { Slider } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const sliderProps = (v: Record<string, string>): Record<string, unknown> => ({
  value: Number(v.value),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const sliderPage: ComponentPage = {
  id: "slider",
  title: "Slider",
  description: "Range nativo estilizado, con valor controlado o inicial.",
  playground: {
    options: [
      {
        id: "value",
        label: "Valor",
        values: [{ value: "0" }, { value: "25" }, { value: "50" }, { value: "80" }],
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
    render: (v) => div({ style: "width: 16rem" }, [Slider(sliderProps(v))]),
    code: (v) => `Slider(${propsCode(sliderProps(v))})`,
  },
  examples: [
    {
      title: "Rango personalizado",
      code: `Slider({ min: 0, max: 10, step: 1, value: 3 })`,
      element: div({ style: "width: 16rem" }, [
        Slider({ min: 0, max: 10, step: 1, value: 3 }),
      ]),
    },
  ],
  options: [
    {
      name: "value",
      type: "number | (() => number)",
      default: "min",
      description: "Valor controlado (getter) o inicial.",
    },
    {
      name: "onValueChange",
      type: "(value: number) => void",
      description: "Se llama al mover el slider.",
    },
    {
      name: "min / max / step",
      type: "number",
      default: "0 / 100 / 1",
      description: "Rango y granularidad.",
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
