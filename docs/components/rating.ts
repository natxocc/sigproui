import { signal } from "sigpro";
import { Rating } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const ratingPage: ComponentPage = {
  id: "rating",
  title: "Rating",
  description: "Star rating input.",
  playground: {
    options: [],
    render: () => {
      const v = signal(3);
      return div({ class: "flex flex-col gap-2" }, [
        Rating({ value: v, onValueChange: (n) => v(n) }),
        p({ class: "demo-state" }, () => `value = ${v()}`),
      ]);
    },
    code: () => `const value = signal(3);
Rating({ value, onValueChange: (v) => value(v) })`,
  },
  examples: [],
  options: [
    { name: "value / onValueChange", type: "number | (() => number)", description: "Current rating." },
    { name: "max", type: "number", default: "5", description: "Number of stars." },
    { name: "clearable", type: "boolean", default: "true", description: "Click current value to clear." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Star size." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction." },
  ],
};
