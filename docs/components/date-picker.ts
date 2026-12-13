import { signal } from "sigpro";
import { DatePicker } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const date = signal<Date | null>(null);

const pickerProps = (v: Record<string, string>): Record<string, unknown> => ({
  value: date,
  onValueChange: (next: Date | null) => date(next),
  placeholder: v.placeholder === "empty" ? "Elige una fecha…" : undefined,
  weekStartsOn: Number(v.weekStartsOn),
});

export const datePickerPage: ComponentPage = {
  id: "date-picker",
  title: "DatePicker",
  description:
    "Campo que muestra la fecha y abre el calendario. weekStartsOn elige el primer día de la semana (0 = domingo … 6 = sábado).",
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
      },
      {
        id: "placeholder",
        label: "Placeholder",
        values: [
          { value: "default", label: "Por defecto" },
          { value: "empty", label: "Vacío" },
        ],
      },
    ],
    render: (v) => div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [DatePicker(pickerProps(v))]),
    code: (v) =>
      `DatePicker(${propsCode({ ...pickerProps(v), value: "date", onValueChange: "(d) => date(d)" })})`,
  },
  examples: [
    {
      title: "Semana empezando en lunes",
      code: `DatePicker({ value: date, onValueChange: (d) => date(d), weekStartsOn: 1 })`,
      element: [
        div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
          DatePicker({
            value: date,
            onValueChange: (d) => date(d),
            placeholder: "Domingo primero",
          }),
          DatePicker({
            value: date,
            onValueChange: (d) => date(d),
            placeholder: "Lunes primero",
            weekStartsOn: 1,
          }),
        ]),
        p(
          { class: "demo-state" },
          () =>
            `value = ${date() ? (date() as Date).toDateString() : "null"}`,
        ),
      ],
    },
  ],
  options: [
    {
      name: "value",
      type: "Date | null | (() => …)",
      description: "Fecha controlada (getter reactivo) o inicial.",
    },
    {
      name: "onValueChange",
      type: "(date: Date | null) => void",
      description: "Se llama al elegir o limpiar la fecha.",
    },
    {
      name: "weekStartsOn",
      type: "0..6 | (() => …)",
      default: "1",
      description: "Primer día de la semana; 0 = domingo.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Texto cuando no hay fecha.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva el campo.",
    },
  ],
};
