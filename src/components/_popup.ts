import { effect, h } from "ignajs";
import type { PropValue } from "ignajs";
import { useStateValue } from "../core/state.ts";
import { onCleanup } from "../primitives/dom.ts";
import {
  createDismissGuard,
  type DismissGuard,
} from "../primitives/dismissable.ts";
import { createFloating, listen } from "../primitives/floating.ts";
import type { Align, Side } from "../primitives/popper.ts";

export interface PopupApi {
  open: () => boolean;
  setOpen: (open: boolean) => void;
  guard: DismissGuard;
}

export interface PopupOptions {
  /** Trigger element, or a builder receiving the popup API. */
  trigger: Element | ((api: PopupApi) => Element);
  /** Popup content, or a builder receiving the popup API. */
  content: Element | ((api: PopupApi) => Element);
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  matchWidth?: boolean;
  focusOnOpen?: boolean;
  anchor?: HTMLElement | (() => HTMLElement);
  /** Viewport coordinates for context menus. */
  point?: () => { x: number; y: number };
  /** Toggle the popup on trigger click (dismiss-guarded). */
  toggleOnClick?: boolean;
  /** Extra gate for click toggling (e.g. disabled state). */
  canOpen?: () => boolean;
  onKeyDown?: (e: KeyboardEvent, api: PopupApi) => void;
  onEscape?: (api: PopupApi) => void;
  /** Extra per-open wiring (e.g. focus/keyboard on the content). */
  setup?: (api: PopupApi, els: { trigger: Element; content: HTMLElement }) => void | (() => void);
  /** Wrap the trigger in `span.ig-popup-root` (default true). */
  wrap?: boolean;
  /**
   * Sets `aria-haspopup` on the trigger and keeps `aria-expanded` in sync with
   * the open state (e.g. "dialog", "menu", "listbox"). Omit to leave the
   * trigger's ARIA attributes untouched.
   */
  ariaHaspopup?: string;
}

export interface PopupHandle extends PopupApi {
  root: Element;
}

/**
 * Shared trigger + floating-popup wiring: open state, dismiss guard, portal,
 * positioning, click toggle, keyboard hook and cleanup registration.
 */
export function createPopup(options: PopupOptions): PopupHandle {
  const state = useStateValue<boolean>(options.open, false, options.onOpenChange);
  const guard = createDismissGuard();
  const api: PopupApi = {
    open: state.read,
    setOpen: (v) => state.write(v),
    guard,
  };
  const trigger =
    typeof options.trigger === "function"
      ? options.trigger(api)
      : options.trigger;
  const content = (
    typeof options.content === "function"
      ? options.content(api)
      : options.content
  ) as HTMLElement;

  const disposeFloating = createFloating({
    open: api.open,
    onClose: () => api.setOpen(false),
    onOutside: () => {
      guard.mark();
      api.setOpen(false);
    },
    onEscape: () => {
      if (options.onEscape) options.onEscape(api);
      else api.setOpen(false);
    },
    content,
    anchor: (options.point
      ? options.anchor
      : (options.anchor ?? trigger)) as HTMLElement | (() => HTMLElement),
    side: options.side,
    align: options.align,
    sideOffset: options.sideOffset,
    alignOffset: options.alignOffset,
    matchWidth: options.matchWidth,
    point: options.point,
    focusOnOpen: options.focusOnOpen,
    guard,
    setup: options.setup
      ? () => options.setup!(api, { trigger, content })
      : undefined,
  });

  const cleanups: (() => void)[] = [disposeFloating];
  if (options.ariaHaspopup) {
    const haspopup = options.ariaHaspopup;
    cleanups.push(
      effect(() => {
        trigger.setAttribute("aria-haspopup", haspopup);
        trigger.setAttribute("aria-expanded", api.open() ? "true" : "false");
      }),
    );
  }
  if (options.toggleOnClick) {
    cleanups.push(
      listen(trigger, "click", () => {
        if (guard.recent() || (options.canOpen && !options.canOpen())) return;
        api.setOpen(!api.open());
      }),
    );
  }
  if (options.onKeyDown) {
    const handler = options.onKeyDown;
    cleanups.push(
      listen(trigger, "keydown", ((e: Event) =>
        handler(e as KeyboardEvent, api)) as EventListener),
    );
  } else if (options.toggleOnClick) {
    // Default keyboard opening for non-button triggers (and ArrowDown on any
    // trigger). Typing controls keep Enter/Space so text entry is not hijacked.
    cleanups.push(
      listen(trigger, "keydown", ((e: Event) => {
        const ke = e as KeyboardEvent;
        const target = ke.target instanceof Element ? ke.target : null;
        const editable =
          trigger instanceof HTMLInputElement ||
          trigger instanceof HTMLTextAreaElement ||
          trigger instanceof HTMLSelectElement ||
          (trigger instanceof HTMLElement && trigger.isContentEditable) ||
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLElement && target.isContentEditable);
        if (ke.key === "ArrowDown") {
          ke.preventDefault();
          if (options.canOpen && !options.canOpen()) return;
          api.setOpen(true);
          return;
        }
        if (ke.key !== "Enter" && ke.key !== " ") return;
        if (trigger instanceof HTMLButtonElement || editable) return;
        ke.preventDefault();
        if (options.canOpen && !options.canOpen()) return;
        api.setOpen(true);
      }) as EventListener),
    );
  }

  const root =
    options.wrap === false
      ? trigger
      : (h("span", { class: "ig-popup-root" }, trigger) as Element);
  onCleanup(root, ...cleanups);
  return { ...api, root };
}
