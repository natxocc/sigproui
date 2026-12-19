import { h } from "sigpro";
import {
  code,
  div,
  h2,
  h3,
  h4,
  header,
  p,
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
}

/** One documented component event/callback. */
export interface ComponentEvent {
  name: string;
  type: string;
  description: string;
}

/** Everything a component page file exports. */
export interface ComponentPage {
  id: string;
  title: string;
  /** Marks the component as new since the last release — shows a "New" badge in the sidebar. */
  isNew?: boolean;
  description: string;
  /** Editable demos rendered in the Playground dropdown. */
  demos?: PlaygroundExample[];
  props?: ComponentProp[];
  events?: ComponentEvent[];
}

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
    tbody(
      {},
      props.map((prop) =>
        tr([
          td(code(prop.name)),
          td({ class: "options-type" }, prop.type),
          td({ class: "options-default" }, prop.default ?? "—"),
          td(prop.description),
        ]),
      ),
    ),
  ]);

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

const optionsSection = (props: ComponentProp[], events: ComponentEvent[]): Element =>
  div({ class: "demo-options" }, [
    h3({ class: "demo-options-title" }, "Options"),
    div({ class: "demo-options-section" }, [
      h4({ class: "demo-options-subtitle" }, "Props"),
      props.length > 0
        ? propsTable(props)
        : p({ class: "demo-options-empty" }, "No props."),
    ]),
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
export function renderComponentPage(doc: ComponentPage): Element {
  const props = doc.props ?? [];
  const events = doc.events ?? [];
  return section({ id: doc.id, class: "demo" }, [
    header({ class: "demo-head" }, [
      h2(doc.title),
      p({ class: "demo-desc" }, doc.description),
    ]),
    doc.demos ? Playground({ examples: doc.demos }) : null,
    optionsSection(props, events),
  ]);
}
