import type { PropValue } from "@natxocc/sigpro";
import { Fab } from "./fab.ts";

export interface ScrollTopProps {
  /** Scroll position (px) at which the button appears. Default: 400. */
  threshold?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * ScrollTop — backwards-compatible alias for `Fab({ scrollTop: threshold })`.
 * Prefer Fab's scrollTop mode directly.
 *
 *   Fab({ scrollTop: 400 })
 */
export function ScrollTop(props: ScrollTopProps = {}): Element {
  const { threshold = 400, ...rest } = props;
  return Fab({ ...rest, scrollTop: threshold });
}
