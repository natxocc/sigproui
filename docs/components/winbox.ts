import type { ComponentPage } from "../page.ts";

export const winboxPage: ComponentPage = {
  id: "winbox",
  title: "Winbox",
  description:
    "Non-blocking floating window: move, resize, minimize and maximize it while the page behind stays interactive. At least part of its title bar always stays on screen.",
  demos: [
    {
      id: "basic",
      label: "Floating window",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Input, Winbox } from "sigproui";

const open = signal(false);

return div([
  Button({ onclick: () => open(true) }, "Open window"),
  Winbox({
    open,
    onOpenChange: (v) => open(v),
    title: "Project settings",
    footer: [
      Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
      Button({ onclick: () => open(false) }, "Save"),
    ],
  },
    p("Drag the title bar to move the window, or grab an edge or corner to resize it. Double-click the title bar to maximize."),
    Input({ placeholder: "Project name…" }),
  ),
]);`,
    },
    {
      id: "non-blocking",
      label: "Non-blocking",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Winbox } from "sigproui";

const floating = signal(false);
const clicks = signal(0);

return div([
  div({ class: "flex flex-wrap items-center gap-2" }, [
    Button({ onclick: () => floating(true) }, "Open window"),
    Button({
      variant: "outline",
      onclick: () => clicks(clicks() + 1),
    }, () => "Background clicks: " + clicks()),
  ]),
  Winbox({
    open: floating,
    onOpenChange: (v) => floating(v),
    title: "Notes",
    defaultPosition: { x: 24, y: 72 },
    defaultSize: { width: 360, height: 240 },
  },
    p("There is no backdrop, focus trap or scroll lock: the buttons, links and inputs behind this window keep working."),
    span({ class: "text-muted-foreground" }, "Minimize it to leave just the title bar on screen."),
  ),
]);`,
    },
    {
      id: "fixed",
      label: "Fixed window",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Winbox } from "sigproui";

const open = signal(false);

return div([
  Button({ variant: "outline", onclick: () => open(true) }, "Open fixed window"),
  Winbox({
    open,
    onOpenChange: (v) => open(v),
    title: "Locked",
    draggable: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    footer: Button({ onclick: () => open(false) }, "Close"),
  }, p("This window cannot be moved or resized.")),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Window body rendered between the title bar and footer; passed positionally after the props object.",
  },
  props: [
    { name: "open", type: "boolean | (() => boolean)", description:
        "Open state, usually a signal. A plain boolean is uncontrolled." },
    { name: "title / icon", type: "Child", description: "Title-bar content and optional leading glyph." },
    { name: "footer", type: "Child", description: "Optional action bar at the bottom of the window." },
    { name: "defaultPosition / defaultSize", type: "{ x, y } / { width, height }", default: "centered / 560 × 360", description: "Initial geometry in px, clamped to the viewport." },
    { name: "minWidth / minHeight", type: "number", default: "320 / 180", description: "Smallest size the window can be resized to." },
    { name: "margin", type: "number", default: "8", description: "Gap used to fit the initial size inside the viewport." },
    { name: "draggable / resizable", type: "boolean", default: "true", description: "Move from the title bar and resize from edges/corners." },
    { name: "minimizable / maximizable / closable", type: "boolean", default: "true", description: "Which title-bar controls are rendered." },
    { name: "closeOnEscape", type: "boolean", default: "true", description: "Escape closes the window while focus is inside it." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the close button, Escape or setOpen changes it." },
    { name: "onMinimizeChange", type: "(state: boolean) => void", description: "Observe minimize/maximize changes from outside." },
    { name: "onMaximizeChange", type: "(state: boolean) => void", description: "Observe minimize/maximize changes from outside." },
  ],
};
