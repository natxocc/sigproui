import { h } from "@natxocc/sigpro";
import {
  code,
  div,
  h2,
  h3,
  h4,
  header,
  p,
  pre,
  section,
  table,
  tbody,
  td,
  th,
  thead,
  tr,
} from "./dom.ts";
import { Playground } from "./live-playground.ts";
import type { PlaygroundExample } from "./live-playground.ts";

/** One documented prop. */
export interface ComponentProp {
  name: string;
  type: string;
  default?: string;
  description: string;
  /** Nested fields of this prop — e.g. the shape of each `items` entry.
   * Rendered indented under the master row (master/slave table). */
  of?: ComponentProp[];
}

/** One documented component event/callback. */
export interface ComponentEvent {
  name: string;
  type: string;
  description: string;
}

/** Content slot documentation: what goes inside the component. */
export interface ComponentContent {
  /** Accepted content types, passed positionally after the props object. */
  type: string;
  /** What the content renders and where it appears. */
  description: string;
}

/** Everything a component page file exports. */
export interface ComponentPage {
  id: string;
  title: string;
  /** Marks the component as new since the last release — shows a "New" badge in the sidebar. */
  isNew?: boolean;
  /** Marks the component as modified since the last release — shows a "Mod" badge in the sidebar. */
  isModified?: boolean;
  description: string;
  /** Editable demos rendered in the Playground dropdown. */
  demos?: PlaygroundExample[];
  content?: ComponentContent;
  /** Usage signature shown in the Content section. Defaults to `<title>({ PROPS, EVENTS }, CONTENT)` for component pages. */
  usage?: string;
  props?: ComponentProp[];
  events?: ComponentEvent[];
}

/** One prop row. Slave rows (nested under a master like `items`) are indented
 * with a faint ↳ connector, so the table reads as master → fields. */
const propRow = (prop: ComponentProp, depth: number): Element =>
  tr(
    depth > 0 ? { style: `--slave-depth:${depth}` } : {},
    [
      td({ class: depth > 0 ? "options-slave" : undefined }, depth > 0 ? code(`↳ ${prop.name}`) : code(prop.name)),
      td({ class: "options-type" }, prop.type),
      td({ class: "options-default" }, prop.default ?? "—"),
      td(prop.description),
    ],
  );

const propsTable = (props: ComponentProp[]): Element =>
  table({ class: "options-table" }, [
    thead([
      tr([
        th("Prop"),
        th("Type"),
        th("Default"),
        th("Description"),
      ]),
    ]),
    tbody({}, props.flatMap((prop) => [propRow(prop, 0), ...(prop.of ? propRowsOf(prop.of, 1) : [])])),
  ]);

const propRowsOf = (props: ComponentProp[], depth: number): Element[] =>
  props.flatMap((prop) => [propRow(prop, depth), ...(prop.of ? propRowsOf(prop.of, depth + 1) : [])]);

const eventsTable = (events: ComponentEvent[]): Element =>
  table({ class: "options-table" }, [
    thead([
      tr([
        th("Event"),
        th("Type"),
        th("Description"),
      ]),
    ]),
    tbody(
      {},
      events.map((event) =>
        tr([
          td(code(event.name)),
          td({ class: "options-type" }, event.type),
          td(event.description),
        ]),
      ),
    ),
  ]);

const contentTable = (content: ComponentContent): Element =>
  table({ class: "options-table" }, [
    thead([
      tr([
        th("Type"),
        th("Description"),
      ]),
    ]),
    tbody([
      tr([
        td({ class: "options-type" }, content.type),
        td(content.description),
      ]),
    ]),
  ]);

const optionsSection = (
  props: ComponentProp[],
  events: ComponentEvent[],
  content: ComponentContent | undefined,
  usage: string | undefined,
): Element =>
  div({ class: "demo-options" }, [
    h3({ class: "demo-options-title" }, "Options"),
    usage ? pre({ class: "demo-usage" }, code(usage)) : null,
    div({ class: "demo-options-section" }, [
      h4({ class: "demo-options-subtitle" }, "Props"),
      props.length > 0
        ? propsTable(props)
        : p({ class: "demo-options-empty" }, "No props."),
    ]),
    content
      ? div({ class: "demo-options-section" }, [
          h4({ class: "demo-options-subtitle" }, "Content"),
          contentTable(content),
        ])
      : null,
    div({ class: "demo-options-section" }, [
      h4({ class: "demo-options-subtitle" }, "Events"),
      events.length > 0
        ? eventsTable(events)
        : p(
            { class: "demo-options-empty" },
            "No component events; native DOM handlers pass through via ...rest.",
          ),
    ]),
  ]);

/** Renders a component page: header, editable demos and options. */
export function renderComponentPage(doc: ComponentPage, isComponent = false): Element {
  const props = doc.props ?? [];
  const events = doc.events ?? [];
  const usage =
    doc.usage ??
    (isComponent
      ? `${doc.title}({ PROPS, EVENTS }${doc.content ? ", CONTENT" : ""})`
      : undefined);
  return section({ id: doc.id, class: "demo" }, [
    header({ class: "demo-head" }, [
      h2(doc.title),
      p({ class: "demo-desc" }, doc.description),
    ]),
    doc.demos ? Playground({ examples: doc.demos }) : null,
    optionsSection(props, events, doc.content, usage),
  ]);
}
