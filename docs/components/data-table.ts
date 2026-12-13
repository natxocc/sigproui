import { Badge, DataTable } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const team = [
  { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
  { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
  { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
  { name: "Linus Torvalds", email: "linus@kernel.org", role: "Editor", active: true },
  { name: "Margaret Hamilton", email: "margaret@apollo.nasa", role: "Admin", active: true },
  { name: "Barbara Liskov", email: "barbara@mit.edu", role: "Viewer", active: false },
];

export const dataTablePage: ComponentPage = {
  id: "data-table",
  title: "DataTable",
  description: "Tabla con filtro, ordenación por columna y paginación.",
  examples: [
    {
      title: "Equipo",
      code: `DataTable({
  columns: [
    { key: "name", header: "Nombre", sortable: true },
    { key: "email", header: "Email", sortable: true },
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
  rows: team,
  filterKey: "name",
  pageSize: 4,
})`,
      element: DataTable({
        columns: [
          { key: "name", header: "Nombre", sortable: true },
          { key: "email", header: "Email", sortable: true },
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
        ],
        rows: team,
        filterKey: "name",
        pageSize: 4,
      }),
    },
  ],
  options: [
    {
      name: "columns",
      type: "DataTableColumn[]",
      description: "Clave, cabecera, sortable y celda personalizada.",
    },
    {
      name: "rows",
      type: "Row[]",
      description: "Datos de la tabla.",
    },
    {
      name: "filterKey",
      type: "string",
      description: "Columna sobre la que busca el filtro de texto.",
    },
    {
      name: "pageSize",
      type: "number",
      description: "Filas por página.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
