import type { ComponentPage } from "./page.ts";

export const stylingPage: ComponentPage = {
  id: "helpers-styling",
  title: "Styling",
  description:
    "Class and variant utilities used across sigproui components: cn joins class values, mergeClass combines internal and user classes while preserving reactive getters, and cva resolves variant maps reactively.",
  demos: [
    {
      id: "classes",
      label: "cn & mergeClass",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, cn, mergeClass } from "sigproui";

const active = signal(true);
const merged = mergeClass("sp-card", () => (active() ? "is-active" : "is-idle"));

return div({ class: "flex flex-col gap-3 items-start" }, [
  Button({ variant: "outline", size: "sm", onclick: () => active(!active()) }, () =>
    active() ? "Active (click to toggle)" : "Idle (click to toggle)",
  ),
  p(() => "cn: " + cn("sp-card", false, ["is-large", active() && "is-active"])),
  p(() => "mergeClass: " + merged()),
]);`,
    },
    {
      id: "variants",
      label: "cva variants",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, cva } from "sigproui";

const tone = signal("default");
const badgeClass = cva("sp-badge", {
  variants: {
    tone: {
      default: "sp-badge--default",
      error: "sp-badge--error",
    },
  },
  defaultVariants: { tone: "default" },
});

return div({ class: "flex flex-col gap-3 items-start" }, [
  Button({ variant: "outline", size: "sm", onclick: () => tone(tone() === "default" ? "error" : "default") }, "Toggle tone"),
  p(() => "cva: " + badgeClass({ tone: tone() })),
]);`,
    },
  ],
  props: [
    {
      name: "cn(...values)",
      type: "(...values: ClassValue[]) => string",
      description:
        "Joins class names, skipping falsy values and flattening nested arrays. No tailwind-merge: conflicts resolve by CSS specificity/source order.",
    },
    {
      name: "mergeClass(internal, user?)",
      type: "(internal: ReactiveClass, user?: string | (() => string | null | undefined) | null) => ReactiveClass",
      description:
        "Merges a component's internal class with a user class prop. If either side is a getter, returns a reactive getter.",
    },
    {
      name: "cva(base, options?)",
      type: "(base: ClassValue, options?: VariantOptions) => (props?: Record<string, unknown>) => string | (() => string)",
      description:
        "Resolves base + variants + defaultVariants into a class string. If any variant prop is a function, the result is a reactive getter.",
    },
    {
      name: "ClassValue",
      type: "string | null | undefined | false | ClassValue[]",
      description: "Accepted class value; nested arrays are flattened recursively.",
    },
    {
      name: "VariantOptions",
      type: "{ variants?: Record<string, Record<string, string>>; defaultVariants?: Record<string, string> }",
      description: "Shape accepted by cva().",
    },
  ],
};
