import type { ComponentPage } from "../page.ts";

export const iconPage: ComponentPage = {
  id: "icon",
  title: "Icon",
  description:
    "Inline SVG icons that inherit the text color. The built-in set is adapted from Lucide (ISC); registerIcon() accepts the inner markup of any other library (Tabler, Phosphor, Heroicons, Material…).",
  demos: [
    {
      id: "gallery",
      label: "Gallery",
      code: `return div({ class: "w-full" },
  div({ class: "grid gap-1", style: "grid-template-columns:repeat(auto-fill,minmax(5.5rem,1fr));" },
    iconNames().map((name) =>
      div({ class: "flex flex-col items-center gap-1 p-2 rounded-md", style: "background:var(--muted);" }, [
        Icon({ name, size: 22 }),
        span({ style: "font-size:.65rem;color:var(--muted-foreground);text-align:center;word-break:break-all;" }, name),
      ]),
    ),
  ),
);`,
    },
    {
      id: "sizes",
      label: "Sizes & colors",
      code: `return div({ class: "flex flex-wrap items-end gap-4" }, [
  Icon({ name: "mail", size: "sm" }),
  Icon({ name: "mail" }),
  Icon({ name: "mail", size: "lg" }),
  Icon({ name: "mail", size: 48, style: "color:var(--error);" }),
  Icon({ name: "heart", size: 32, style: "color:var(--error);fill:var(--error);" }),
  span({ style: "font-size:.8rem;color:var(--muted-foreground);max-width:16rem;" },
    "Icons inherit currentColor — set color on the icon or any ancestor."),
]);`,
    },
    {
      id: "custom",
      label: "registerIcon()",
      code: `// Any library's inner <svg> markup works. fill:true for solid sets.
registerIcon("demo-solid-star", '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8-5.1-4.7 6.9-.8z"/>', { fill: true });

return div({ class: "flex flex-wrap items-center gap-3" }, [
  Icon({ name: "demo-solid-star", size: 28, style: "color:var(--warning);" }),
  Icon({ name: "star", size: 28, style: "color:var(--warning);" }),
  span({ style: "font-size:.8rem;color:var(--muted-foreground);max-width:20rem;" },
    "Left: registered fill-based icon. Right: built-in stroke-based star."),
]);`,
    },
  ],
  content: {
    type: "—",
    description: "No content slot: the glyph comes from name / registerIcon().",
  },
  props: [
    { name: "name", type: "IconName | (() => IconName)", description: "Registered icon name. Built-ins autocomplete; custom names are plain strings." },
    { name: "size", type: 'number | "sm" | "default" | "lg" | (() => …)', default: '"default"', description: "Pixel size, or the canonical scale (sm 16 · default 24 · lg 32)." },
    { name: "strokeWidth", type: "number | (() => number)", default: "2", description: "Stroke width for stroke-based artwork." },
    { name: "registerIcon(name, markup, opts?)", type: "function", description: "Register (or override) an icon from any library: pass the inner markup of its <svg>. opts: { fill?: boolean; viewBox?: string }." },
    { name: "iconNames()", type: "() => string[]", description: "All registered icon names — handy for galleries and pickers." },
  ],
};