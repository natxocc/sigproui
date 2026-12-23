import type { ComponentPage } from "../page.ts";

const projectItems = `const items = [
  {
    id: "src",
    label: "src",
    icon: Icon({ name: "folder", size: 16 }),
    children: [
      {
        id: "components",
        label: "components",
        icon: Icon({ name: "folder", size: 16 }),
        children: [
          { id: "button", label: "button.ts", icon: Icon({ name: "file", size: 16 }) },
          { id: "tree", label: "tree.ts", icon: Icon({ name: "file", size: 16 }) },
          { id: "navbar", label: "navbar.ts", icon: Icon({ name: "file", size: 16 }) },
        ],
      },
      {
        id: "core",
        label: "core",
        icon: Icon({ name: "folder", size: 16 }),
        children: [
          { id: "state", label: "state.ts", icon: Icon({ name: "file", size: 16 }) },
          { id: "cn", label: "cn.ts", icon: Icon({ name: "file", size: 16 }) },
        ],
      },
      { id: "index", label: "index.ts", icon: Icon({ name: "file", size: 16 }) },
    ],
  },
  {
    id: "docs",
    label: "docs",
    icon: Icon({ name: "folder", size: 16 }),
    children: [
      { id: "main", label: "main.ts", icon: Icon({ name: "file", size: 16 }) },
      { id: "pages", label: "components", icon: Icon({ name: "folder", size: 16 }) },
    ],
  },
  { id: "package", label: "package.json", icon: Icon({ name: "file-text", size: 16 }) },
  { id: "readme", label: "README.md", icon: Icon({ name: "file-text", size: 16 }) },
];`;

export const treePage: ComponentPage = {
  id: "tree",
  title: "Tree",
  description:
    "Nested, collapsible tree with optional tri-state checkboxes and a built-in quick search that filters and highlights labels.",
  demos: [
    {
      id: "basic",
      label: "File tree",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Icon, Tree } from "sigproui";

${projectItems}

const selected = signal("tree");
const kind = signal("");

return div({ class: "flex flex-col gap-2 w-full" }, [
  Tree({
    items,
    selected,
    onSelect: (id, node) => {
      selected(id);
      // node.children tells a collapsible header from a leaf item.
      kind(node.children ? "collapsible header" : "leaf item");
    },
    expanded: ["src", "components"],
  }),
  p({ class: "demo-desc" }, () => "selected = " + selected() + (kind() ? " (" + kind() + ")" : "")),
]);`,
    },
    {
      id: "checkable",
      label: "Checkboxes",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Icon, Tree } from "sigproui";

${projectItems}

const checked = signal(["button", "tree"]);

return div({ class: "flex flex-col gap-2 w-full" }, [
  Tree({
    items,
    checkable: true,
    checked,
    onCheckedChange: (ids) => checked(ids),
    expanded: ["src", "components"],
  }),
  p({ class: "demo-desc" }, () => "checked = [" + checked().join(", ") + "]"),
]);`,
    },
    {
      id: "search",
      label: "Quick search",
      code: `// import { Icon, Tree } from "sigproui";

${projectItems}

// Typical usage: search enabled by default; type "comp" or "ts" to filter.
return Tree({
  items,
  checkable: true,
  expanded: ["src"],
});`,
    },
    {
      id: "no-search",
      label: "Without search",
      code: `// import { Icon, Tree } from "sigproui";

${projectItems}

return Tree({ items, searchable: false, expanded: ["docs"] });`,
    },
    {
      id: "disabled",
      label: "Disabled node",
      code: `// import { Tree } from "sigproui";

return Tree({
  items: [
    {
      id: "root",
      label: "Workspace",
      children: [
        { id: "readme", label: "README.md" },
        { id: "locked", label: "secret.env", disabled: true },
        {
          id: "nested",
          label: "archived",
          children: [{ id: "old", label: "old-report.pdf" }],
        },
      ],
    },
  ],
  checkable: true,
  expanded: ["root", "nested"],
});`,
    },
    {
      id: "controlled",
      label: "Controlled",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Icon, Tree } from "sigproui";

${projectItems}

const expanded = signal(["src"]);
const selected = signal("index");

return div({ class: "flex flex-col gap-3 w-full" }, [
  Tree({
    items,
    expanded,
    onExpandedChange: (ids) => expanded(ids),
    selected,
    onSelect: (id) => selected(id),
  }),
  div({ class: "flex gap-2" }, [
    Button({ variant: "outline", size: "sm", onclick: () => expanded(["src", "components", "docs"]) }, "Expand all"),
    Button({ variant: "outline", size: "sm", onclick: () => expanded([]) }, "Collapse all"),
  ]),
]);`,
    },
    {
      id: "dnd",
      label: "Drag and drop",
      code: `// import { signal } from "sigpro";
// import { Icon, moveTreeItem, Tree } from "sigproui";

const items = signal([
  { id: "src", label: "src", icon: () => Icon({ name: "folder", size: 16 }), children: [
    { id: "app", label: "app.ts", icon: () => Icon({ name: "file", size: 16 }) },
    { id: "ui", label: "ui.ts", icon: () => Icon({ name: "file", size: 16 }) },
  ]},
  { id: "docs", label: "docs", icon: () => Icon({ name: "folder", size: 16 }), children: [
    { id: "readme", label: "README.md", icon: () => Icon({ name: "file-text", size: 16 }) },
  ]},
  { id: "pkg", label: "package.json", icon: () => Icon({ name: "file-text", size: 16 }) },
]);

return Tree({
  items,
  draggable: true,
  expanded: ["src", "docs"],
  onMove: (move) => items(moveTreeItem(items(), move)),
});`,
    },
  ],
  props: [
    { name: "items", type: "TreeItem[]", description: "One entry per node; nodes with children are expandable.", of: [
        { name: "id", type: "string", description: "Unique key for the node." },
        { name: "label", type: "string", description: "Node text." },
        { name: "icon", type: "Child", description: "Icon shown before the label (e.g. Icon({ name: \"folder\" }))." },
        { name: "badge", type: "Child", description: "Badge or counter shown before the trailing slot (e.g. unread count)." },
        { name: "trailing", type: "Child", description: "Content aligned to the right edge (actions, counts, status dots…)." },
        { name: "children", type: "TreeItem[]", description: "Nested nodes, recursively (same shape)." },
        { name: "disabled", type: "boolean", default: "false", description: "Non-selectable node." },
      ] },
    { name: "checkable", type: "boolean", default: "false", description: "Shows a checkbox per node; parent boxes are tri-state (checked / indeterminate / unchecked) and toggle their leaf descendants." },
    { name: "checked", type: "string[] | (() => string[])", description: "Checked leaf ids. Controlled when given a reactive getter; a plain array seeds the initial state." },
    { name: "selected", type: "string | null | (() => string | null)", description: "Selected node id. Controlled when given a reactive getter; a plain value seeds the initial state." },
    { name: "expanded", type: "string[] | (() => string[])", description: "Expanded node ids. Controlled when given a reactive getter; a plain array seeds the initial state." },
    { name: "searchable", type: "boolean", default: "true", description: "Shows the quick search input above the tree. Typing filters, highlights matches, keeps ancestor paths and auto-expands them." },
    { name: "searchPlaceholder", type: "string", default: "i18n `search`", description: "Placeholder and accessible label of the search input." },
    { name: "empty", type: "string", default: "i18n `noResults`", description: "Message shown when the search has no matches." },
    { name: "draggable", type: "boolean", default: "false", description: "Enables native drag and drop on rows." },
  ],
  events: [
    { name: "onCheckedChange", type: "(checked: string[]) => void", description: "Called with the checked leaf ids in tree order whenever a checkbox changes." },
    { name: "onSelect", type: "(id: string, node: TreeItem) => void", description: "Called with the node id and the node itself when a row is selected; check `node.children` to tell a collapsible header from a leaf item." },
    { name: "onExpandedChange", type: "(expanded: string[]) => void", description: "Called with the expanded node ids whenever a branch is expanded or collapsed." },
    { name: "onMove", type: "(move: { fromId, toId, position }) => void", description: "Called when a dragged node is dropped. position is \"before\", \"after\" or \"inside\"; \"inside\" nests the item in the target node's children (targets with a children array accept it)." },
  ],
};
