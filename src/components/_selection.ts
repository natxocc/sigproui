import type { PropValue } from "ignajs";
import { useStateValue, type StateControls } from "../core/state.ts";

export type SelectionValue = string | string[] | null;

export interface SelectionOptions {
  value?: PropValue<SelectionValue>;
  multiple?: boolean;
  onValueChange?: (value: string | string[]) => void;
}

export interface SelectionControls {
  state: StateControls<SelectionValue>;
  /** Always an array, whether the selection is single or multiple. */
  currentArray: () => string[];
  isSelected: (value: string) => boolean;
  hasValue: () => boolean;
  /** Toggles one value: selects/deselects in single mode, adds/removes in multiple mode. */
  toggle: (value: string) => void;
}

/**
 * Shared single/multiple selection state for Select and Combobox: normalizes
 * callbacks, exposes reactive reads and keeps single/multiple checks in sync.
 */
export function createSelection(options: SelectionOptions): SelectionControls {
  const multiple = options.multiple === true;
  const emit = options.onValueChange;
  const state = useStateValue<SelectionValue>(
    options.value,
    multiple ? [] : null,
    emit
      ? (v) => {
          if (multiple) {
            emit(Array.isArray(v) ? v : v == null ? [] : [String(v)]);
          } else if (!Array.isArray(v)) {
            emit(v == null ? "" : v);
          }
        }
      : undefined,
  );

  const currentArray = (): string[] => {
    const v = state.read();
    if (Array.isArray(v)) return v;
    return v == null ? [] : [v];
  };
  const isSelected = (value: string): boolean =>
    multiple ? currentArray().includes(value) : state.read() === value;
  const hasValue = (): boolean =>
    multiple ? currentArray().length > 0 : state.read() != null;
  const toggle = (value: string): void => {
    if (!multiple) {
      state.write(state.read() === value ? null : value);
      return;
    }
    const cur = currentArray();
    state.write(
      cur.includes(value)
        ? cur.filter((v) => v !== value)
        : [...cur, value],
    );
  };

  return { state, currentArray, isSelected, hasValue, toggle };
}
