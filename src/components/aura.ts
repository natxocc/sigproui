import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { isChildArg } from "../core/args.ts";

const auraStyles = cva("sp-aura", {
  variants: {
    variant: {
      default: "",
      glow: "sp-aura--glow",
      dual: "sp-aura--dual",
    },
    size: {
      sm: "sp-aura--sm",
      default: "sp-aura--default",
      lg: "sp-aura--lg",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

/** Border-light treatment: rotating beam, pulsing glow, or double beam. */
export type AuraVariant = "default" | "glow" | "dual";
/** Thickness of the light frame around the wrapped element. */
export type AuraSize = "sm" | "default" | "lg";

export interface AuraProps {
  variant?: PropValue<AuraVariant>;
  size?: PropValue<AuraSize>;
  /** Wrapped element(s). Ignored when positional children are provided. */
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Aura — a beam of light wrapping any element (card, button, input…).
 * The light color follows `currentColor`, so set `color` (or a text color
 * class) on the Aura or an ancestor to retint it.
 *
 *   Aura({ variant: "glow" }, Card({}, p("This card has aura")))
 */
export function Aura(props: AuraProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AuraProps; }
  const {
    variant = "default",
    size = "default",
    children: propChildren,
    class: cls,
    ...rest
  } = props as AuraProps;
  return h(
    "div",
    { ...rest, class: mergeClass(auraStyles({ variant, size }), cls) },
    propChildren ?? children,
  );
}
