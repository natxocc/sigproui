import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";

const auraStyles = cva("sp-aura", {
  variants: {
    variant: {
      default: "",
      glow: "sp-aura--glow",
      dual: "sp-aura--dual",
    },
    size: {
      xs: "sp-aura--xs",
      sm: "sp-aura--sm",
      md: "sp-aura--md",
      lg: "sp-aura--lg",
      xl: "sp-aura--xl",
    },
  },
  defaultVariants: { variant: "default", size: "md" },
});

/** Border-light treatment: rotating beam, pulsing glow, or double beam. */
export type AuraVariant = "default" | "glow" | "dual";
/** Thickness of the light frame around the wrapped element. */
export type AuraSize = "xs" | "sm" | "md" | "lg" | "xl";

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
 *   Aura({ variant: "glow" }, Card({ content: p("This card has aura") }))
 */
export function Aura(props: AuraProps = {}, ...children: Child[]): Element {
  const {
    variant = "default",
    size = "md",
    children: propChildren,
    class: cls,
    ...rest
  } = props;
  return h(
    "div",
    { ...rest, class: mergeClass(auraStyles({ variant, size }), cls) },
    propChildren ?? children,
  );
}
