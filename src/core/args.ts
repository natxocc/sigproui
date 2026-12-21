import type { Child } from "@natxocc/sigpro";

/** True when the first arg is content, not a props object. */
export function isChildArg(v: unknown): boolean {
  return (
    v === null ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    (typeof Node !== "undefined" && v instanceof Node)
  );
}

/**
 * Flattens positional content args into a child list. Variadic args may nest
 * arrays (e.g. `h(Comp, props)` passes `[]`, template calls may pass arrays).
 */
export function flattenChildren(input: unknown[]): Child[] {
  const out: Child[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    out.push(value as Child);
  };
  for (const value of input) walk(value);
  return out;
}

export type { Child };
