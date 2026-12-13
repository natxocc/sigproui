import { signal } from "sigpro";
import { DatePickerRange } from "../../src/index.ts";
import type { DateRange } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const now = new Date();
const daysAgo = (n: number): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
const today = daysAgo(0);
const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
const range = signal<DateRange | null>({ from: daysAgo(3), to: today });

export const datePickerRangePage: ComponentPage = {
  id: "date-picker-range",
  title: "DatePickerRange",
  description:
    "Haz clic en la fecha inicial y luego en la final; al pasar el ratón se previsualiza el rango. En pantallas estrechas los presets pasan a una fila superior desplazable.",
  examples: [
    {
      title: "Con presets",
      code: `const range = signal({ from: daysAgo(3), to: today });

DatePickerRange({
  value: range,
  onValueChange: (r) => range(r),
  presets: [
    { label: "Hoy", range: () => ({ from: today, to: today }) },
    { label: "Últimos 7 días", range: () => ({ from: daysAgo(6), to: today }) },
    { label: "Este mes", range: () => ({ from: monthStart, to: today }) },
  ],
})`,
      element: [
        div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
          DatePickerRange({
            value: range,
            onValueChange: (r) => range(r),
            presets: [
              { label: "Hoy", range: () => ({ from: today, to: today }) },
              {
                label: "Últimos 7 días",
                range: () => ({ from: daysAgo(6), to: today }),
              },
              {
                label: "Este mes",
                range: () => ({ from: monthStart, to: today }),
              },
            ],
          }),
        ]),
        p({ class: "demo-state" }, () => {
          const r = range();
          if (!r?.from && !r?.to) return "range = null";
          if (!r?.from || !r?.to) {
            return `range = ${(r.from ?? r.to)!.toLocaleDateString()} → … (elige la fecha final)`;
          }
          return `range = ${r.from.toLocaleDateString()} → ${r.to.toLocaleDateString()}`;
        }),
      ],
    },
  ],
  options: [
    {
      name: "value",
      type: "DateRange | null | (() => …)",
      description: "Rango controlado (getter reactivo) o inicial.",
    },
    {
      name: "onValueChange",
      type: "(range: DateRange | null) => void",
      description: "Se llama al completar o limpiar el rango.",
    },
    {
      name: "presets",
      type: "{ label: string; range: () => DateRange }[]",
      description: "Accesos rápidos junto al calendario.",
    },
    {
      name: "weekStartsOn",
      type: "0..6 | (() => …)",
      default: "1",
      description: "Primer día de la semana.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Texto cuando no hay rango.",
    },
  ],
};
