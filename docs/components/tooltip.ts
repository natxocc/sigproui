import type { ComponentPage } from "../page.ts";

export const tooltipPage: ComponentPage = {
  id: "tooltip",
  title: "Tooltip",
  description: "Short text on hover or focus, connected with aria-describedby.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `return div({ class: "flex flex-wrap items-center gap-2" }, [
  Tooltip({
    trigger: Button({ size: "icon", "aria-label": "Save" }, "💾"),
    children: "Save changes",
  }),
  Tooltip({
    trigger: Button({ variant: "outline" }, "Delete"),
    children: "Delete permanently",
    side: "right",
  }),
]);`,
    },
    {
      id: "sides",
      label: "Sides",
      code: `const tip = (side) =>
  Tooltip({
    side,
    trigger: Button({ variant: "outline" }, side),
    children: "Tooltip on the " + side,
  });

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
      code: `return div({ class: "flex flex-wrap items-center gap-2" }, [
  Tooltip({
    trigger: Button({ variant: "outline" }, "No delay"),
    children: "Appears instantly",
    delay: 0,
  }),
  Tooltip({
    trigger: Button({ variant: "outline" }, "Slow"),
    children: "Appears after 600ms",
    delay: 600,
  }),
]);`,
    },
  ],
  props: [
    { name: "children", type: "Child", description: "Text shown by the tooltip." },
    { name: "trigger", type: "Element", description: "Element that triggers the tooltip on hover/focus." },
    { name: "side", type: '"top" | "bottom" | "left" | "right"', default: '"top"', description: "Position relative to the trigger." },
    { name: "delay", type: "number", default: "120", description: "Opening delay in ms." },
  ],
};
