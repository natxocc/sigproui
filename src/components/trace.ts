import { effect, h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { isChildArg } from "../core/args.ts";
import { uid } from "../primitives/dom.ts";

export type TraceStatus = "running" | "error" | "pending";

export interface TraceItem {
  icon?: Child;
  title: Child;
  description?: Child;
  status?: PropValue<TraceStatus>;
}

export interface TraceProps {
  /** Rows rendered by the trace list. */
  items?: TraceItem[];
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface TraceLineProps {
  /** The state of the work the line reports. */
  status?: PropValue<TraceStatus>;
  /** Decorative icon shown before the title. */
  icon?: Child;
  /** Primary line text; truncates when it overflows. */
  title?: Child;
  /** Secondary text after the title (counts, durations…). */
  description?: Child;
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface TraceCollapsibleProps {
  open?: PropValue<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  icon?: Child;
  title?: Child;
  description?: Child;
  status?: PropValue<TraceStatus>;
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

const statusOf = (
  status: PropValue<TraceStatus> | undefined,
): (() => string | undefined) => () => {
  if (status === undefined) return undefined;
  return typeof status === "function" ? status() : status;
};

const childList = (
  positional: Child[],
  fromProps: Child | Child[] | undefined,
): Child[] =>
  positional.length > 0
    ? positional
    : Array.isArray(fromProps)
      ? fromProps
      : fromProps == null
        ? []
        : [fromProps];

const CHEVRON = (): Element =>
  h(
    "svg",
    {
      class: "sp-trace-chevron",
      viewBox: "0 0 24 24",
      width: "14",
      height: "14",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m9 18 6-6-6-6" }),
  );

const traceIcon = (icon: Child): Element =>
  h(
    "span",
    { class: "sp-trace-icon", "aria-hidden": "true" },
    icon,
  );

const traceTitle = (content: Child): Element =>
  h("span", { class: "sp-trace-title" }, content);

const traceDescription = (content: Child): Element =>
  h("span", { class: "sp-trace-description" }, content);

/**
 * Trace — list of step rows. Use it for reasoning, tool calls, sources and
 * plans; each row shares the same shape (icon, title, description, status).
 */
export function Trace(props: TraceProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceProps; }
  const { items, children: propChildren, class: cls, ...rest } = props as TraceProps;
  const body = childList(children, propChildren);
  const rows = (items ?? []).map((item) =>
    TraceLine({
      icon: item.icon,
      title: item.title,
      description: item.description,
      status: item.status,
    }),
  );
  return h(
    "div",
    { ...rest, class: mergeClass("sp-trace", cls) },
    [...rows, ...body],
  );
}

/** TraceLine — one row: icon, title, optional description and status. */
export function TraceLine(props: TraceLineProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceLineProps; }
  const {
    status,
    icon,
    title,
    description,
    children: propChildren,
    class: cls,
    ...rest
  } = props as TraceLineProps;
  const body = childList(children, propChildren);
  const titleContent =
    title != null
      ? title
      : body.length === 0
        ? null
        : body.length === 1
          ? body[0]
          : body;

  return h(
    "span",
    {
      ...rest,
      class: mergeClass("sp-trace-line", cls),
      "data-status": statusOf(status),
    },
    [
      icon != null && icon !== false ? traceIcon(icon) : null,
      titleContent != null && titleContent !== false
        ? traceTitle(titleContent)
        : null,
      description != null && description !== false
        ? traceDescription(description)
        : null,
    ],
  );
}

/** TraceCollapsible — a row that expands detail content. */
export function TraceCollapsible(props: TraceCollapsibleProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceCollapsibleProps; }
  const {
    open,
    defaultOpen = false,
    onOpenChange,
    icon,
    title,
    description,
    status,
    children: propChildren,
    class: cls,
    ...rest
  } = props as TraceCollapsibleProps;
  const state = useStateValue<boolean>(open, defaultOpen, onOpenChange);
  const base = uid("sp-trace");
  const detail = childList(children, propChildren);

  const trigger = h(
    "button",
    {
      type: "button",
      class: "sp-trace-collapsible-trigger",
      id: `${base}-trigger`,
      "aria-controls": `${base}-content`,
    },
    [TraceLine({ icon, title, description, status }), CHEVRON()],
  ) as HTMLButtonElement;

  trigger.addEventListener("click", () => state.write(!state.read()));
  effect(() => {
    const openNow = state.read();
    trigger.setAttribute("aria-expanded", openNow ? "true" : "false");
    trigger.setAttribute("data-state", openNow ? "open" : "closed");
  });

  const content = h(
    "div",
    {
      class: "sp-trace-collapsible-content",
      id: `${base}-content`,
      role: "region",
      "aria-labelledby": `${base}-trigger`,
    },
    h(
      "div",
      { class: "sp-trace-collapsible-inner" },
      h("div", { class: "sp-trace-collapsible-box" }, detail),
    ),
  ) as HTMLElement;

  effect(() => {
    const openNow = state.read();
    content.setAttribute("data-state", openNow ? "open" : "closed");
    if (openNow) content.removeAttribute("inert");
    else content.setAttribute("inert", "");
  });

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-trace-collapsible", cls),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    [trigger, content],
  );
}
