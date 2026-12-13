import { Breadcrumb } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { label: "Inicio", href: "#" },
  { label: "Componentes", href: "#" },
  { label: "Breadcrumb" },
];

export const breadcrumbPage: ComponentPage = {
  id: "breadcrumb",
  title: "Breadcrumb",
  description: "Ruta de navegación jerárquica.",
  examples: [
    {
      title: "Ruta con enlaces",
      code: `Breadcrumb({
  items: [
    { label: "Inicio", href: "/" },
    { label: "Componentes", href: "/componentes" },
    { label: "Breadcrumb" },
  ],
})`,
      element: Breadcrumb({ items }),
    },
    {
      title: "Separador personalizado",
      code: `Breadcrumb({ items, separator: "›" })`,
      element: Breadcrumb({ items, separator: "›" }),
    },
  ],
  options: [
    {
      name: "items",
      type: "BreadcrumbItem[]",
      description: "Etiqueta y href (el último se marca como página actual).",
    },
    {
      name: "separator",
      type: "Child",
      default: "chevron",
      description: "Separador entre elementos.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
