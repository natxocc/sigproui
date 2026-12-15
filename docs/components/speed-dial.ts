import { SpeedDial, toast } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";
import { h } from "sigpro";

const icon = (d: string) => h("svg", {viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, h("path",{d}));

const actions = [
  { icon: icon("M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"), label: "Edit", onClick: () => toast("Edit") },
  { icon: icon("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"), label: "Share", onClick: () => toast("Share") },
  { icon: icon("M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"), label: "Delete", onClick: () => toast("Delete") },
];

export const speedDialPage: ComponentPage = {
  id: "speed-dial",
  title: "SpeedDial",
  description: "Floating action button that reveals quick actions.",
  playground: {
    options: [],
    render: () => div({ style: "min-height:220px;display:flex;align-items:flex-end;justify-content:center;padding:1rem;" }, [
      SpeedDial({ actions, direction: "up" }),
    ]),
    code: () => `SpeedDial({
  direction: "up",
  actions: [
    { icon: EditIcon(), label: "Edit", onClick: () => {} },
    { icon: ShareIcon(), label: "Share", onClick: () => {} },
  ],
})`,
  },
  examples: [],
  options: [
    { name: "actions", type: "SpeedDialAction[]", description: "Actions shown when opened ({icon,label,onClick,disabled})." },
    { name: "icon", type: "Child", description: "Main trigger icon." },
    { name: "open / onOpenChange", type: "boolean / (open:boolean)=>void", description: "Controlled open state." },
    { name: "direction", type: '"up" | "down" | "left" | "right"', default: '"up"', description: "Direction where actions expand." },
  ],
};
