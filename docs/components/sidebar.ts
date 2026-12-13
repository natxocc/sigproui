import { h } from "sigpro";
import { Button, Sidebar } from "../../src/index.ts";
import { p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { label: "Inicio", icon: "🏠", active: true },
  { label: "Proyectos", icon: "📁" },
  { label: "Equipo", icon: "👥" },
  { label: "Ajustes", icon: "⚙️" },
];

export const sidebarPage: ComponentPage = {
  id: "sidebar",
  title: "Sidebar",
  description: "Layout con barra lateral colapsable y contenido principal.",
  examples: [
    {
      title: "Navegación lateral",
      code: `Sidebar({
  header: "Acme",
  items: [
    { label: "Inicio", icon: "🏠", active: true },
    { label: "Proyectos", icon: "📁" },
    { label: "Equipo", icon: "👥" },
    { label: "Ajustes", icon: "⚙️" },
  ],
  footer: Button({ variant: "ghost", size: "sm" }, "Cerrar sesión"),
  children: p("Contenido principal…"),
})`,
      element: Sidebar({
        header: "Acme",
        items,
        footer: Button({ variant: "ghost", size: "sm" }, "Cerrar sesión"),
        children: [
          h("h3", { style: "margin:0 0 .5rem" }, "Contenido principal"),
          p(
            { style: "margin:0;color:var(--muted-foreground)" },
            "Colapsa la barra con ☰; los labels se ocultan y queda solo el icono.",
          ),
        ],
      }),
    },
  ],
  options: [
    {
      name: "header",
      type: "Child",
      description: "Marca o título superior.",
    },
    {
      name: "items",
      type: "SidebarItem[]",
      description: "Enlaces con label, icono y active reactivo.",
    },
    {
      name: "footer",
      type: "Child | Child[]",
      description: "Acciones al pie de la barra.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Contenido principal.",
    },
  ],
};
