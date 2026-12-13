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
  description: "Styled native range, with controlled or initial value.",
  playground: {
    options: [
      {
        id: "value",
        label: "Value",
        values: [{ value: "0" }, { value: "25" }, { value: "50" }, { value: "80" }],
      },
      {
        id: "disabled",
        label: "Disabled",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
    ],
    render: (v) => div({ class: "w-64" }, [Slider(sliderProps(v))]),
    code: (v) => `Slider(${propsCode(sliderProps(v))})`,
  },
  examples: [
    {
      title: "Custom range",
      code: `Slider({ min: 0, max: 10, step: 1, value: 3 })`,
      element: div({ class: "w-64" }, [
        Slider({ min: 0, max: 10, step: 1, value: 3 }),
      ]),
    },
  ],
  options: [
    {
      name: "value",
      type: "number | (() => number)",
      default: "min",
      description: "Controlled value (getter) or initial value.",
    },
    {
      name: "onValueChange",
      type: "(value: number) => void",
      description: "Called when the slider is moved.",
    },
    {
      name: "min / max / step",
      type: "number",
      default: "0 / 100 / 1",
      description: "Range and granularity.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables interaction.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
