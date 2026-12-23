import type { ComponentPage } from "../page.ts";

export const buttonPage: ComponentPage = {
  id: "button",
  title: "Button",
  description:
    "Self-styled button with nine variants and four sizes. Consumers don't write classes.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button } from "sigproui";

const variants = [
  "default",
  "secondary",
  "info",
  "success",
  "warning",
  "error",
  "outline",
  "ghost",
  "link",
];

return div({ class: "flex flex-wrap items-center gap-2" },
  variants.map((variant) => Button({ variant }, variant)),
);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({ size: "sm" }, "Small"),
  Button("Default"),
  Button({ size: "lg" }, "Large"),
  Button({ size: "icon", "aria-label": "Favorite" }, "★"),
  Button({ disabled: true }, "Disabled"),
]);`,
    },
    {
      id: "icons",
      label: "With icons",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button } from "sigproui";

const Star = () =>
  h("svg", {
    viewBox: "0 0 24 24",
    width: "16",
    height: "16",
    fill: "currentColor",
    "aria-hidden": "true",
  }, [
    h("path", { d: "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z" }),
  ]);

return div({ class: "flex flex-wrap items-center gap-3" }, [
  Button({}, [Star(), "Favorite"]),
  Button({ variant: "outline" }, [Star(), "Favorite"]),
  Button({ variant: "ghost" }, [Star(), "Favorite"]),
  Button({ variant: "secondary", size: "icon", "aria-label": "Favorite" }, Star()),
]);`,
    },
    {
      id: "loading",
      label: "Loading",
      code: `// import { signal } from "sigpro";
// import { Button, Spinner } from "sigproui";

const loading = signal(false);

return Button({
  disabled: loading,
  onclick: () => {
    loading(true);
    setTimeout(() => loading(false), 1500);
  },
}, () => (loading() ? [Spinner({ size: "sm" }), "Saving…"] : "Save"));`,
    },
    {
      id: "states",
      label: "States",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-3" }, [
  Button("Default"),
  Button({ disabled: true }, "Disabled"),
  Button({ variant: "link" }, "Link button"),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Label or icon shown inside the button; passed positionally after the props object.",
  },
  props: [
    { name: "variant", type: '"default" | "secondary" | "info" | "success" | "warning" | "error" | "outline" | "ghost" | "link"', default: '"default"', description: "Visual style of the button." },
    { name: "size", type: '"sm" | "default" | "lg" | "icon"', description: "Height, padding, and typography. Omit for the standard size." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables interaction and reduces opacity." },
  ],
  events: [
    { name: "onclick, onpointerdown…", type: "DOM event handlers", description: "Any DOM listener is forwarded to the button via ...rest." },
  ],
};
