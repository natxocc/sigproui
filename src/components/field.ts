import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { uid } from "../primitives/dom.ts";

export type FieldOrientation = "vertical" | "horizontal";

export interface FieldProps {
  /** Label shown above the control (or floating inside it). */
  label?: Child;
  /** Helper text below the control. */
  description?: Child;
  /** Error message below the control; also marks the control invalid. */
  error?: Child;
  required?: boolean;
  /** Floating label inside the control (inputs, textareas, selects…). */
  float?: boolean;
  orientation?: PropValue<FieldOrientation>;
  /** Id for the field control. Generated automatically when omitted. */
  id?: string;
  /** Explicit id to associate the label with an existing control. */
  htmlFor?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface FieldGroupProps {
  /** Responsive column count. */
  columns?: PropValue<1 | 2 | 3>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const FOCUSABLE =
  'input, select, textarea, button, [role="combobox"], [tabindex]:not([tabindex="-1"])';

function collectElements(nodes: Child[], out: Element[]): void {
  for (const node of nodes) {
    if (node == null) continue;
    if (Array.isArray(node)) {
      collectElements(node, out);
      continue;
    }
    if (node instanceof Element) out.push(node);
  }
}

/** Finds the first focusable control, even inside Select/Combobox wrappers. */
function findControl(nodes: Child[]): HTMLElement | null {
  const elements: Element[] = [];
  collectElements(nodes, elements);

  for (const el of elements) {
    if (el instanceof HTMLElement && el.matches(FOCUSABLE)) return el;
    const nested = el.querySelector<HTMLElement>(FOCUSABLE);
    if (nested) return nested;
  }
  return null;
}

/**
 * Field — label + control with optional description, error and floating label.
 *
 *   Field({ label: "Email", description: "We never share it." },
 *     Input({ type: "email" }))
 *
 * Select, Combobox and DatePicker also work: their trigger gets linked to the
 * label automatically.
 */
export function Field(props: FieldProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as FieldProps; }
  const {
    label,
    description,
    error,
    required = false,
    float = false,
    orientation = "vertical",
    id,
    htmlFor,
    class: cls,
    ...rest
  } = props as FieldProps;

  const control = findControl(children);

  let labelFor = htmlFor;
  if (htmlFor) {
    if (control && !control.id) control.id = htmlFor;
  } else if (control) {
    if (id) {
      control.id = id;
      labelFor = id;
    } else {
      if (!control.id) control.id = uid("sp-field");
      labelFor = control.id;
    }
  } else if (id) {
    labelFor = id;
  }

  const descId = description ? uid("sp-field-desc") : undefined;
  const errId = error ? uid("sp-field-error") : undefined;
  const described = [descId, errId].filter(Boolean).join(" ");

  if (control) {
    if (described) {
      const current = control.getAttribute("aria-describedby");
      control.setAttribute(
        "aria-describedby",
        current ? `${current} ${described}` : described,
      );
    }
    if (error) control.setAttribute("aria-invalid", "true");
    if (required) {
      control.setAttribute("aria-required", "true");
      if (
        control instanceof HTMLInputElement ||
        control instanceof HTMLTextAreaElement ||
        control instanceof HTMLSelectElement
      ) {
        control.required = true;
      }
    }
    if (
      float &&
      (control instanceof HTMLInputElement ||
        control instanceof HTMLTextAreaElement)
    ) {
      // The floating label occupies the control's top edge, so the input
      // must not show a placeholder (the label would overlap it).
      control.placeholder = " ";
    }
  }

  const side = (): FieldOrientation =>
    typeof orientation === "function" ? orientation() : orientation;
  const horizontal = (): boolean => side() === "horizontal" && !float;

  const labelNode = label ? (
    h(
      "label",
      {
        class: "sp-label sp-field-label",
        for: labelFor,
      },
      [
        label,
        required
          ? h(
              "span",
              { class: "sp-field-required", "aria-hidden": "true" },
              "*",
            )
          : null,
      ],
    )
  ) : null;

  const controlNode = h("div", { class: "sp-field-control" }, children);

  const descriptionNode = description
    ? h("p", { class: "sp-field-description", id: descId }, description)
    : null;
  const errorNode = error
    ? h(
        "p",
        { class: "sp-field-error", id: errId, role: "alert" },
        error,
      )
    : null;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        cn(
          "sp-field",
          horizontal() && "sp-field--horizontal",
          float && "sp-field--float",
          !!error && "sp-field--invalid",
        ),
        cls,
      ),
      "data-invalid": error ? "true" : undefined,
    },
    float
      ? [
          h("div", { class: "sp-field-control" }, [
            children,
            labelNode,
          ]),
          descriptionNode,
          errorNode,
        ]
      : [
          labelNode,
          controlNode,
          descriptionNode,
          errorNode,
        ],
  );
}

/** FieldGroup — stacks fields and optionally lays them out in columns. */
export function FieldGroup(props: FieldGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as FieldGroupProps; }
  const { columns, class: cls, ...rest } = props as FieldGroupProps;
  const cols = (): string | undefined => {
    const value = typeof columns === "function" ? columns() : columns;
    return value ? String(value) : undefined;
  };

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-field-group", cls),
      "data-columns": cols,
    },
    children,
  );
}

/** FieldSet — semantic fieldset for grouping related fields. */
export function FieldSet(props: FieldGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as FieldGroupProps; }
  const { class: cls, ...rest } = props as FieldGroupProps;
  return h(
    "fieldset",
    { ...rest, class: mergeClass("sp-field-set", cls) },
    children,
  );
}

/** FieldLegend — legend for a FieldSet. */
export function FieldLegend(props: { variant?: "legend" | "label"; class?: PropValue<string>; [key: string]: unknown } | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as { variant?: "legend" | "label"; class?: PropValue<string>; [key: string]: unknown }; }
  const { variant = "legend", class: cls, ...rest } = props as { variant?: "legend" | "label"; class?: PropValue<string>; [key: string]: unknown };
  return h(
    "legend",
    {
      ...rest,
      class: mergeClass(
        cn("sp-field-legend", variant === "label" && "sp-field-legend--label"),
        cls,
      ),
    },
    children,
  );
}
