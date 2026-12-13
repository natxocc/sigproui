import { signal } from "sigpro";
import { Pagination } from "../../src/index.ts";
import type { PaginationProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const page = signal(3);

const paginationProps = (v: Record<string, string>): PaginationProps =>
  ({
    page,
    pageCount: 12,
    siblings: Number(v.siblings),
    onPageChange: (next: number) => page(next),
  }) as PaginationProps;

export const paginationPage: ComponentPage = {
  id: "pagination",
  title: "Pagination",
  description: "Paginación con ventana de páginas.",
  playground: {
    options: [
      {
        id: "siblings",
        label: "Páginas vecinas",
        values: [{ value: "0" }, { value: "1" }, { value: "2" }],
        hint: "Cuántos números mostrar alrededor de la página activa.",
      },
    ],
    render: (v) => Pagination(paginationProps(v)),
    code: (v) =>
      `Pagination(${propsCode({ ...paginationProps(v), page: "page", onPageChange: "(p) => page(p)" })})`,
  },
  examples: [
    {
      title: "Página reactiva",
      code: `const page = signal(3);

Pagination({ page, pageCount: 12, onPageChange: (p) => page(p) })`,
      element: [
        Pagination({ page, pageCount: 12, onPageChange: (p) => page(p) }),
        p({ class: "demo-state" }, () => `page = ${page()} / 12`),
      ],
    },
  ],
  options: [
    {
      name: "page",
      type: "number | (() => number)",
      description: "Página actual (getter reactivo o valor).",
    },
    {
      name: "pageCount",
      type: "number",
      description: "Total de páginas (>= 1).",
    },
    {
      name: "onPageChange",
      type: "(page: number) => void",
      description: "Se llama al navegar.",
    },
    {
      name: "siblings",
      type: "number",
      default: "1",
      description: "Números visibles junto a la página activa.",
    },
  ],
};
