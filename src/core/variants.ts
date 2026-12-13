import { cn, type ClassValue } from "./cn.ts";

export type VariantMap = Record<string, Record<string, string>>;

export interface VariantOptions {
  variants?: VariantMap;
  defaultVariants?: Record<string, string>;
}

/**
 * Minimal cva-style variant resolver. Returns a function that takes variant
 * props and produces the final class string. Supports reactive getters: if any
 * prop value is a function, the result is itself a getter (for SigPro props).
 */
export function cva(base: ClassValue, options: VariantOptions = {}) {
  const variants = options.variants ?? {};
  const defaults = options.defaultVariants ?? {};

  const compute = (props: Record<string, unknown>): string => {
    const parts: ClassValue[] = [base];
    for (const key of Object.keys(variants)) {
      const raw = props[key] ?? defaults[key];
      if (raw == null || raw === false) continue;
      const cls = variants[key]?.[String(raw)];
      if (cls) parts.push(cls);
    }
    return cn(...parts);
  };

  return (props: Record<string, unknown> = {}): string | (() => string) => {
    const keys = Object.keys(props);
    if (!keys.some((k) => typeof props[k] === "function")) return compute(props);
    return () => {
      const resolved: Record<string, unknown> = {};
      for (const k of keys) {
        const v = props[k];
        resolved[k] = typeof v === "function" ? (v as () => unknown)() : v;
      }
      return compute(resolved);
    };
  };
}
