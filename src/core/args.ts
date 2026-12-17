import type { Child } from "sigpro";

/** True when the first arg is content, not a props object. */
export function isChildArg(v: unknown): boolean {
  return (
    v === null ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    (typeof Node !== "undefined" && v instanceof Node)
  );
}

export type { Child };
