import { createPopper, positionAtPoint, type Align, type Side } from "./popper.ts";
import {
  createDismissLayer,
  type DismissGuard,
} from "./dismissable.ts";
import { createPortal } from "./portal.ts";

export interface FloatingOptions {
  /** Reactive open state. */
  open: () => boolean;
  /** Called whenever the popup should close. */
  onClose: () => void;
  /** Called on outside pointerdown; defaults to `onClose`. */
  onOutside?: () => void;
  /** Called on Escape; defaults to `onClose`. */
  onEscape?: () => void;
  /** Element to show (built once, reused across openings). */
  content: HTMLElement;
  /** Anchor element for positioning. */
  anchor?: HTMLElement | (() => HTMLElement);
  /** Viewport coordinates for context menus. */
  point?: () => { x: number; y: number };
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  matchWidth?: boolean;
  /** Outside click / Escape dismissal (default true). */
  dismissible?: boolean;
  /** Focus the content (or its first `[data-autofocus]`) when opened. */
  focusOnOpen?: boolean;
  /** Marks dismissals so triggers don't immediately reopen. */
  guard?: DismissGuard;
  /** Extra per-open wiring; may return a teardown called on close. */
  setup?: () => void | (() => void);
}

/**
 * Shared floating-popup controller: portals content to <body>, positions it,
 * wires dismissal and returns focus. The content is built once and only
 * attached/detached, so its listeners survive reopenings.
 */
export function createFloating(options: FloatingOptions): () => void {
  const { content } = options;
  let hadFocus = false;

  return createPortal({
    open: options.open,
    content,
    enter: "popup",
    exit: "popup",
    onOpen: () => {
      let disposePosition = (): void => {};
      const anchor =
        typeof options.anchor === "function" ? options.anchor() : options.anchor;
      if (anchor) {
        disposePosition = createPopper(anchor, content, {
          side: options.side,
          align: options.align,
          sideOffset: options.sideOffset,
          alignOffset: options.alignOffset,
          matchWidth: options.matchWidth,
        });
      } else if (options.point) {
        const { x, y } = options.point();
        positionAtPoint(content, x, y);
      }

      let disposeDismiss = (): void => {};
      if (options.dismissible !== false) {
        disposeDismiss = createDismissLayer({
          el: content,
          onOutside: () => {
            options.guard?.mark();
            (options.onOutside ?? options.onClose)();
          },
          onEscape: options.onEscape ?? options.onClose,
        });
      }

      if (options.focusOnOpen) {
        const target =
          content.querySelector<HTMLElement>("[data-autofocus]") ??
          content.querySelector<HTMLElement>(
            "[data-menu-item]:not([data-disabled])",
          ) ??
          content;
        target.focus();
      }

      const disposeSetup = options.setup?.();

      return () => {
        hadFocus = content.contains(document.activeElement);
        if (typeof disposeSetup === "function") disposeSetup();
        disposeDismiss();
        disposePosition();
      };
    },
    onClosed: () => {
      if (!hadFocus) return;
      hadFocus = false;
      const anchorEl =
        typeof options.anchor === "function"
          ? options.anchor()
          : options.anchor;
      anchorEl?.focus();
    },
  });
}

/** Attaches a trigger listener and returns its remover. */
export function listen(
  el: EventTarget,
  type: string,
  handler: EventListener,
  opts?: AddEventListenerOptions,
): () => void {
  el.addEventListener(type, handler, opts);
  return () => el.removeEventListener(type, handler, opts);
}
