import type { ComponentPage } from "../page.ts";

export const toolbarPage: ComponentPage = {
  id: "toolbar",
  title: "Toolbar",
  description:
    "Horizontal layout row for actions and controls with wrapping and nested clusters. Use Separator dividers between clusters.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, Toolbar } from "ignaui";

const last = signal("");

return div({ class: "flex flex-col gap-3" }, [
  Toolbar({ role: "toolbar", "aria-label": "Document actions" }, [
    Button({ variant: "outline", onclick: () => last("New") }, "New"),
    Button({ variant: "outline", onclick: () => last("Open") }, "Open"),
    Button({ variant: "outline", onclick: () => last("Save") }, "Save"),
  ]),
  p({ class: "demo-desc" }, () => (last() ? "Last action: " + last() : "Click an action")),
]);`,
    },
    {
      id: "groups",
      label: "Groups & separators",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, Separator, Toolbar } from "ignaui";

const last = signal("");
const sep = () => Separator({ orientation: "vertical", decorative: true });

return div({ class: "flex flex-col gap-3" }, [
  Toolbar({ role: "toolbar", "aria-label": "Editor actions" }, [
    Toolbar({ group: true }, [
      Button({ variant: "ghost", size: "sm", onclick: () => last("Undo") }, "Undo"),
      Button({ variant: "ghost", size: "sm", onclick: () => last("Redo") }, "Redo"),
    ]),
    sep(),
    Toolbar({ group: true }, [
      Button({ variant: "ghost", size: "sm", onclick: () => last("Bold") }, "Bold"),
      Button({ variant: "ghost", size: "sm", onclick: () => last("Italic") }, "Italic"),
      Button({ variant: "ghost", size: "sm", onclick: () => last("Underline") }, "Underline"),
    ]),
    sep(),
    Toolbar({ group: true }, [
      Button({ variant: "outline", size: "sm", onclick: () => last("Share") }, "Share"),
      Button({ size: "sm", onclick: () => last("Publish") }, "Publish"),
    ]),
  ]),
  p({ class: "demo-desc" }, () => (last() ? "Last action: " + last() : "Click an action")),
]);`,
    },
    {
      id: "wrapping",
      label: "Wrapping",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, Toolbar } from "ignaui";

const actions = ["Back", "Forward", "Reload", "Home", "Bookmarks", "History", "Downloads", "Settings"];

return div({ style: "width:100%;max-width:22rem;padding:1rem;border:1px solid var(--border);border-radius:var(--radius);" }, [
  Toolbar({ role: "toolbar", "aria-label": "Browser actions" },
    actions.map((label) => Button({ variant: "outline", size: "sm" }, label)),
  ),
]);`,
    },
    {
      id: "controls",
      label: "With controls",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, Input, Select, Separator, Toolbar } from "ignaui";

const query = signal("");
const mode = signal("all");
const sep = () => Separator({ orientation: "vertical", decorative: true });

return Toolbar({ role: "toolbar", "aria-label": "Filters", class: "items-center" }, [
  Toolbar({ group: true }, [
    Input({
      placeholder: "Search…",
      value: () => query(),
      oninput: (e) => query(e.target.value),
      style: "width: 12rem",
    }),
  ]),
  sep(),
  Toolbar({ group: true }, [
    Select({
      size: "sm",
      value: mode,
      onValueChange: (v) => mode(v),
      items: [
        { value: "all", label: "All" },
        { value: "open", label: "Open" },
        { value: "closed", label: "Closed" },
      ],
    }),
  ]),
  sep(),
  Toolbar({ group: true }, [
    Button({ variant: "outline", size: "sm" }, "Reset"),
    Button({ size: "sm" }, "Apply"),
  ]),
  p({ class: "demo-desc" }, () => "query=" + (query() || "—") + " mode=" + mode()),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Controls, nested Toolbar groups or Separator dividers rendered in the row; wraps to new lines when space is tight. Passed positionally after the props object.",
  },
  props: [
    {
      name: "group",
      type: "boolean",
      default: "false",
      description: "Render as a nested cluster that wraps as a unit and inherits the toolbar gap.",
    },
    {
      name: "class",
      type: "string",
      description: "Extra classes. Any DOM attribute (role, aria-label, style…) is forwarded via rest.",
    },
  ],
  events: [
    {
      name: "onclick, oninput…",
      type: "DOM event handlers",
      description: "Native handlers on inner controls work as usual; the container forwards any rest attributes.",
    },
  ],
};
