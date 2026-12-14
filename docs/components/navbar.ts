import { signal } from "sigpro";
import { Avatar, Button, NavBar } from "../../src/index.ts";
import { div, span } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const page = signal("home");

export const navbarPage: ComponentPage = {
  id: "navbar",
  title: "NavBar",
  description:
    "Flexible top bar wrapper. Put whatever components you want in start, center and end.",
  examples: [
    {
      title: "Basic layout",
      code: `const page = signal("home");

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
})`,
      element: [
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
        div({ class: "demo-state" }, () => `page = ${page()}`),
      ],
    },
    {
      title: "Custom content",
      description: "Each slot accepts any components.",
      code: `NavBar({
  start: [span({ class: "font-bold" }, "Acme"), " · docs"],
  end: Avatar({ fallback: "NC", size: "sm" }),
})`,
      element: NavBar({
        start: [span({ class: "font-bold" }, "Acme"), " · docs"],
        end: Avatar({ fallback: "NC", size: "sm" }),
      }),
    },
  ],
  options: [
    {
      name: "start / center / end",
      type: "Child | Child[]",
      description: "Content placed on the left, middle and right of the bar.",
    },
    {
      name: "sticky",
      type: "boolean",
      default: "false",
      description: "Keeps the bar fixed to the top while scrolling.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
