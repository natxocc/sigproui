import { unmount } from "sigpro";

let counter = 0;

/** Unique id generator for aria wiring (`aria-controls`, `aria-labelledby`...). */
export function uid(prefix = "sp"): string {
  return `${prefix}-${++counter}`;
}

/**
 * Moves `node` to `parent` (default `document.body`). Returns a disposer that
 * removes and cleans up the subtree (scopes, listeners) via SigPro's unmount.
 */
export function portal(node: Node, parent: HTMLElement = document.body): () => void {
  parent.appendChild(node);
  return () => unmount(node);
}

const FOCUSABLE_SELECTOR =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),' +
  'select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function getFocusable(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}
