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
  description: "Pagination with a window of pages.",
  playground: {
    options: [
      {
        id: "siblings",
        label: "Sibling pages",
        values: [{ value: "0" }, { value: "1" }, { value: "2" }],
        hint: "How many numbers to show around the active page.",
      },
    ],
    render: (v) => Pagination(paginationProps(v)),
    code: (v) =>
      `Pagination(${propsCode({ ...paginationProps(v), page: "page", onPageChange: "(p) => page(p)" })})`,
  },
  examples: [
    {
      title: "Reactive page",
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
      description: "Current page (reactive getter or value).",
    },
    {
      name: "pageCount",
      type: "number",
      description: "Total number of pages (>= 1).",
    },
    {
      name: "onPageChange",
      type: "(page: number) => void",
      description: "Called when navigating.",
    },
    {
      name: "siblings",
      type: "number",
      default: "1",
      description: "Numbers visible next to the active page.",
    },
  ],
};
