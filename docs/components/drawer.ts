import type { ComponentPage } from "../page.ts";

export const drawerPage: ComponentPage = {
  id: "drawer",
  title: "Drawer",
  description:
    "Panel that slides in from any edge (Sheet is an alias defaulting to the right side). The bottom side shows a drag handle.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Drawer } from "sigproui";

const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open drawer"),
  Drawer(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Settings",
      description: "Side panel.",
      footer: Button({ variant: "outline", onclick: () => open(false) }, "Close"),
    },
    p("Panel content."),
  ),
]);`,
    },
    {
      id: "sides",
      label: "Sides",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Drawer } from "sigproui";

const open = signal(null);

return div({ class: "flex flex-wrap gap-2" }, [
  ...["left", "right", "top", "bottom"].map((side) =>
    Button({ variant: "outline", onclick: () => open(side) }, side),
  ),
  ...["left", "right", "top", "bottom"].map((side) =>
    Drawer(
      {
        open: () => open() === side,
        onOpenChange: (v) => { if (!v) open(null); },
        side,
        title: side + " drawer",
        description: "Slides in from the " + side + " edge.",
      },
      p("Panel content."),
    ),
  ),
]);`,
    },
    {
      id: "fullwidth",
      label: "Full width",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Drawer } from "sigproui";

const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open wide drawer"),
  Drawer(
    {
      open,
      onOpenChange: (v) => open(v),
      side: "right",
      fullwidth: true,
      title: "Full width drawer",
    },
    p("The panel stretches across the viewport."),
  ),
]);`,
    },
  ],
  usage: "Drawer({ PROPS, EVENTS }, CONTENT) · Sheet({ PROPS, EVENTS }, CONTENT)",
  content: {
    type: "Child | Child[]",
    description: "Panel body rendered between the header and footer; passed positionally after the props object (also on the Sheet alias).",
  },
  props: [
    { name: "open", type: "boolean | (() => boolean)", description: "Open state, usually a signal." },
    { name: "side", type: '"left" | "right" | "top" | "bottom"', default: '"left"', description: "Edge from which the panel enters." },
    { name: "title / description", type: "Child", description: "Panel header." },
    { name: "footer", type: "Child", description: "Actions at the bottom of the panel." },
    { name: "dismissible / showClose", type: "boolean", default: "true", description: "Close by clicking outside / close button." },
    { name: "fullwidth / fullscreen", type: "boolean", default: "false", description: "Stretch the panel or take over the viewport." },
    { name: "closeLabel", type: "string", description: "Accessible label for the close button." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the drawer opens or closes." },
  ],
};
