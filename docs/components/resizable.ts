import type { ComponentPage } from "../page.ts";

const paneCode = `const pane = (text, background) =>
  div({
    style: "display:grid; place-items:center; height:100%; min-height:0; background:" + background + "; color:var(--muted-foreground); font-size:.8rem;",
  }, text);`;

export const resizablePage: ComponentPage = {
  id: "resizable",
  title: "Resizable",
  description:
    "Two resizable panels with mouse or arrow keys (Shift = large steps).",
  demos: [
    {
      id: "horizontal",
      label: "Horizontal",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Resizable } from "sigproui";

${paneCode}

return div({ class: "w-full max-w-136" }, [
  Resizable({
    orientation: "horizontal",
    defaultSize: 40,
    first: pane("Panel A", "var(--muted)"),
    second: pane("Panel B", "var(--accent)"),
  }),
]);`,
    },
    {
      id: "vertical",
      label: "Vertical",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Resizable } from "sigproui";

${paneCode}

return div({ class: "w-full max-w-136" }, [
  Resizable({
    orientation: "vertical",
    defaultSize: 40,
    first: pane("Top", "var(--accent)"),
    second: pane("Bottom", "var(--card)"),
  }),
]);`,
    },
    {
      id: "nested",
      label: "Mixed layout",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Resizable } from "sigproui";

${paneCode}

return div({ class: "w-full max-w-136" }, [
  Resizable({
    orientation: "horizontal",
    defaultSize: 35,
    min: 20,
    max: 80,
    first: pane("Sidebar", "var(--muted)"),
    second: Resizable({
      orientation: "vertical",
      defaultSize: 40,
      min: 20,
      max: 80,
      first: pane("Top", "var(--accent)"),
      second: pane("Bottom", "var(--card)"),
    }),
  }),
]);`,
    },
  ],
  props: [
    { name: "first / second", type: "Child", description: "Content of each panel." },
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Layout axis." },
    { name: "defaultSize", type: "number", default: "50", description: "Initial percentage of the first panel." },
    { name: "min / max", type: "number", default: "15 / 85", description: "Limits for the first panel." },
  ],
};
