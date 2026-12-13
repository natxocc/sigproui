/** Class-value accepted by `cn`: strings, falsy (skipped) and nested arrays. */
export type ClassValue = string | null | undefined | false | ClassValue[];

/**
 * Joins class names, skipping falsy values. Arrays are flattened recursively.
 * No tailwind-merge: sigproui uses semantic `sp-*` classes, so conflicts are
 * resolved by CSS specificity / source order instead.
 */
export function cn(...values: ClassValue[]): string {
  const out: string[] = [];
  const walk = (v: ClassValue): void => {
    if (!v) return;
    if (Array.isArray(v)) {
      for (const x of v) walk(x);
      return;
    }
    out.push(String(v));
  };
  for (const v of values) walk(v);
  return out.join(" ");
}

/** A class that may be static or a reactive getter (SigPro PropValue). */
export type ReactiveClass = string | (() => string);

/**
 * Merges a component's internal class with a user-provided `class` prop,
 * preserving reactivity when either side is a getter.
 */
export function mergeClass(
  internal: ReactiveClass,
  user?: string | (() => string | null | undefined) | null,
): ReactiveClass {
  if (typeof internal === "string" && (user == null || typeof user !== "function")) {
    return user ? cn(internal, user) : internal;
  }
  return () => {
    const intern = typeof internal === "function" ? internal() : internal;
    const ext = typeof user === "function" ? user() : user;
    return cn(intern, ext);
  };
}
