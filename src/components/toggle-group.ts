import { h, signal } from "sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { createSelection } from "./_selection.ts";
import { Toggle } from "./toggle.ts";
import type { ToggleSize, ToggleVariant } from "./toggle.ts";
import { Tooltip } from "./tooltip.ts";

export type ToggleGroupItem = {
  value: string;
  /** Visible content. Defaults to the value. */
  label?: Child;
  disabled?: boolean;
  /** Accessible name for icon-only items. */
  ariaLabel?: PropValue<string>;
  /** Optional tooltip text shown on hover/focus. */
  tooltip?: PropValue<string>;
};

interface ToggleGroupSharedProps {
  items: PropValue<ToggleGroupItem[]>;
  variant?: PropValue<ToggleVariant>;
  size?: PropValue<ToggleSize>;
  disabled?: PropValue<boolean>;
  /** Extra class applied to every toggle button. */
  itemClass?: PropValue<string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface ToggleGroupSingleProps extends ToggleGroupSharedProps {
  multiple?: false;
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
}

export interface ToggleGroupMultipleProps extends ToggleGroupSharedProps {
  multiple: true;
  value?: PropValue<string[] | null>;
  onValueChange?: (value: string[]) => void;
}

export type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;

/**
 * ToggleGroup — joined single/multiple toggle buttons with roving focus.
 *
 *   ToggleGroup({ items: [{ value: "left", label: "Left" }], value: align })
 *   ToggleGroup({ multiple: true, items, value: on })
 */
export function ToggleGroup(props: ToggleGroupProps): Element {
  const {
    items,
    multiple = false,
    value,
    onValueChange,
    variant = "default",
    size,
    disabled,
    itemClass,
    class: cls,
    ...rest
  } = props;
  const { isSelected, toggle } = createSelection({
    value: value as PropValue<string | string[] | null> | undefined,
    multiple,
    onValueChange: onValueChange as ((value: string | string[]) => void) | undefined,
  });
  const focusValue = signal<string | null>(null);

  const getItems = (): ToggleGroupItem[] => readProp(items);
  const isDisabled = (item: ToggleGroupItem): boolean =>
    item.disabled === true || readProp(disabled) === true;
  const enabledItems = (): ToggleGroupItem[] => getItems().filter((i) => !isDisabled(i));

  /** Roving tabindex: the focused item, else the first pressed, else the first enabled. */
  const tabbableValue = (): string | null => {
    const focused = focusValue();
    const enabled = enabledItems();
    if (focused != null && enabled.some((i) => i.value === focused)) return focused;
    const selected = enabled.find((i) => isSelected(i.value));
    return selected?.value ?? enabled[0]?.value ?? null;
  };

  const buttons = (): HTMLButtonElement[] =>
    Array.from(
      (group as HTMLElement | undefined)?.querySelectorAll<HTMLButtonElement>(
        ".sp-toggle-group-item",
      ) ?? [],
    ).filter((el) => !el.disabled);

  const focusAt = (index: number): void => {
    const all = buttons();
    if (all.length === 0) return;
    all[((index % all.length) + all.length) % all.length]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    const all = buttons();
    const idx = all.indexOf(document.activeElement as HTMLButtonElement);
    if (idx < 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      focusAt(idx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      focusAt(idx - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusAt(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusAt(all.length - 1);
    }
  };

  const renderItem = (item: ToggleGroupItem): Element => {
    const button = Toggle(
      {
        variant,
        size,
        disabled: () => isDisabled(item),
        checked: () => isSelected(item.value),
        onCheckedChange: () => toggle(item.value),
        class: mergeClass("sp-toggle-group-item", itemClass),
        "data-value": item.value,
        "aria-label": item.ariaLabel,
        tabindex: () => (tabbableValue() === item.value ? "0" : "-1"),
        onfocus: () => focusValue(item.value),
      },
      item.label ?? item.value,
    );
    if (item.tooltip == null) return button;
    return Tooltip({ trigger: button }, item.tooltip);
  };

  let group!: Element;
  group = h(
    "div",
    {
      role: "group",
      ...rest,
      class: mergeClass("sp-toggle-group", cls),
      onkeydown: (e: KeyboardEvent) => {
        (rest.onkeydown as ((ev: KeyboardEvent) => void) | undefined)?.(e);
        if (e.defaultPrevented) return;
        onKeyDown(e);
      },
    },
    () => getItems().map(renderItem),
  );
  return group;
}
