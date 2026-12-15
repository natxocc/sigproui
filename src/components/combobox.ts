import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
import { Command, type CommandItem } from "./command.ts";

export type ComboboxSize = "sm" | "default" | "lg";

export interface ComboboxItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  items: ComboboxItem[];
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
  /** Lets the user add values that are not in `items`. */
  creatable?: boolean;
  /** Called with the new value after the user creates it. */
  onCreate?: (value: string) => void;
  /** Label of the create row. Defaults to `Crear «value»`. */
  createLabel?: (value: string) => string;
  placeholder?: string;
  searchPlaceholder?: string;
  empty?: string;
  size?: PropValue<ComboboxSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const comboboxStyles = cva("sp-combobox-trigger", {
  variants: {
    size: {
      sm: "sp-combobox--sm",
      lg: "sp-combobox--lg",
    },
  },
});

const CHEVRON = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m6 9 6 6 6-6" }),
  );

/** Combobox — searchable Select built on Command. */
export function Combobox(props: ComboboxProps): Element {
  const {
    items,
    value,
    onValueChange,
    creatable = false,
    onCreate,
    createLabel,
    placeholder = "Seleccionar…",
    searchPlaceholder = "Buscar…",
    empty = "Sin resultados.",
    size,
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<string | null>(
    value,
    null,
    onValueChange ? (v) => v != null && onValueChange(v) : undefined,
  );
  const open = signal(false);
  const guard = createDismissGuard();

  const selectItem = (v: string): void => {
    state.write(v);
    open(false);
  };

  // Mutable copy: created values are appended so they stay selectable while
  // the panel (built once) is reused across openings.
  const commandItems: CommandItem[] = items.map((item) => ({
    value: item.value,
    label: item.label,
    disabled: item.disabled,
    onSelect: selectItem,
  }));

  const createItem = (raw: string): void => {
    const value = raw.trim();
    if (!value) return;

    const existing = commandItems.find(
      (item) =>
        item.value.toLowerCase() === value.toLowerCase() ||
        item.label.toLowerCase() === value.toLowerCase(),
    );
    if (existing) {
      selectItem(existing.value);
      return;
    }

    commandItems.push({ value, label: value, onSelect: selectItem });
    selectItem(value);
    onCreate?.(value);
  };

  const label = (): string => {
    const current = state.read();
    if (current == null) return placeholder;
    return commandItems.find((i) => i.value === current)?.label ?? current;
  };

  const trigger = h(
    "button",
    {
      type: "button",
      ...rest,
      class: mergeClass(comboboxStyles({ size }), cls),
      role: "combobox",
      "aria-haspopup": "listbox",
      "aria-expanded": () => (open() ? "true" : "false"),
      onclick: () => {
        if (guard.recent()) return;
        open(!open());
      },
      onkeydown: (e: KeyboardEvent) => {
        if ((e.key === "ArrowDown" || e.key === "Enter") && !open()) {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            open(true);
          }
        }
      },
    },
    [
      h("span", {
        class: () => (state.read() == null ? "sp-combobox-placeholder" : "sp-combobox-value"),
      }, label),
      CHEVRON(),
    ],
  ) as HTMLButtonElement;

  const panel = h(
    "div",
    { class: "sp-combobox-panel" },
    Command({
      items: commandItems,
      placeholder: searchPlaceholder,
      empty,
      onCreate: creatable ? createItem : undefined,
      createLabel,
    }),
  ) as HTMLElement;

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    onOutside: () => {
      guard.mark();
      open(false);
    },
    content: panel,
    anchor: trigger,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    matchWidth: true,
    focusOnOpen: true,
    guard,
  });

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(disposeFloating);
  return root;
}
