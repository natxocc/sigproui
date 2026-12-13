import { listen } from "./floating.ts";

/**
 * Opens a hover popup after `openDelay` and closes it after `closeDelay`.
 * Keeps it open while the pointer/focus moves between trigger and panel.
 */
export function bindHover(
  trigger: HTMLElement,
  panel: HTMLElement,
  setOpen: (open: boolean) => void,
  openDelay = 150,
  closeDelay = 100,
): () => void {
  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const clearOpen = (): void => {
    if (openTimer !== undefined) clearTimeout(openTimer);
    openTimer = undefined;
  };
  const clearClose = (): void => {
    if (closeTimer !== undefined) clearTimeout(closeTimer);
    closeTimer = undefined;
  };
  const clear = (): void => {
    clearOpen();
    clearClose();
  };

  const show = (): void => {
    clear();
    openTimer = setTimeout(() => setOpen(true), openDelay);
  };
  const hide = (): void => {
    clearOpen();
    clearClose();
    closeTimer = setTimeout(() => setOpen(false), closeDelay);
  };
  const onFocusOut = (e: FocusEvent): void => {
    const next = e.relatedTarget as Node | null;
    if (next && panel.contains(next)) return;
    hide();
  };

  const disposers = [
    listen(trigger, "mouseenter", show),
    listen(trigger, "mouseleave", hide),
    listen(trigger, "focusin", show),
    listen(trigger, "focusout", onFocusOut as EventListener),
    listen(panel, "mouseenter", () => {
      clear();
      setOpen(true);
    }),
    listen(panel, "mouseleave", hide),
    listen(panel, "focusin", clear),
    listen(panel, "focusout", onFocusOut as EventListener),
  ];

  return () => {
    clear();
    for (const dispose of disposers) dispose();
  };
}
