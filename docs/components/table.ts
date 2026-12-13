import { Badge, Table } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const people = [
  { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
  { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
  { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
];

const columns = [
  { key: "name", header: "Nombre" },
  { key: "email", header: "Email" },
  { key: "role", header: "Rol" },
  {
    key: "active",
    header: "Estado",
    cell: (row: Record<string, unknown>) =>
      Badge(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Activo" : "Inactivo",
      ),
  },
];

export const tablePage: ComponentPage = {
  id: "table",
  title: "Table",
  description: "Tabla data-driven con columnas tipadas y celdas personalizadas.",
  examples: [
    {
      title: "Con celdas personalizadas",
      code: `Table({
  columns: [
    { key: "name", header: "Nombre" },
    { key: "email", header: "Email" },
    { key: "role", header: "Rol" },
    {
      key: "active",
      header: "Estado",
      cell: (row) => Badge(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Activo" : "Inactivo",
      ),
    },
  ],
  rows: people,
})`,
      element: Table({ columns, rows: people }),
    },
    {
      title: "Vacía",
      code: `Table({
  columns: [{ key: "name", header: "Nombre" }],
  rows: [],
  empty: "No hay resultados.",
})`,
      element: Table({
        columns: [{ key: "name", header: "Nombre" }],
        rows: [],
        empty: "No hay resultados.",
      }),
    },
  ],
  options: [
    {
      name: "columns",
      type: "TableColumn<Row>[]",
      description: "Clave, cabecera, alineación y celda personalizada.",
    },
    {
      name: "rows",
      type: "Row[]",
      description: "Datos de cada fila.",
    },
    {
      name: "caption",
      type: "Child",
      description: "Título accesible de la tabla.",
    },
    {
      name: "empty",
      type: "Child",
      description: "Contenido cuando no hay filas.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
