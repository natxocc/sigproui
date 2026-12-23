import type { ComponentPage } from "../page.ts";

export const themePage: ComponentPage = {
  id: "theme",
  title: "Theme",
  description:
    "Scopes design-token overrides to its children. It renders a layout-neutral wrapper (display: contents), so only the tokens cascade — layout is unaffected. Nest Theme() blocks to give each section its own tokens. The same effect can be achieved with plain CSS on any element.",
  demos: [
    {
      id: "colors",
      label: "Colors",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card, Theme } from "sigproui";

return div({ class: "flex flex-wrap gap-6 items-start" }, [
  Theme({ primary: "oklch(0.6 0.2 250)", secondary: "oklch(0.92 0.03 250)" },
    Card({ title: "Blue theme", footer: Button("Action") },
      p("Primary and secondary are scoped to this card."))),
  Theme({ primary: "oklch(0.62 0.2 145)", secondary: "oklch(0.93 0.04 145)" },
    Card({ title: "Green theme", footer: Button("Action") },
      p("A different scope, independent from the first one."))),
]);`,
    },
    {
      id: "nested",
      label: "Nested",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card, Theme } from "sigproui";

return Theme({ primary: "oklch(0.6 0.2 250)" },
  Card({ title: "Outer theme (blue)" }, [
    p("This content uses the outer primary."),
    div({ class: "mt-3" },
      Theme({ primary: "oklch(0.62 0.22 25)" },
        Card({ title: "Inner theme (red)", footer: Button("Inner action") },
          p("The inner Theme() overrides primary for its subtree.")))),
    div({ class: "mt-3 flex gap-2" }, [
      Button("Outer action"),
      Button({ variant: "outline" }, "Outline"),
    ]),
  ]));`,
    },
    {
      id: "reactive",
      label: "Reactive",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Card, Theme } from "sigproui";

const color = signal("oklch(0.6 0.2 250)");
return div({ class: "grid gap-4" }, [
  div({ class: "flex flex-wrap gap-2" }, [
    Button({ variant: "outline", onclick: () => color("oklch(0.6 0.2 250)") }, "Blue"),
    Button({ variant: "outline", onclick: () => color("oklch(0.62 0.2 145)") }, "Green"),
    Button({ variant: "outline", onclick: () => color("oklch(0.62 0.22 25)") }, "Red"),
  ]),
  Theme({ primary: color },
    Card({ title: "Reactive theme", footer: Button("Action") },
      p(() => \`Current primary: \${color()}\`))),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Subtree whose design tokens are scoped by the Theme wrapper; passed positionally.",
  },
  props: [
    {
      name: "primary",
      type: "string | (() => string)",
      description: "Primary color override (any CSS color value, e.g. an oklch() value). Sets --primary for the wrapped subtree.",
    },
    {
      name: "secondary",
      type: "string | (() => string)",
      description: "Secondary color override. Sets --secondary for the wrapped subtree.",
    },
    {
      name: "style",
      type: "string | object | (() => string | object)",
      description: "Merged with the generated token styles. Use it to override any other token (e.g. --primary-foreground, --radius, --error).",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra class(es) merged with the internal sp-theme class.",
    },
  ],
};
