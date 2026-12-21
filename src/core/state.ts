import { signal } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";

export interface StateControls<T> {
  /** Reactive read of the current value. */
  read: () => T;
  /** Writes the value; emits onChange and updates internals when uncontrolled. */
  write: (value: T) => void;
  controlled: boolean;
}

/**
 * Bridges controlled (prop as reactive getter) and uncontrolled (internal
 * signal) state — the vanilla equivalent of controlled/uncontrolled inputs.
 *
 * - `checked: () => mySignal()` → controlled: reads follow the signal.
 * - `checked: true` → uncontrolled: seeds an internal signal with `true`.
 */
export function useStateValue<T>(
  prop: PropValue<T> | undefined,
  initial: T,
  onChange?: (value: T) => void,
): StateControls<T> {
  const controlled = typeof prop === "function";
  const inner = signal(prop === undefined ? initial : (prop as T));
  const read = controlled ? (prop as () => T) : inner;
  const write = (value: T) => {
    onChange?.(value);
    if (!controlled) inner(value);
  };
  return { read, write, controlled };
}
