import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { builtinIcons } from "./icon-data.ts";

/** Names of the built-in (Lucide-adapted) icons — autocomplete-friendly. */
export type IconName = keyof typeof builtinIcons | (string & {});

interface IconDef {
  /** Inner SVG markup: the children of a `<svg>` element, as any icon library emits them. */
  markup: string;
  /** Fill-based sets (Material Symbols, Heroicons solid): paint with fill instead of stroke. */
  fill?: boolean;
  viewBox?: string;
}

const registry = new Map<string, IconDef>(
  Object.entries(builtinIcons).map(([name, markup]) => [name, { markup }]),
);
/** Parsed element templates per icon name (cloned per instance). */
const templateCache = new Map<string, Element[]>();

export interface RegisterIconOptions {
  /** Fill-based icon set: wrapper uses `fill="currentColor"` instead of stroke. Default false. */
  fill?: boolean;
  /** ViewBox of the source artwork. Default "0 0 24 24". */
  viewBox?: string;
}

/**
 * Register (or override) an icon from any library: paste the inner markup of
 * its `<svg>` element — Lucide, Tabler, Phosphor, Heroicons, Material…
 *
 *   registerIcon("tabler-folder", "<path d=\"M3 8a2...\"/>");
 *   Icon({ name: "tabler-folder" });
 */
/** Bumped on every registration so reactive consumers of iconNames() re-run. */
const registryVersion = signal(0);

export function registerIcon(name: string, markup: string, opts: RegisterIconOptions = {}): void {
  registry.set(name, { markup, ...opts });
  templateCache.delete(name);
  registryVersion(registryVersion() + 1);
}

/** All registered icon names (built-ins first, then custom registrations). Reactive. */
export function iconNames(): string[] {
  registryVersion(); // subscribe: re-renders when registerIcon() runs
  return [...registry.keys()];
}

const SIZE_SCALE: Record<string, number> = { sm: 16, default: 24, lg: 32 };

const asValue = <T,>(value: PropValue<T> | undefined, fallback: T): (() => T) =>
  () => (typeof value === "function" ? (value as () => T)() : (value ?? fallback));

/** Parse inner markup once per name; hand out clones so instances never share nodes. */
const iconNodes = (name: string): Element[] => {
  let template = templateCache.get(name);
  if (!template) {
    const def = registry.get(name);
    if (!def) return [];
    const doc = new DOMParser().parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg">${def.markup}</svg>`,
      "image/svg+xml",
    );
    template = doc.documentElement.childNodes.length > 0 && !doc.querySelector("parsererror")
      ? Array.from(doc.documentElement.childNodes).filter((n): n is Element => n.nodeType === 1)
      : [];
    templateCache.set(name, template);
  }
  return template.map((node) => node.cloneNode(true) as Element);
};

export interface IconProps {
  /** Registered icon name (built-in or via `registerIcon`). */
  name?: PropValue<IconName>;
  /** Pixel size, or the canonical scale: "sm" (16) | "default" (24) | "lg" (32). */
  size?: PropValue<number | "sm" | "default" | "lg">;
  /** Stroke width for stroke-based artwork. Default 2. */
  strokeWidth?: PropValue<number>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Icon — renders a registered icon as an inline SVG that inherits the text
 * color (`currentColor`). Built-in set adapted from Lucide (ISC); extend with
 * `registerIcon()` for any other library.
 *
 *   Icon({ name: "folder", size: 20 })
 */
export function Icon(props: IconProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as IconProps; }
  const { name, size, strokeWidth = 2, class: cls, ...rest } = props as IconProps;
  const nameOf = asValue(name as PropValue<string> | undefined, "");
  // Accessible when the caller labels it; decorative (hidden) otherwise.
  const labelled = "aria-label" in rest || "role" in rest;
  const px = (): string => {
    const s = size === undefined ? "default" : typeof size === "function" ? (size as () => number | string)() : size;
    return String(typeof s === "number" ? s : SIZE_SCALE[s] ?? 24);
  };

  const def = (): IconDef | undefined => registry.get(nameOf());

  return h(
    "svg",
    {
      viewBox: () => def()?.viewBox ?? "0 0 24 24",
      width: px,
      height: px,
      fill: () => (def()?.fill ? "currentColor" : "none"),
      stroke: () => (def()?.fill ? "none" : "currentColor"),
      "stroke-width": strokeWidth,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": labelled ? undefined : "true",
      ...rest,
      class: mergeClass("sp-icon", cls),
    },
    () => iconNodes(nameOf()),
  );
}