import type { ComponentPage } from "../page.ts";

export const navbarPage: ComponentPage = {
  id: "navbar",
  title: "NavBar",
  description:
    "Flexible top bar wrapper (also exported as Navbar). Put whatever components you want in start, center and end.",
  demos: [
    {
      id: "basic",
      label: "Basic layout",
      code: `const page = signal("home");

return div({ class: "flex flex-col gap-3 w-full" }, [
  NavBar({
    start: span({ class: "font-bold" }, "sigproui"),
    center: [
      Button({ variant: "ghost", size: "sm", onclick: () => page("home") }, "Home"),
      Button({ variant: "ghost", size: "sm", onclick: () => page("components") }, "Components"),
      Button({ variant: "ghost", size: "sm", onclick: () => page("docs") }, "Docs"),
    ],
    end: [
      Button({ variant: "ghost", size: "sm" }, "Sign in"),
      Button({ size: "sm" }, "Get started"),
    ],
  }),
  p({ class: "demo-desc" }, () => "page = " + page()),
]);`,
    },
    {
      id: "custom",
      label: "Custom content",
      code: `return NavBar({
  start: [span({ class: "font-bold" }, "Acme"), " · docs"],
  end: Avatar({ text: "NC", size: "sm" }),
});`,
    },
    {
      id: "scroll-hide",
      label: 'onScroll: "hide"',
      code: `// onScroll: "hide" — the bar slides out of view while scrolling down and
// returns when scrolling up. Implies sticky positioning. Scroll the box below.
return div({ class: "flex flex-col gap-3 w-full" }, [
  p({ class: "demo-desc" }, "Scroll inside the dashed box — the bar hides on the way down, returns on the way up."),
  div({ style: "height:18rem; overflow:auto; border:1px dashed var(--border); border-radius:var(--radius);" }, [
    NavBar({
      start: span({ class: "font-bold" }, "sigproui"),
      end: Button({ size: "sm" }, "Action"),
      onScroll: "hide",
    }),
    ...Array.from({ length: 30 }, (_, i) => p({ style: "padding:0 1rem;" }, "Filler line " + (i + 1) + " — keep scrolling.")),
  ]),
]);`,
    },
    {
      id: "scroll-compact",
      label: 'onScroll: "compact"',
      code: `// onScroll: "compact" — once scrolled past a small threshold the bar densifies
// (smaller height + shadow) without shifting the content below. Scroll the box below.
return div({ class: "flex flex-col gap-3 w-full" }, [
  p({ class: "demo-desc" }, "Scroll inside the dashed box — the bar shrinks once you pass ~16px."),
  div({ style: "height:18rem; overflow:auto; border:1px dashed var(--border); border-radius:var(--radius);" }, [
    NavBar({
      start: span({ class: "font-bold" }, "sigproui"),
      end: Button({ size: "sm" }, "Action"),
      onScroll: "compact",
    }),
    ...Array.from({ length: 30 }, (_, i) => p({ style: "padding:0 1rem;" }, "Filler line " + (i + 1) + " — keep scrolling.")),
  ]),
]);`,
    },
    {
      id: "scroll-line",
      label: 'onScroll: "line"',
      code: `// onScroll: "line" — a thin reading-progress line runs along the bottom edge
// of the bar as you scroll. Scroll the box below.
return div({ class: "flex flex-col gap-3 w-full" }, [
  p({ class: "demo-desc" }, "Scroll inside the dashed box — the line under the bar tracks reading progress."),
  div({ style: "height:18rem; overflow:auto; border:1px dashed var(--border); border-radius:var(--radius);" }, [
    NavBar({
      start: span({ class: "font-bold" }, "sigproui"),
      end: Button({ size: "sm" }, "Action"),
      onScroll: "line",
    }),
    ...Array.from({ length: 30 }, (_, i) => p({ style: "padding:0 1rem;" }, "Filler line " + (i + 1) + " — keep scrolling.")),
  ]),
]);`,
    },
  ],
  props: [
    { name: "start / center / end", type: "Child | Child[]", description: "Content placed on the left, middle and right of the bar." },
    { name: "sticky", type: "boolean", default: "false", description: "Keeps the bar fixed to the top while scrolling." },
    { name: "onScroll", type: '"hide" | "compact" | "line"', description: 'Scroll behavior (implies sticky): "hide" slides the bar away on scroll down and back on scroll up; "compact" densifies the bar once scrolled; "line" shows a reading-progress line along the bottom edge.' },
  ],
};
