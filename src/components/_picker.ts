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
