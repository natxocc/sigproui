import { h } from "sigpro";
import type { Child } from "sigpro";
import {
  code,
  div,
  h2,
  h3,
  header,
  p,
  pre,
  section,
  span,
  table,
  tbody,
  td,
  th,
  thead,
  tr,
} from "./dom.ts";
import { Playground } from "./playground.ts";
import type { PlaygroundSpec } from "./playground.ts";

/** A static example: live preview plus its source. */
export interface ComponentExample {
  title?: string;
  description?: string;
  code: string;
  element: Child | Child[];
}

/** One documented prop/option. */
export interface ComponentOption {
  name: string;
  type: string;
  default?: string;
  description: string;
}

/** Everything a component page file exports. */
export interface ComponentPage {
  id: string;
  title: string;
  description: string;
  playground?: PlaygroundSpec;
  examples?: ComponentExample[];
  options?: ComponentOption[];
}

const codeBlock = (src: string): Element =>
  pre({ class: "demo-code" }, code({}, src.trim()));

const exampleBlock = (example: ComponentExample): Element =>
  div({ class: "demo-example" }, [
    example.title
      ? h3({ class: "demo-example-title" }, example.title)
      : null,
    example.description
      ? p({ class: "demo-example-desc" }, example.description)
      : null,
    div({ class: "demo-preview sp-flex sp-flex-col sp-gap-4 sp-p-6" }, example.element),
    codeBlock(example.code),
  ]);

const optionsTable = (options: ComponentOption[]): Element =>
  div({ class: "demo-options" }, [
    h3({ class: "demo-options-title" }, "Opciones"),
    table({ class: "options-table" }, [
      thead({}, [
        tr({}, [
          th({}, "Prop"),
          th({}, "Tipo"),
          th({}, "Default"),
          th({}, "Descripción"),
        ]),
      ]),
      tbody(
        {},
        options.map((option) =>
          tr({}, [
            td({}, code({}, option.name)),
            td({ class: "options-type" }, option.type),
            td({ class: "options-default" }, option.default ?? "—"),
            td({}, option.description),
          ]),
        ),
      ),
    ]),
  ]);

/** Renders a component page: header, playground, examples and options. */
export function renderComponentPage(doc: ComponentPage): Element {
  return section({ id: doc.id, class: "demo" }, [
    header({ class: "demo-head" }, [
      h2({}, doc.title),
      p({ class: "demo-desc" }, doc.description),
    ]),
    doc.playground ? Playground(doc.playground) : null,
    ...(doc.examples ?? []).map(exampleBlock),
    doc.options && doc.options.length > 0 ? optionsTable(doc.options) : null,
  ]);
}

/** Small label used by playground/example previews. */
export const previewLabel = (text: string): Element =>
  span({ class: "demo-label" }, text);
