import { Tabs } from "../../src/index.ts";
import type { TabsProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "cuenta", label: "Cuenta", content: p("Gestiona tu nombre, email y preferencias.") },
  { value: "password", label: "Contraseña", content: p("Cambia tu contraseña y revisa sesiones.") },
  { value: "facturas", label: "Facturas", content: p("Historial de pagos y descargas.") },
];

const tabsProps = (v: Record<string, string>): TabsProps =>
  ({
    variant: v.variant,
    items,
  }) as TabsProps;

export const tabsPage: ComponentPage = {
  id: "tabs",
  title: "Tabs",
  description:
    "Pestañas con teclado (flechas, Home/End) y panel ARIA, en variante default o line.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: [{ value: "default" }, { value: "line" }],
        hint: "line quita el fondo y subraya la pestaña activa.",
      },
    ],
    render: (v) => Tabs(tabsProps(v)),
    code: (v) => `Tabs(${propsCode({ variant: v.variant, items: "[…]" })})`,
  },
  options: [
    {
      name: "items",
      type: "TabItem[]",
      description: "Valor, etiqueta, contenido y estado deshabilitado.",
    },
    {
      name: "variant",
      type: '"default" | "line"',
      default: '"default"',
      description: "Estilo de la lista de pestañas.",
    },
    {
      name: "value",
      type: "string | (() => string)",
      description: "Pestaña activa controlada o inicial.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "Se llama al cambiar de pestaña.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
