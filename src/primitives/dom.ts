type CleanupNode = Element & { _cln?: (() => void)[] };

/** Registers teardown callbacks run by ignaJS when the element unmounts. */
export function onCleanup(el: Element, ...fns: (() => void)[]): void {
  ((el as CleanupNode)._cln ??= []).push(...fns);
}

let counter = 0;

/** Unique id generator for aria wiring (`aria-controls`, `aria-labelledby`...). */
export function uid(prefix = "sp"): string {
  return `${prefix}-${++counter}`;
}

const FOCUSABLE_SELECTOR =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),' +
  'select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function getFocusable(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}
