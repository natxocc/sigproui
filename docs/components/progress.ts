import { Progress } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const progressProps = (v: Record<string, string>): Record<string, unknown> =>
  v.value === "indeterminate" ? {} : { value: Number(v.value) };

export const progressPage: ComponentPage = {
  id: "progress",
  title: "Progress",
  description: "Barra de progreso determinada o indeterminada.",
  playground: {
    options: [
      {
        id: "value",
        label: "Valor",
        values: [
          { value: "25" },
          { value: "50" },
          { value: "75" },
          { value: "indeterminate", label: "Indeterminada" },
        ],
        hint: "Sin valor la barra queda indeterminada.",
      },
    ],
    render: (v) =>
      div({ class: "sp-w-64" }, [Progress(progressProps(v))]),
    code: (v) => `Progress(${propsCode(progressProps(v))})`,
  },
  examples: [
    {
      title: "Rango completo",
      code: `Progress({ value: 0 })
Progress({ value: 40 })
Progress({ value: 100 })
Progress()`,
      element: div({ class: "sp-flex sp-flex-col sp-gap-2 sp-w-full sp-max-w-88" }, [
        Progress({ value: 0 }),
        Progress({ value: 40 }),
        Progress({ value: 100 }),
        Progress(),
      ]),
    },
  ],
  options: [
    {
      name: "value",
      type: "number | null | undefined | (() => …)",
      description: "Progreso entre 0 y max. Sin valor es indeterminada.",
    },
    {
      name: "max",
      type: "number",
      default: "100",
      description: "Valor máximo.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
