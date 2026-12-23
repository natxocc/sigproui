import type { ComponentPage } from "../page.ts";
import { menuItemFields } from "./menu.ts";

const itemsCode = `const items = [
  { label: "Save as draft", onSelect: () => toast("Draft") },
  { label: "Save and publish", onSelect: () => toast("Published") },
  "-",
  { label: "Discard", onSelect: () => toast("Discarded") },
];`;

export const splitButtonPage: ComponentPage = {
  id: "split-button",
  title: "SplitButton",
  description: "Primary action button with a dropdown for secondary actions.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { SplitButton, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${itemsCode}

return SplitButton({
  label: "Save",
  onClick: () => toast("Saved"),
  items,
});`,
    },
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { SplitButton, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${itemsCode}

return div({ class: "flex flex-wrap items-center gap-2" }, [
  SplitButton({ label: "Default", onClick: () => toast("Saved"), items }),
  SplitButton({ label: "Outline", variant: "outline", onClick: () => toast("Saved"), items }),
  SplitButton({ label: "Success", variant: "success", onClick: () => toast("Saved"), items }),
  SplitButton({ label: "Error", variant: "error", onClick: () => toast("Saved"), items }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { SplitButton, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
${itemsCode}

return div({ class: "flex flex-wrap items-center gap-2" }, [
  SplitButton({ label: "Small", size: "sm", onClick: () => toast("Saved"), items }),
  SplitButton({ label: "Default", onClick: () => toast("Saved"), items }),
  SplitButton({ label: "Large", size: "lg", onClick: () => toast("Saved"), items }),
]);`,
    },
  ],
  props: [
    { name: "label", type: "Child", description: "Main action label/content." },
    { name: "items", type: 'MenuEntry[]', description:
        'Secondary actions shown in the dropdown; the string "-" inserts a separator.', of: menuItemFields() },
    { name: "variant", type: '"default" | "secondary" | "outline" | "ghost" | "info" | "success" | "warning" | "error"', default: '"default"', description: "Visual style." },
    { name: "size", type: '"sm" | "default" | "lg" | "icon"', description: "Button size; the dropdown menu follows it (icon buttons use default)." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables both actions." },
    { name: "side / align / sideOffset", type: '"top" | "bottom" | "left" | "right" / alignment / number', description: "Dropdown position relative to the trigger." },
  ],
  events: [
    { name: "onClick", type: "() => void", description: "Called when the main action button is pressed." },
  ],
};
