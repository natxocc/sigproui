import { getFocusable } from "./dom.ts";

export interface FocusTrapOptions {
  /** Element (or getter) to focus when the trap activates. */
  initialFocus?: HTMLElement | null | (() => HTMLElement | null | undefined);
  /** Restore focus to the previously focused element on deactivate. */
  restoreFocus?: boolean;
}

/**
 * Keeps keyboard focus inside `container` while active (modals, sheets...).
 * Handles Tab / Shift+Tab cycling and pulls focus back if it escapes.
 */
export function createFocusTrap(container: HTMLElement, options: FocusTrapOptions = {}) {
  const { initialFocus, restoreFocus = true } = options;
  let active = false;
  let previous: Element | null = null;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const items = getFocusable(container);
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const current = document.activeElement;
    const inside = current instanceof Node && container.contains(current);

    if (e.shiftKey) {
      if (!inside || current === first || current === container) {
        e.preventDefault();
        last.focus();
      }
    } else if (!inside || current === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onFocusIn = (e: FocusEvent) => {
    if (!active) return;
    const target = e.target;
    if (target instanceof Node && !container.contains(target)) {
      const items = getFocusable(container);
      (items[0] ?? container).focus();
    }
  };

  return {
    activate() {
      if (active) return;
      active = true;
      previous = document.activeElement;
      container.addEventListener("keydown", onKeyDown);
      document.addEventListener("focusin", onFocusIn, true);
      const target =
        typeof initialFocus === "function" ? initialFocus() : initialFocus;
      (target ?? getFocusable(container)[0] ?? container).focus();
    },
    deactivate() {
      if (!active) return;
      active = false;
      container.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn, true);
      if (restoreFocus && previous instanceof HTMLElement) previous.focus();
      previous = null;
    },
  };
}
