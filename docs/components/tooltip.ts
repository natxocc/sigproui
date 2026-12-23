import type { ComponentPage } from "../page.ts";

export const tooltipPage: ComponentPage = {
  id: "tooltip",
  title: "Tooltip",
  description: "Short text on hover or focus, connected with aria-describedby.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Tooltip } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Tooltip(
    { trigger: Button({ size: "icon", "aria-label": "Save" }, "💾") },
    "Save changes",
  ),
  Tooltip(
    { trigger: Button({ variant: "outline" }, "Delete"), side: "right" },
    "Delete permanently",
  ),
]);`,
    },
    {
      id: "sides",
      label: "Sides",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Tooltip } from "sigproui";

const tip = (side) =>
  Tooltip(
    { side, trigger: Button({ variant: "outline" }, side) },
    "Tooltip on the " + side,
  );

return div({ class: "flex flex-wrap items-center gap-2 p-8" }, [
  tip("top"),
  tip("bottom"),
  tip("left"),
  tip("right"),
]);`,
    },
    {
      id: "delay",
      label: "Delay",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Tooltip } from "sigproui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Tooltip(
    { trigger: Button({ variant: "outline" }, "No delay"), delay: 0 },
    "Appears instantly",
  ),
  Tooltip(
    { trigger: Button({ variant: "outline" }, "Slow"), delay: 600 },
    "Appears after 600ms",
  ),
]);`,
    },
  ],
  content: {
    type: "Child",
    description: "Tooltip text; passed positionally after the props object.",
  },
  props: [
    { name: "trigger", type: "Element", description: "Element that triggers the tooltip on hover/focus." },
    { name: "side", type: '"top" | "bottom" | "left" | "right"', default: '"top"', description: "Position relative to the trigger." },
    { name: "delay", type: "number", default: "120", description: "Opening delay in ms." },
    { name: "sideOffset", type: "number", default: "6", description: "Distance from the trigger in px." },
  ],
};
