import type { ComponentPage } from "../page.ts";

const itemsCode = `const last = signal("—");

const items = [
  { label: "Home", icon: span({ style: "font-size:1.5rem" }, "🏠"), onSelect: () => last("Home") },
  { label: "Search", icon: span({ style: "font-size:1.5rem" }, "🔍"), onSelect: () => last("Search") },
  { label: "Messages", icon: span({ style: "font-size:1.5rem" }, "💬"), badge: 3, onSelect: () => last("Messages") },
  { label: "Settings", icon: span({ style: "font-size:1.5rem" }, "⚙️"), onSelect: () => last("Settings") },
];`;

export const dockPage: ComponentPage = {
  id: "dock",
  title: "Dock",
  description: "macOS-style launcher row with pointer magnification. Use side + fixed to anchor it.",
  demos: [
    {
      id: "inline",
      label: "Inline",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Dock } from "sigproui";

${itemsCode}

return div({ class: "flex flex-col items-center gap-3 w-full" }, [
  div({ style: "min-height:180px; display:flex; align-items:center; justify-content:center; width:100%; padding:1.5rem;" }, [
    Dock({ items }),
  ]),
  p({ class: "demo-desc" }, () => "selected = " + last()),
]);`,
    },
    {
      id: "anchored",
      label: "Anchored",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Dock } from "sigproui";

${itemsCode}

return div({ class: "flex flex-col gap-2 w-full" }, [
  div({
    style: "position:relative; min-height:260px; width:100%; border:1px dashed var(--border); border-radius:var(--radius); overflow:hidden; background:var(--muted);",
  }, [
    div({ style: "height:260px; overflow:auto; padding:1rem 1rem 5rem;" }, [
      p({ style: "margin:0 0 0.5rem; color:var(--muted-foreground); font-size:.875rem;" }, "Scrollable content — the dock stays anchored."),
    ]),
    Dock({ items, side: "bottom", fixed: false }),
  ]),
  p({ class: "demo-desc" }, () => "selected = " + last()),
]);`,
    },
    {
      id: "still",
      label: "No magnification",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Dock } from "sigproui";

${itemsCode}

return Dock({ items, magnify: false });`,
    },
  ],
  props: [
    { name: "items", type: "DockItem[]", description: "One entry per launcher icon.", of: [
        { name: "label", type: "string", description: "Tooltip / accessible name." },
        { name: "icon", type: "Child", description: "Icon content (defaults to the label's initial)." },
        { name: "href", type: "string", description: "When present, renders as a link." },
        { name: "onSelect", type: "() => void", description: "Click handler for non-link entries." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-interactive icon." },
        { name: "badge", type: "Child", description: "Small badge over the icon (e.g. unread count)." },
        { name: "color", type: "string", description: "Icon accent color (CSS color)." },
        { name: "class", type: "PropValue<string>", description: "Extra classes for this entry." },
      ] },
    { name: "side", type: '"bottom" | "top" | "left" | "right"', description: "Anchors the dock to a side. Omit for inline layout." },
    { name: "fixed", type: "boolean", default: "false", description: "When side is set: fixed to viewport (no scroll) instead of absolute to the positioned parent." },
    { name: "offset", type: "string", default: '"1rem"', description: "Distance from the anchored edge." },
    { name: "orientation", type: '"horizontal" | "vertical"', description: "Layout axis. Inferred from side by default." },
    { name: "baseSize", type: "number", default: "48", description: "Resting icon size in px." },
    { name: "maxSize", type: "number", default: "72", description: "Magnified icon size in px under the pointer." },
    { name: "range", type: "number", default: "baseSize * 3", description: "Magnification falloff distance in px." },
    { name: "magnify", type: "boolean", default: "true", description: "Enable pointer magnification." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables interaction and magnification." },
  ],
  events: [
    { name: "onSelect", type: "(item, index) => void", description: "Called when an item is selected." },
    { name: "items[].onSelect", type: "() => void", description: "Per-item selection callback." },
  ],
};
