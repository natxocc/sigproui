import type { ComponentPage } from "../page.ts";

export const knobPage: ComponentPage = {
  id: "knob",
  title: "Knob",
  description: "Rotary control for numeric values (drag or arrow keys).",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Knob } from "sigproui";

const value = signal(40);

return div({ class: "flex flex-col items-center gap-2" }, [
  Knob({
    value,
    onValueChange: (v) => value(v),
    label: "Volume",
  }),
  p({ class: "demo-desc" }, () => "value = " + value()),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Knob } from "sigproui";

const sample = (size, label) => {
  const value = signal(40);
  return div({ class: "flex flex-col items-center gap-2" }, [
    Knob({ value, onValueChange: (v) => value(v), size, label }),
    p({ class: "demo-desc" }, () => "value = " + value()),
  ]);
};

return div({ class: "flex flex-wrap items-start justify-center gap-8" }, [
  sample(56, "Small"),
  sample(72, "Default"),
  sample(96, "Large"),
]);`,
    },
    {
      id: "range",
      label: "Range & step",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Knob } from "sigproui";

const value = signal(10);

return div({ class: "flex flex-col items-center gap-2" }, [
  Knob({
    value,
    onValueChange: (v) => value(v),
    min: 0,
    max: 20,
    step: 5,
    label: "Level",
  }),
  p({ class: "demo-desc" }, () => "value = " + value()),
]);`,
    },
    {
      id: "disabled",
      label: "Disabled",
      code: `// import { Knob } from "sigproui";

return Knob({ value: 60, label: "Locked", disabled: true });`,
    },
  ],
  props: [
    { name: "value", type: "number | (() => number)", description: "Current value." },
    { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Range and increment." },
    { name: "size", type: "number", default: "72", description: "Size in pixels." },
    { name: "label", type: "string", description: "Label shown below the knob." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
  ],
  events: [
    { name: "onValueChange", type: "(value: number) => void", description: "Called when the value changes." },
  ],
};
