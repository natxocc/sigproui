import { NavigationMenu, toast } from "../../src/index.ts";
import type { NavigationItem } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const items: NavigationItem[] = [
  { label: "Inicio", href: "#", active: true },
  { label: "Documentación", href: "#command" },
  {
    label: "Productos",
    items: [
      { label: "Componentes", onSelect: () => toast("Componentes") },
      { label: "Plantillas", onSelect: () => toast("Plantillas") },
      "-",
      { label: "Precios", onSelect: () => toast("Precios") },
    ],
  },
  { label: "Blog", href: "#toast" },
];

export const navigationMenuPage: ComponentPage = {
  id: "navigation-menu",
  title: "NavigationMenu",
  description: "Navegación horizontal con enlaces y submenús.",
  examples: [
    {
      title: "Con submenú",
      code: `NavigationMenu({
  items: [
    { label: "Inicio", href: "#", active: true },
    { label: "Documentación", href: "#command" },
    { label: "Productos", items: [
      { label: "Componentes", onSelect: open },
      { label: "Plantillas", onSelect: open },
    ]},
  ],
})`,
      element: NavigationMenu({ items }),
    },
  ],
  options: [
    {
      name: "items",
      type: "NavigationItem[]",
      description:
        'Enlaces (href, active) o menús desplegables (items) con "-" como separador.',
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
