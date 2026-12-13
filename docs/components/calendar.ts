import { signal } from "sigpro";
import { Calendar } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const date = signal<Date | null>(new Date());

const calendarProps = (v: Record<string, string>): Record<string, unknown> => ({
  value: date,
  onValueChange: (next: Date | null) => date(next),
  weekStartsOn: Number(v.weekStartsOn),
});

export const calendarPage: ComponentPage = {
  id: "calendar",
  title: "Calendar",
  description:
    "Rejilla mensual de días con selección simple. Las dobles flechas cambian de año.",
  playground: {
    options: [
      {
        id: "weekStartsOn",
        label: "Primer día",
        values: [
          { value: "1", label: "Lunes" },
          { value: "0", label: "Domingo" },
          { value: "6", label: "Sábado" },
        ],
        hint: "0 = domingo … 6 = sábado.",
      },
    ],
    render: (v) => Calendar(calendarProps(v)),
    code: (v) =>
      `Calendar(${propsCode({ ...calendarProps(v), value: "date", onValueChange: "(d) => date(d)" })})`,
  },
  examples: [
    {
      title: "Fecha seleccionada",
      code: `const date = signal(new Date());

Calendar({ value: date, onValueChange: (d) => date(d) })`,
      element: p(
        { class: "demo-state" },
        () =>
          `value = ${date() ? (date() as Date).toDateString() : "null"}`,
      ),
    },
  ],
  options: [
    {
      name: "value",
      type: "Date | DateRange | null | (() => …)",
      description: "Fecha (o rango en CalendarRange) controlada o inicial.",
    },
    {
      name: "onValueChange",
      type: "(date) => void",
      description: "Se llama al elegir un día.",
    },
    {
      name: "weekStartsOn",
      type: "0..6 | (() => …)",
      default: "1",
      description: "Primer día de la semana; 0 = domingo.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
