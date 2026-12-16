import { h } from "sigpro";
import { Dock, toast } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const icon = (d: string | string[], color: string) =>
  h("svg", { viewBox: "0 0 24 24", width: "22", height: "22", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", style: `color:${color}` },
    Array.isArray(d) ? d.map((p) => h("path", { d: p })) : h("path", { d }),
  );

const items = [
  { label: "Home", icon: icon("M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", "#2563eb"), onSelect: () => toast("Home") },
  { label: "Search", icon: icon(["M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z", "m21 21-4.3-4.3"], "#0ea5e9"), onSelect: () => toast("Search") },
  { label: "Messages", icon: icon("M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", "#16a34a"), badge: 3, onSelect: () => toast("Messages") },
  { label: "Files", icon: icon(["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6"], "#d97706"), onSelect: () => toast("Files") },
  { label: "Settings", icon: icon(["M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 1-2.1-.27l-.13-.13a2 2 0 0 0-2.83 0l-.31.31a2 2 0 0 0 0 2.83l.13.13a2 2 0 0 1 .27 2.1l-.09.15a2 2 0 0 1-1.74 1H2a2 2 0 0 0-2 2v.44a2 2 0 0 0 2 2h.18a2 2 0 0 1 1.74 1l.09.15a2 2 0 0 1-.27 2.1l-.13.13a2 2 0 0 0 0 2.83l.31.31a2 2 0 0 0 2.83 0l.13-.13a2 2 0 0 1 2.1-.27l.15.09a2 2 0 0 1 1 1.74V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 1 2.1.27l.13.13a2 2 0 0 0 2.83 0l.31-.31a2 2 0 0 0 0-2.83l-.13-.13a2 2 0 0 1-.27-2.1l.09-.15a2 2 0 0 1 1.74-1H22a2 2 0 0 0 2-2v-.44a2 2 0 0 0-2-2h-.18a2 2 0 0 1-1.74-1l-.09-.15a2 2 0 0 1 .27-2.1l.13-.13a2 2 0 0 0 0-2.83l-.31-.31a2 2 0 0 0-2.83 0l-.13.13a2 2 0 0 1-2.1.27l-.15-.09a2 2 0 0 1-1-1.74V4a2 2 0 0 0-2-2Z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"], "#6b7280"), onSelect: () => toast("Settings") },
];

export const dockPage: ComponentPage = {
  id: "dock",
  title: "Dock",
  description: "macOS-style launcher row with pointer magnification. Use side + fixed to anchor it.",
  playground: {
    options: [
      {
        id: "side",
        label: "Side",
        values: [
          { value: "none", label: "none (inline)" },
          { value: "bottom", label: "bottom" },
          { value: "top", label: "top" },
          { value: "left", label: "left" },
          { value: "right", label: "right" },
        ],
      },
      {
        id: "magnify",
        label: "Magnify",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      },
    ],
    render: (v) => {
      const side = v.side === "none" ? undefined : (v.side as "top" | "bottom" | "left" | "right");
      if (!side) {
        return div({ style: "min-height:180px;display:flex;align-items:center;justify-content:center;padding:1.5rem;" }, [
          Dock({ items, magnify: v.magnify !== "false" }),
        ]);
      }
      // Demo: absolute inside a relative container (scroll/content stays inside, dock doesn't move)
      return div({ style: "position:relative;min-height:260px;width:100%;border:1px dashed var(--border);border-radius:var(--radius);overflow:hidden;background:var(--muted);" }, [
        div({ style: "height:260px;overflow:auto;padding:1rem 1rem 5rem 1rem;" }, [
          h("p", { style: "margin:0 0 .75rem 0;color:var(--muted-foreground);font-size:.875rem;" }, "Contenido con scroll..."),
          ...Array.from({ length: 12 }, (_, i) =>
            h("p", { style: "margin:0 0 .5rem 0;font-size:.875rem;" }, `Línea ${i + 1}`)
          ),
        ]),
        Dock({
          items,
          side,
          fixed: false,
          magnify: v.magnify !== "false",
        }),
      ]);
    },
    code: (v) => {
      const side = v.side === "none" ? undefined : v.side;
      if (!side) {
        return `Dock({
  items: [
    { label: "Home", icon: HomeIcon(), onSelect: () => {} },
    { label: "Messages", icon: MessagesIcon(), badge: 3 },
    { label: "Settings", icon: SettingsIcon() },
  ],
})`;
      }
      return `div({ style: "position:relative; height:100dvh; overflow:hidden;" },
  main({ style: "height:100%; overflow:auto;" }, /* contenido */),
  Dock({
    side: "${side}",
    fixed: false, // true = fijo al viewport
    magnify: ${v.magnify !== "false"},
    items: [
      { label: "Home", icon: HomeIcon(), onSelect: () => {} },
      { label: "Messages", icon: MessagesIcon(), badge: 3 },
      { label: "Settings", icon: SettingsIcon() },
    ],
  }),
)`;
    },
  },
  examples: [],
  options: [
    { name: "items", type: "DockItem[]", description: "Items to show ({label, icon, href?, onSelect?, disabled?, badge?, color?, class?})." },
    { name: "side", type: '"bottom" | "top" | "left" | "right"', description: "Anchors the dock to a side. Omit for inline layout." },
    { name: "fixed", type: "boolean", default: "false", description: "When side is set: fixed to viewport (no scroll) instead of absolute to the positioned parent." },
    { name: "offset", type: "string", default: '"1rem"', description: "Distance from the anchored edge." },
    { name: "orientation", type: '"horizontal" | "vertical"', description: "Layout axis. Inferred from side by default." },
    { name: "baseSize", type: "number", default: "48", description: "Resting icon size in px." },
    { name: "maxSize", type: "number", default: "72", description: "Magnified icon size in px under the pointer." },
    { name: "range", type: "number", default: "baseSize * 3", description: "Magnification falloff distance in px." },
    { name: "magnify", type: "boolean", default: "true", description: "Enable pointer magnification." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables interaction and magnification." },
    { name: "onSelect", type: "(item, index) => void", description: "Called when an item is selected." },
  ],
};
