import type { ComponentPage } from "../page.ts";

export const progressPage: ComponentPage = {
  id: "progress",
  title: "Progress",
  description: "Determinate or indeterminate progress bar.",
  demos: [
    {
      id: "values",
      label: "Values",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Progress } from "sigproui";

return div({ class: "flex flex-col gap-2 w-full max-w-88" }, [
  Progress({ value: 0 }),
  Progress({ value: 40 }),
  Progress({ value: 100 }),
  Progress(),
]);`,
    },
    {
      id: "dynamic",
      label: "Dynamic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Progress } from "sigproui";

const value = signal(35);

return div({ class: "flex flex-col gap-3 w-full max-w-88" }, [
  Progress({ value }),
  div({ class: "flex gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => value(Math.max(0, value() - 10)) }, "-10"),
    Button({ size: "sm", onclick: () => value(Math.min(100, value() + 10)) }, "+10"),
  ]),
]);`,
    },
  ],
  props: [
    { name: "value", type: "number | null | undefined | (() => …)", description: "Progress between 0 and max. Without a value, it is indeterminate." },
    { name: "max", type: "number", default: "100", description: "Maximum value." },
  ],
};
