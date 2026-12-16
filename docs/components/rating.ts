import { signal, h } from "sigpro";
import { Rating } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const Heart = () =>
  h("svg", { viewBox: "0 0 24 24", width: "1em", height: "1em", "aria-hidden": "true" },
    h("path", {
      d: "M12 21s-6.7-4.35-9.33-7.02C.52 11.83.5 8.6 2.34 6.34A5.5 5.5 0 0 1 11 5.6l1 1.1 1-1.1a5.5 5.5 0 0 1 8.66.74c1.84 2.26 1.82 5.49-.33 7.64C18.7 16.65 12 21 12 21Z",
      class: "sp-rating-star-shape",
      "stroke-width": "1.4",
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
    }),
  );

export const ratingPage: ComponentPage = {
  id: "rating",
  title: "Rating",
  description: "Rating input (stars by default, custom icon supported).",
  playground: {
    options: [
      { id: "size", label: "Size", values: [{ value: "sm" }, { value: "default" }, { value: "lg" }] },
      { id: "icon", label: "Icon", values: [{ value: "star" }, { value: "heart" }] },
      { id: "max", label: "Max", values: [{ value: "5" }, { value: "10" }] },
      { id: "disabled", label: "Disabled", values: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
    ],
    render: (v) => {
      const val = signal(3);
      return div({ class: "flex flex-col gap-2" }, [
        Rating({
          value: val,
          onValueChange: (n) => val(n),
          size: v.size as "sm" | "default" | "lg",
          max: Number(v.max),
          disabled: v.disabled === "true",
          icon: v.icon === "heart" ? Heart() : undefined,
        }),
        p({ class: "demo-state" }, () => `value = ${val()}`),
      ]);
    },
    code: (v) => `const value = signal(3);
Rating({
  value,
  onValueChange: (v) => value(v),
  size: "${v.size}",
  max: ${v.max},${v.disabled === "true" ? "\n  disabled: true," : ""}${v.icon === "heart" ? "\n  icon: Heart()," : ""}
})`,
  },
  examples: [],
  options: [
    { name: "value / onValueChange", type: "number | (() => number)", description: "Current rating." },
    { name: "max", type: "number", default: "5", description: "Number of items." },
    { name: "clearable", type: "boolean", default: "true", description: "Click current value to clear." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Size." },
    { name: "icon", type: "Child", description: "Custom icon (defaults to star)." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
  ],
};
