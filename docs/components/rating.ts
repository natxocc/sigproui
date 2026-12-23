import type { ComponentPage } from "../page.ts";

export const ratingPage: ComponentPage = {
  id: "rating",
  title: "Rating",
  description: "Rating input (stars by default, custom icon supported).",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Rating } from "sigproui";

const value = signal(3);

return div({ class: "flex flex-col gap-2 items-start" }, [
  Rating({ value, onValueChange: (v) => value(v) }),
  p({ class: "demo-desc" }, () => "value = " + value()),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Rating } from "sigproui";

return div({ class: "flex flex-col gap-3 items-start" }, [
  Rating({ value: 3, size: "sm" }),
  Rating({ value: 3 }),
  Rating({ value: 3, size: "lg" }),
]);`,
    },
    {
      id: "heart",
      label: "Custom icon",
      code: `// import { h, signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Rating } from "sigproui";

const Heart = () =>
  h("svg", {
    viewBox: "0 0 24 24",
    width: "1em",
    height: "1em",
    "aria-hidden": "true",
  }, [
    h("path", {
      d: "M12 21s-6.7-4.35-9.33-7.02C.52 11.83.5 8.6 2.34 6.34A5.5 5.5 0 0 1 11 5.6l1 1.1 1-1.1a5.5 5.5 0 0 1 8.66.74c1.84 2.26 1.82 5.49-.33 7.64C18.7 16.65 12 21 12 21Z",
      class: "sp-rating-star-shape",
      "stroke-width": "1.4",
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
    }),
  ]);

const value = signal(3);

return div({ class: "flex flex-col gap-2 items-start" }, [
  Rating({ value, onValueChange: (v) => value(v), icon: Heart() }),
  p({ class: "demo-desc" }, () => "value = " + value()),
]);`,
    },
    {
      id: "max",
      label: "Max & disabled",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Rating } from "sigproui";

return div({ class: "flex flex-col gap-3 items-start" }, [
  Rating({ value: 7, max: 10 }),
  Rating({ value: 4, disabled: true }),
]);`,
    },
  ],
  props: [
    { name: "value", type: "number | (() => number)", description: "Current rating." },
    { name: "max", type: "number", default: "5", description: "Number of items." },
    { name: "clearable", type: "boolean", default: "true", description: "Click current value to clear." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Size." },
    { name: "icon", type: "Child", description: "Custom icon (defaults to star)." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
  ],
  events: [
    { name: "onValueChange", type: "(value: number) => void", description: "Called when the rating changes." },
  ],
};
