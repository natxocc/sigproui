import { Resizable } from "../../src/index.ts";
import type { ResizableProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const pane = (text: string, background: string): Element =>
  div(
    {
      class: "grid place-items-center h-full min-h-36",
      style: `background:${background};color:var(--muted-foreground);font-size:.8rem`,
    },
    text,
  );

const resizableProps = (v: Record<string, string>): ResizableProps =>
  ({
    first: pane("Panel A", "var(--muted)"),
    second: pane("Panel B", "var(--accent)"),
    direction: v.direction,
    defaultSize: Number(v.defaultSize),
    min: 20,
    max: 80,
  }) as ResizableProps;

export const resizablePage: ComponentPage = {
  id: "resizable",
  title: "Resizable",
  description:
    "Two resizable panels with mouse or arrow keys (Shift = large steps).",
  playground: {
    options: [
      {
        id: "direction",
        label: "Direction",
        values: [{ value: "horizontal" }, { value: "vertical" }],
      },
      {
        id: "defaultSize",
        label: "Initial size",
        values: [{ value: "30" }, { value: "40" }, { value: "60" }],
      },
    ],
    render: (v) => div({ class: "w-full max-w-136" }, [Resizable(resizableProps(v))]),
    code: (v) =>
      `Resizable(${propsCode({ first: "div(…)", second: "div(…)", direction: v.direction, defaultSize: Number(v.defaultSize), min: 20, max: 80 })})`,
  },
  examples: [
    {
      title: "Mixed horizontal + vertical",
      description:
        "Nest a vertical Resizable inside a horizontal one to build layouts.",
      code: `Resizable({
  direction: "horizontal",
  first: pane("Sidebar", "var(--muted)"),
  second: Resizable({
    direction: "vertical",
    defaultSize: 40,
    first: pane("Top", "var(--accent)"),
    second: pane("Bottom", "var(--card)"),
  }),
})`,
      element: div({ class: "w-full max-w-136" }, [
        Resizable({
          direction: "horizontal",
          defaultSize: 35,
          min: 20,
          max: 80,
          first: pane("Sidebar", "var(--muted)"),
          second: Resizable({
            direction: "vertical",
            defaultSize: 40,
            min: 20,
            max: 80,
            first: pane("Top", "var(--accent)"),
            second: pane("Bottom", "var(--card)"),
          }),
        }),
      ]),
    },
  ],
  options: [
    {
      name: "first / second",
      type: "Child",
      description: "Content of each panel.",
    },
    {
      name: "direction",
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      description: "Axis of the separator.",
    },
    {
      name: "defaultSize",
      type: "number",
      default: "50",
      description: "Initial percentage of the first panel.",
    },
    {
      name: "min / max",
      type: "number",
      default: "15 / 85",
      description: "Limits for the first panel.",
    },
  ],
};
