import { effect, h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { isChildArg } from "../core/args.ts";
import { uid } from "../primitives/dom.ts";

export type TraceStatus = "running" | "error" | "pending";

export interface TraceProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface TraceLineProps extends TraceProps {
  /** The state of the work the line reports. */
  status?: PropValue<TraceStatus>;
}

const statusOf = (
  status: PropValue<TraceStatus> | undefined,
): (() => string | undefined) => () => {
  if (status === undefined) return undefined;
  return typeof status === "function" ? status() : status;
};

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

/**
 * Trace — list of step rows. Use it for reasoning, tool calls, sources and
 * plans; each row shares the same shape (icon, title, description, status).
 */
export function Trace(props: TraceProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceProps; }
  const { class: cls, ...rest } = props as TraceProps;
  return h("div", { ...rest, class: mergeClass("sp-trace", cls) }, children);
}

/** TraceLine — one row: an icon and a title, plus optional description. */
export function TraceLine(props: TraceLineProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceLineProps; }
  const { status, class: cls, ...rest } = props as TraceLineProps;
  return h(
    "span",
    {
      ...rest,
      class: mergeClass("sp-trace-line", cls),
      "data-status": statusOf(status),
    },
    children,
  );
}

/** TraceIcon — decorative icon slot, hidden from assistive tech. */
export function TraceIcon(props: TraceProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceProps; }
  const { class: cls, ...rest } = props as TraceProps;
  return h(
    "span",
    { ...rest, class: mergeClass("sp-trace-icon", cls), "aria-hidden": "true" },
    children,
  );
}

/** TraceTitle — one sentence on one line, truncated when it overflows. */
export function TraceTitle(props: TraceProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceProps; }
  const { class: cls, ...rest } = props as TraceProps;
  return h(
    "span",
    { ...rest, class: mergeClass("sp-trace-title", cls) },
    children,
  );
}

/** TraceDescription — secondary text after the title (counts, durations...). */
export function TraceDescription(props: TraceProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceProps; }
  const { class: cls, ...rest } = props as TraceProps;
  return h(
    "span",
    { ...rest, class: mergeClass("sp-trace-description", cls) },
    children,
  );
}

export interface TraceCollapsibleProps {
  open?: PropValue<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  class?: PropValue<string>;
  children?: Child | Child[];
  [key: string]: unknown;
}

/**
 * TraceCollapsible — a row that expands. Wire its state to the
 * TraceCollapsibleTrigger and TraceCollapsibleContent passed as children.
 */
export function TraceCollapsible(props: TraceCollapsibleProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceCollapsibleProps; }
  const {
    open,
    defaultOpen = false,
    onOpenChange,
    class: cls,
    children: propChildren,
    ...rest
  } = props as TraceCollapsibleProps;
  const state = useStateValue<boolean>(open, defaultOpen, onOpenChange);
  const base = uid("sp-trace");
  const kids = children.length > 0 ? children : (propChildren ?? null);

  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-trace-collapsible", cls),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    kids,
  ) as HTMLElement;

  const trigger = root.querySelector<HTMLButtonElement>(
    ".sp-trace-collapsible-trigger",
  );
  if (trigger) {
    trigger.id = `${base}-trigger`;
    trigger.type = "button";
    trigger.setAttribute("aria-controls", `${base}-content`);
    trigger.addEventListener("click", () => state.write(!state.read()));
    effect(() => {
      const openNow = state.read();
      trigger.setAttribute("aria-expanded", openNow ? "true" : "false");
      trigger.setAttribute("data-state", openNow ? "open" : "closed");
    });
  }

  const content = root.querySelector<HTMLElement>(
    ".sp-trace-collapsible-content",
  );
  if (content) {
    content.id = `${base}-content`;
    content.setAttribute("role", "region");
    content.setAttribute("aria-labelledby", `${base}-trigger`);
    effect(() => {
      const openNow = state.read();
      content.setAttribute("data-state", openNow ? "open" : "closed");
      if (openNow) content.removeAttribute("inert");
      else content.setAttribute("inert", "");
    });
  }

  return root;
}

export interface TraceCollapsibleTriggerProps extends TraceProps {}

/** TraceCollapsibleTrigger — button that toggles the row; adds a chevron. */
export function TraceCollapsibleTrigger(props: TraceCollapsibleTriggerProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceCollapsibleTriggerProps; }
  const { class: cls, ...rest } = props as TraceCollapsibleTriggerProps;
  return h(
    "button",
    {
      ...rest,
      type: "button",
      class: mergeClass("sp-trace-collapsible-trigger", cls),
    },
    [children, CHEVRON()],
  );
}

export interface TraceCollapsibleContentProps extends TraceProps {
  /**
   * Trace keeps the detail mounted for the collapse
   * animation and marks it inert while closed.
   */
  keepMounted?: boolean;
}

/** TraceCollapsibleContent — the detail of a row that expands. */
export function TraceCollapsibleContent(props: TraceCollapsibleContentProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceCollapsibleContentProps; }
  const { class: cls, keepMounted: _keepMounted, ...rest } = props as TraceCollapsibleContentProps;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-trace-collapsible-content", cls) },
    h(
      "div",
      { class: "sp-trace-collapsible-inner" },
      h("div", { class: "sp-trace-collapsible-box" }, children),
    ),
  );
}
