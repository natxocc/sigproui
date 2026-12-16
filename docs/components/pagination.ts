import { signal } from "sigpro";
import { Pagination } from "../../src/index.ts";
import type { PaginationProps, PaginationSize } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const page = signal(3);
const pageSm = signal(3);
const pageLg = signal(3);

const paginationProps = (v: Record<string, string>): PaginationProps =>
  ({
    page,
    pageCount: 12,
    siblings: Number(v.siblings),
    ...(v.size ? { size: v.size as PaginationSize } : {}),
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
      {
        id: "size",
        label: "Size",
        values: [
          { value: "", label: "standard" },
          { value: "sm" },
          { value: "lg" },
        ],
        default: "",
        hint: "Control height and typography.",
      },
    ],
    render: (v) => Pagination(paginationProps(v)),
    code: (v) =>
      `Pagination(${propsCode({ ...paginationProps(v), page: "page", onPageChange: "(p) => page(p)" })})`,
  },
  examples: [
    {
      title: "Sizes",
      code: `Pagination({ page, pageCount: 12, size: "sm", onPageChange: (p) => page(p) })
Pagination({ page, pageCount: 12, onPageChange: (p) => page(p) })
Pagination({ page, pageCount: 12, size: "lg", onPageChange: (p) => page(p) })`,
      element: div({ class: "flex flex-col gap-3 items-center" }, [
        Pagination({
          page: pageSm,
          pageCount: 12,
          size: "sm",
          onPageChange: (p: number) => pageSm(p),
        }),
        Pagination({ page, pageCount: 12, onPageChange: (p: number) => page(p) }),
        Pagination({
          page: pageLg,
          pageCount: 12,
          size: "lg",
          onPageChange: (p: number) => pageLg(p),
        }),
      ]),
    },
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
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      description: "Height and typography of the controls. Omit for the standard size.",
    },
  ],
};
