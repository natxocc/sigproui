import { signal } from "sigpro";
import { Button, NavBar } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const page = signal("inicio");

const items = [
  {
    label: "Inicio",
    active: () => page() === "inicio",
    onClick: () => page("inicio"),
  },
  {
    label: "Componentes",
    active: () => page() === "componentes",
    onClick: () => page("componentes"),
  },
  {
    label: "Documentación",
    active: () => page() === "documentacion",
    onClick: () => page("documentacion"),
  },
  {
    label: "Precios",
    active: () => page() === "precios",
    onClick: () => page("precios"),
  },
];

export const navbarPage: ComponentPage = {
  id: "navbar",
  title: "NavBar",
  description:
    "Barra superior con marca, enlaces y acciones. En móvil los enlaces se colapsan en un menú desplegable.",
  examples: [
    {
      title: "Navegación reactiva",
      code: `const page = signal("inicio");

NavBar({
  brand: "sigproui",
  items: [
    { label: "Inicio", active: () => page() === "inicio",
      onClick: () => page("inicio") },
    { label: "Componentes", active: () => page() === "componentes",
      onClick: () => page("componentes") },
  ],
  actions: [
    Button({ variant: "ghost", size: "sm" }, "Entrar"),
    Button({ size: "sm" }, "Empezar"),
  ],
})`,
      element: [
        NavBar({
          brand: "sigproui",
          items,
          actions: [
            Button({ variant: "ghost", size: "sm" }, "Entrar"),
            Button({ size: "sm" }, "Empezar"),
          ],
        }),
        p({ class: "demo-state" }, () => `page = ${page()}`),
      ],
    },
  ],
  options: [
    {
      name: "brand",
      type: "Child",
      description: "Marca o logo a la izquierda.",
    },
    {
      name: "items",
      type: "NavBarItem[]",
      description: "Enlaces con label, active reactivo y onClick.",
    },
    {
      name: "actions",
      type: "Child | Child[]",
      description: "Acciones a la derecha (botones, avatar…).",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
