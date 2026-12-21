import type { PropValue } from "@natxocc/sigpro";

/** Reads a prop that may be static or a reactive getter. */
export function readProp<T>(value: PropValue<T> | undefined, fallback?: T): T {
  return typeof value === "function" ? (value as () => T)() : ((value ?? fallback) as T);
}

/** Wraps a prop as a getter, so attribute/style/class helpers stay reactive. */
export function propGetter<T>(value: PropValue<T> | undefined, fallback: T): () => T {
  return () => readProp(value, fallback);
}
