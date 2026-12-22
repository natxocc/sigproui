import { h, effect } from "sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { uid } from "../primitives/dom.ts";
import { Label } from "./label.ts";

export type FieldOrientation = "vertical" | "horizontal";

export interface FieldProps {
  /** Label shown above the control (or floating inside it). */
  label?: Child;
  /** Helper text below the control. */
  description?: Child;
  /** Error message below the control; also marks the control invalid. Reactive when a getter. */
  error?: Child;
  required?: boolean;
  /** Floating label inside the control (inputs, textareas, selects…). */
  float?: boolean;
  orientation?: PropValue<FieldOrientation>;
  /** Id for the field control. Generated automatically when omitted. */
  id?: string;
  /** Explicit id to associate the label with an existing control. Wins over `id`. */
  htmlFor?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface FieldGroupProps {
  /** Semantic group title. Present → <fieldset><legend>; absent → plain layout div. */
  legend?: Child;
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

/** True when an error value is present (non-empty string, node or array). */
function hasError(error: Child | undefined): boolean {
  if (error == null || error === false) return false;
  if (typeof error === "function") return true; // reactive getter: wired via effect
  if (Array.isArray(error)) return error.length > 0;
  if (typeof error === "string") return error.length > 0;
  return true;
}

/**
 * Field — label + control with optional description, error and floating label.
 *
 *   Field({ label: "Email", description: "We never share it." },
 *     Input({ type: "email" }))
 *
 * Select, Combobox and DatePicker also work: their trigger gets linked to the
 * label automatically.
 *
 * One Field wraps one labelable control; for a named group of controls use
 * FieldGroup({ legend }). `htmlFor` wins over `id` when both are given.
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

  const errorProvided = hasError(error);
  const descId = description ? uid("sp-field-desc") : undefined;
  const errId = errorProvided ? uid("sp-field-error") : undefined;

  // Error presence drives aria-invalid / invalid styling. With a getter it is
  // reactive: an effect keeps the control and the wrapper in sync.
  const errorActive = (): boolean => hasError(readProp(error as PropValue<Child>));
  const invalidGetter = errorProvided
    ? (typeof error === "function" ? errorActive : () => hasError(error))
    : undefined;

  const described = [descId, errId].filter(Boolean).join(" ");

  if (control) {
    control.setAttribute("data-sp-control", "");
    if (described) {
      const current = control.getAttribute("aria-describedby");
      control.setAttribute(
        "aria-describedby",
        current ? `${current} ${described}` : described,
      );
    }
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
    if (float) {
      control.setAttribute("data-float", "");
      if (
        (control instanceof HTMLInputElement ||
          control instanceof HTMLTextAreaElement) &&
        !control.hasAttribute("placeholder")
      ) {
        // No user placeholder: default to a blank one so the floating label
        // takes its place as the resting state (CSS :placeholder-shown).
        control.placeholder = " ";
      } else if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) {
        // User-provided placeholder acts as the resting label; hide the
        // floating label while it is shown so they don't overlap (CSS).
        control.setAttribute("data-user-placeholder", "");
      }
    }
  }

  const side = (): FieldOrientation =>
    readProp(orientation);
  const horizontal = (): boolean => side() === "horizontal" && !float;

  const labelNode = label
    ? Label(
        { class: "sp-field-label", htmlFor: labelFor },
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
    : null;

  const controlNode = h("div", { class: "sp-field-control" }, children);

  const descriptionNode = description
    ? h("p", { class: "sp-field-description", id: descId }, description)
    : null;
  const errorNode = errorProvided
    ? h(
        "p",
        { class: "sp-field-error", id: errId, role: "alert" },
        error as Child,
      )
    : null;

  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass(
        () =>
          cn(
            "sp-field",
            horizontal() && "sp-field--horizontal",
            float && "sp-field--float",
            invalidGetter?.() && "sp-field--invalid",
          ),
        cls,
      ),
      "data-invalid": invalidGetter ? () => (invalidGetter() ? "true" : undefined) : undefined,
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

  // Reactive error: keep aria-invalid on the control in sync when `error`
  // is a getter (signal-driven validation).
  if (control && invalidGetter) {
    effect(() => {
      if (invalidGetter()) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    });
  }

  return root;
}

/** FieldGroup — groups fields: layout columns and, with `legend`, semantic grouping. */
export function FieldGroup(props: FieldGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as FieldGroupProps; }
  const { legend, columns, class: cls, ...rest } = props as FieldGroupProps;
  const cols = (): string | undefined => {
    const value = readProp(columns);
    return value ? String(value) : undefined;
  };

  const classGetter = mergeClass(
    () => cn("sp-field-group", legend != null && "sp-field-group--legend"),
    cls,
  );

  if (legend != null) {
    return h(
      "fieldset",
      {
        ...rest,
        class: classGetter,
        "data-columns": cols,
      },
      [h("legend", { class: "sp-field-group-legend" }, legend), ...children],
    );
  }

  return h(
    "div",
    {
      ...rest,
      class: classGetter,
      "data-columns": cols,
    },
    children,
  );
}