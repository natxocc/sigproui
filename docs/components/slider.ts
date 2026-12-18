import type { ComponentPage } from "../page.ts";

export const sliderPage: ComponentPage = {
  id: "slider",
  title: "Slider",
  description: "Styled native range (horizontal or vertical), with controlled or initial value.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `const value = signal(50);

return div({ class: "flex flex-col gap-2 w-64" }, [
  Slider({ value, onValueChange: (v) => value(v) }),
  p({ class: "demo-desc" }, () => "value = " + value()),
]);`,
    },
    {
      id: "range",
      label: "Custom range",
      code: `const value = signal(3);

return div({ class: "flex flex-col gap-2 w-64" }, [
  Slider({ min: 0, max: 10, step: 1, value, onValueChange: (v) => value(v) }),
  p({ class: "demo-desc" }, () => "value = " + value()),
]);`,
    },
    {
      id: "vertical",
      label: "Vertical",
      code: `return div({ style: "height: 12rem; display:flex; align-items:center;" }, [
  Slider({ orientation: "vertical", value: 50 }),
]);`,
    },
    {
      id: "disabled",
      label: "Disabled",
      code: `return div({ class: "w-64" }, [
  Slider({ value: 70, disabled: true }),
]);`,
    },
  ],
  props: [
    { name: "value", type: "number | (() => number)", default: "min", description: "Controlled value (getter) or initial value." },
    { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Range and granularity." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Direction of the track; vertical values grow bottom-up." },
  ],
  events: [
    { name: "onValueChange", type: "(value: number) => void", description: "Called when the slider is moved." },
  ],
};
