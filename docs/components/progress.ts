import { Progress } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const progressProps = (v: Record<string, string>): Record<string, unknown> =>
  v.value === "indeterminate" ? {} : { value: Number(v.value) };

export const progressPage: ComponentPage = {
  id: "progress",
  title: "Progress",
  description: "Determinate or indeterminate progress bar.",
  playground: {
    options: [
      {
        id: "value",
        label: "Value",
        values: [
          { value: "25" },
          { value: "50" },
          { value: "75" },
          { value: "indeterminate", label: "Indeterminate" },
        ],
        hint: "Without a value, the bar is indeterminate.",
      },
    ],
    render: (v) =>
      div({ class: "w-64" }, [Progress(progressProps(v))]),
    code: (v) => `Progress(${propsCode(progressProps(v))})`,
  },
  examples: [
    {
      title: "Full range",
      code: `Progress({ value: 0 })
Progress({ value: 40 })
Progress({ value: 100 })
Progress()`,
      element: div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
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
      description: "Progress between 0 and max. Without a value, it is indeterminate.",
    },
    {
      name: "max",
      type: "number",
      default: "100",
      description: "Maximum value.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
