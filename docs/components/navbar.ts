import { signal } from "sigpro";
import { Avatar, Button, NavBar, NavBarActions, NavBarBrand, NavBarLink, NavBarMenu } from "../../src/index.ts";
import { p, span } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const page = signal("home");

export const navbarPage: ComponentPage = {
  id: "navbar",
  title: "NavBar",
  description:
    "Flexible top bar wrapper. Compose it with NavBarBrand, NavBarMenu, NavBarActions, NavBarLink or any other component (NavigationMenu, Button, Avatar, …).",
  examples: [
    {
      title: "Composable navigation",
      code: `const page = signal("home");

NavBar({},
  NavBarBrand({ href: "#" }, "sigproui"),
  NavBarMenu({},
    NavBarLink({ href: "#", active: () => page() === "home",
      onclick: () => page("home") }, "Home"),
    NavBarLink({ href: "#", active: () => page() === "components",
      onclick: () => page("components") }, "Components"),
    NavBarLink({ href: "#", active: () => page() === "docs",
      onclick: () => page("docs") }, "Docs"),
  ),
  NavBarActions({},
    Button({ variant: "ghost", size: "sm" }, "Sign in"),
    Button({ size: "sm" }, "Get started"),
  ),
)`,
      element: [
        NavBar(
          {},
          NavBarBrand({ href: "#" }, "sigproui"),
          NavBarMenu(
            {},
            NavBarLink(
              {
                active: () => page() === "home",
                onclick: () => page("home"),
              },
              "Home",
            ),
            NavBarLink(
              {
                active: () => page() === "components",
                onclick: () => page("components"),
              },
              "Components",
            ),
            NavBarLink(
              {
                active: () => page() === "docs",
                onclick: () => page("docs"),
              },
              "Docs",
            ),
          ),
          NavBarActions(
            {},
            Button({ variant: "ghost", size: "sm" }, "Sign in"),
            Button({ size: "sm" }, "Get started"),
          ),
        ),
        p({ class: "demo-state" }, () => `page = ${page()}`),
      ],
    },
    {
      title: "With custom content",
      description:
        "The bar is just a wrapper: you can mix any components inside it.",
      code: `NavBar({ sticky: false },
  NavBarBrand({}, [span({ class: "font-bold" }, "Acme"), " · docs"]),
  NavBarActions({}, Avatar({ src: "/avatar.png", fallback: "NC", size: "sm" })),
)`,
      element: NavBar(
        {},
        NavBarBrand({}, [span({ class: "font-bold" }, "Acme"), " · docs"]),
        NavBarActions(
          {},
          Avatar({ fallback: "NC", size: "sm" }),
        ),
      ),
    },
  ],
  options: [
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
    {
      name: "NavBarBrand / NavBarMenu / NavBarActions / NavBarLink",
      type: "components",
      description:
        "Composable building blocks. NavBarLink accepts `active` and `href`; NavBarBrand accepts `href`.",
    },
  ],
};
