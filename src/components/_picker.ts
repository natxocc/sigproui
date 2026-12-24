import type { PropValue } from "ignajs";
import type { Align, Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";

/** State passed to a picker trigger builder. */
export interface PickerTriggerState<T = unknown> {
  /** Current open state of the picker popup. */
  open: () => boolean;
  /** Text the default trigger would display (formatted value or placeholder). */
  label: () => string;
  /** True while the picker holds no value. */
  isPlaceholder: () => boolean;
  /** Current picker value. */
  value: () => T;
}

/**
 * Custom trigger: either a ready-made element, or a builder that receives the
 * picker state (so a custom button can mirror the formatted value and open state).
 */
export type PickerTrigger<T = unknown> =
  | Element
  | ((state: PickerTriggerState<T>) => Element);

export interface PickerShellOptions<T> {
  /** Custom trigger element or builder; replaces the default button. */
  trigger?: PickerTrigger<T>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  /** Text the default trigger would display (formatted value or placeholder). */
  label: () => string;
  /** True while the picker holds no value, so the muted style applies. */
  isPlaceholder: () => boolean;
  /** Current picker value, exposed to a trigger builder. */
  value: () => T;
  /** Builds the default trigger button when no custom trigger is provided. */
  renderDefaultTrigger: (state: PickerTriggerState<T>) => Element;
  /** Builds the popover panel once; `close` closes the popover. */
  panel: (close: () => void) => HTMLElement;
}

/**
 * Shared internals for pickers: trigger, floating panel, outside-click
 * dismissal and focus restore.
 */
export function pickerShell<T>(options: PickerShellOptions<T>): Element {
  const {
    trigger,
    open,
    onOpenChange,
    side = "bottom",
    align = "start",
    sideOffset = 6,
    label,
    isPlaceholder,
    value,
    renderDefaultTrigger,
    panel,
  } = options;
  const popup = createPopup({
    trigger: (api) => {
      const state: PickerTriggerState<T> = {
        open: api.open,
        label,
        isPlaceholder,
        value,
      };
      if (typeof trigger === "function") return trigger(state);
      if (trigger) return trigger;
      return renderDefaultTrigger(state);
    },
    content: (api) => panel(() => api.setOpen(false)),
    open,
    onOpenChange,
    side,
    align,
    sideOffset,
    toggleOnClick: true,
    ariaHaspopup: "dialog",
  });
  return popup.root;
}
