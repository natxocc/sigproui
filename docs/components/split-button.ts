import { SplitButton, toast } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

export const splitButtonPage: ComponentPage = {
  id: "split-button",
  title: "SplitButton",
  description: "Primary action button with a dropdown for secondary actions.",
  playground: {
    options: [
      { id: "variant", label: "Variant", values: [{ value: "default" }, { value: "secondary" }, { value: "outline" }, { value: "success" }, { value: "error" }] },
      { id: "size", label: "Size", values: [{ value: "default" }, { value: "sm" }, { value: "lg" }] },
    ],
    render: (v) =>
      SplitButton({
        label: "Save",
        onClick: () => toast("Saved"),
        variant: v.variant as any,
        size: v.size === "default" ? undefined : (v.size as any),
        items: [
          { label: "Save as draft", onSelect: () => toast("Draft") },
          { label: "Save and publish", onSelect: () => toast("Published") },
          "-",
          { label: "Discard", onSelect: () => toast("Discarded") },
        ],
      }),
    code: (v) => `SplitButton({
  label: "Save",
  onClick: () => toast("Saved"),
  variant: "${v.variant}",${v.size !== "default" ? `\n  size: "${v.size}",` : ""}
  items: [
    { label: "Save as draft", onSelect: () => {} },
    { label: "Save and publish", onSelect: () => {} },
    "-",
    { label: "Discard", onSelect: () => {} },
  ],
})`,
  },
  examples: [],
  options: [
    { name: "label", type: "Child", description: "Main action label/content." },
    { name: "onClick", type: "() => void", description: "Main action handler." },
    { name: "items", type: "MenuEntry[]", description: "Secondary actions shown in the dropdown." },
    { name: "variant", type: '"default" | "secondary" | "outline" | "ghost" | "info" | "success" | "warning" | "error"', default: '"default"', description: "Visual style." },
    { name: "size", type: '"sm" | "default" | "lg" | "icon"', description: "Button size." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables both actions." },
  ],
};
