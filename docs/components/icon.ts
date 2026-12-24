import type { ComponentPage } from "../page.ts";

export const iconPage: ComponentPage = {
  id: "icon",
  title: "Icon",
  description:
    "Inline SVG icons that inherit the text color. The built-in set is adapted from Lucide (ISC); `registerIcon(name, markup, { fill?, viewBox? })` registers or overrides icons from any library (Tabler, Phosphor, Heroicons, Material…), and `iconNames()` lists them.",
  demos: [
    {
      id: "gallery",
      label: "Gallery",
      code: `// import { computed, signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Icon, Input, iconNames } from "ignaui";

const query = signal("");
const icons = computed(() => {
  const q = query().trim().toLowerCase();
  return iconNames().filter((name) => name.toLowerCase().includes(q));
});

return div({ class: "flex flex-col gap-3 w-full" }, [
  Input({
    type: "search",
    size: "sm",
    placeholder: "Search icons…",
    value: () => query(),
    oninput: (e) => query(e.target.value),
    class: "w-56",
  }),
  div({ class: "grid gap-1", style: "grid-template-columns:repeat(auto-fill,minmax(5.5rem,1fr));" },
    () => icons().length
      ? icons().map((name) =>
          div({ class: "flex flex-col items-center gap-1 p-2 rounded-md", style: "background:var(--muted);" }, [
            Icon({ name, size: 22 }),
            span({ style: "font-size:.65rem;color:var(--muted-foreground);text-align:center;word-break:break-all;" }, name),
          ]),
        )
      : p({ class: "demo-desc", style: "grid-column:1/-1;" }, "No icons match."),
  ),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes & colors",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Icon } from "ignaui";

return div({ class: "flex flex-wrap items-end gap-4" }, [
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
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Icon, registerIcon } from "ignaui";

// Any library's inner <svg> markup works. fill:true for solid sets.
registerIcon("demo-solid-star", '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8-5.1-4.7 6.9-.8z"/>', { fill: true });

return div({ class: "flex flex-wrap items-center gap-3" }, [
  Icon({ name: "demo-solid-star", size: 28, style: "color:var(--warning);" }),
  Icon({ name: "star", size: 28, style: "color:var(--warning);" }),
  span({ style: "font-size:.8rem;color:var(--muted-foreground);max-width:20rem;" },
    "Left: registered fill-based icon. Right: built-in stroke-based star."),
]);`,
    },
  ],
  props: [
    { name: "name", type: "IconName | (() => IconName)", description: "Registered icon name. Built-ins autocomplete; custom names are plain strings." },
    { name: "size", type: 'number | "sm" | "default" | "lg" | (() => …)', default: '"default"', description: "Pixel size, or the canonical scale (sm 16 · default 24 · lg 32)." },
    { name: "strokeWidth", type: "number | (() => number)", default: "2", description: "Stroke width for stroke-based artwork." },
  ],
};