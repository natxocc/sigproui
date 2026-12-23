import type { ComponentPage } from "../page.ts";

const actionsCode = `const last = signal("—");

const actions = [
  { icon: span({ style: "font-size:1.1rem" }, "✏️"), label: "Edit", onClick: () => last("Edit") },
  { icon: span({ style: "font-size:1.1rem" }, "↗️"), label: "Share", onClick: () => last("Share") },
  { icon: span({ style: "font-size:1.1rem" }, "🗑️"), label: "Delete", onClick: () => last("Delete") },
];`;

export const speedDialPage: ComponentPage = {
  id: "speed-dial",
  title: "SpeedDial",
  description: "Floating action button that reveals quick actions.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { SpeedDial } from "sigproui";

${actionsCode}

return div({ class: "flex flex-col gap-2 w-full" }, [
  div({ style: "min-height:220px; display:flex; align-items:flex-end; justify-content:center; padding:1rem;" }, [
    SpeedDial({ actions, direction: "up" }),
  ]),
  p({ class: "demo-desc" }, () => "selected = " + last()),
]);`,
    },
    {
      id: "directions",
      label: "Directions",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { SpeedDial } from "sigproui";

${actionsCode}

return div({ class: "flex flex-col gap-2 w-full" }, [
  div({ style: "min-height:200px; display:flex; align-items:center; justify-content:center; gap:6rem; padding:1rem;" }, [
    SpeedDial({ actions, direction: "right" }),
    SpeedDial({ actions, direction: "down" }),
  ]),
  p({ class: "demo-desc" }, () => "selected = " + last()),
]);`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { SpeedDial } from "sigproui";

${actionsCode}

const open = signal(false);

return div({ class: "flex flex-col gap-2 w-full" }, [
  div({ style: "min-height:220px; display:flex; align-items:flex-end; justify-content:center; padding:1rem;" }, [
    SpeedDial({
      actions,
      open,
      onOpenChange: (v) => open(v),
      direction: "up",
    }),
  ]),
  p({ class: "demo-desc" }, () => "open = " + open() + " · selected = " + last()),
]);`,
    },
  ],
  props: [
    { name: "actions", type: "SpeedDialAction[]", description: "Actions shown when opened ({icon,label,onClick,disabled})." },
    { name: "icon", type: "Child", description: "Main trigger icon." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state (reactive getter or value)." },
    { name: "direction", type: '"up" | "down" | "left" | "right"', default: '"up"', description: "Direction where actions expand." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the speed dial opens or closes." },
    { name: "actions[].onClick", type: "() => void", description: "Called when an action is chosen." },
  ],
};
