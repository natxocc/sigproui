import { signal } from "sigpro";
import { Knob } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const knobPage: ComponentPage = {
  id: "knob",
  title: "Knob",
  description: "Rotary control for numeric values (drag or arrow keys).",
  playground: {
    options: [
      { id: "min", label: "Min", values: [{ value: "0" }, { value: "10" }, { value: "20" }] },
      { id: "max", label: "Max", values: [{ value: "50" }, { value: "100" }, { value: "200" }] },
      { id: "step", label: "Step", values: [{ value: "1" }, { value: "5" }, { value: "10" }] },
      { id: "size", label: "Size", values: [{ value: "56" }, { value: "72" }, { value: "96" }] },
      { id: "disabled", label: "Disabled", values: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
    ],
    render: (v) => {
      const min = Number(v.min);
      const max = Number(v.max);
      const val = signal(Math.min(max, 40));
      return div({ class: "flex flex-col items-center gap-2" }, [
        Knob({
          value: val,
          onValueChange: (n) => val(n),
          label: "Volume",
          min,
          max,
          size: Number(v.size),
          step: Number(v.step),
          disabled: v.disabled === "true",
        }),
        p({ class: "demo-state" }, () => `value = ${val()}`),
      ]);
    },
    code: (v) => `const value = signal(40);
Knob({ value, onValueChange: (v) => value(v), label: "Volume", min: ${v.min}, max: ${v.max}, step: ${v.step}, size: ${v.size}${v.disabled === "true" ? ", disabled: true" : ""} })`,
  },
  examples: [],
  options: [
    { name: "value / onValueChange", type: "number | (() => number)", description: "Current value." },
    { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Range and increment." },
    { name: "size", type: "number", default: "72", description: "Size in pixels." },
    { name: "label", type: "string", description: "Label shown below the knob." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
  ],
};
