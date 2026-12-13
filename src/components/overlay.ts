import { effect, h, unmount } from "sigpro";
import type { Child } from "sigpro";
import { cn } from "../core/cn.ts";
import { animateOut, type AnimationHandle } from "../primitives/animation.ts";
import { createDismissLayer } from "../primitives/dismissable.ts";
import { createFocusTrap } from "../primitives/focus-trap.ts";
import { uid } from "../primitives/dom.ts";

export type OverlayVariant =
  | "dialog"
  | "drawer"
  | "sheet-left"
  | "sheet-right"
  | "sheet-top"
  | "sheet-bottom";

export interface OverlayOptions {
  /** Reactive open state (getter). */
  open: () => boolean;
  onOpenChange?: (open: boolean) => void;
  variant: OverlayVariant;
  role: "dialog" | "alertdialog";
  /** Allow closing on backdrop click / Escape. */
  dismissible: boolean;
  showClose: boolean;
  closeLabel?: string;
  title?: Child;
  description?: Child;
  footer?: Child;
  content?: Child | Child[];
  panelClass?: string;
}

const CLOSE_SVG = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "aria-hidden": "true",
    },
    [h("path", { d: "M18 6 6 18" }), h("path", { d: "m6 6 12 12" })],
  );

/**
 * Shared primitive for modals: portals a backdrop + panel to <body> while
 * open, locks page scroll, traps focus and wires dismissal. Returns a hidden
 * placeholder node to mount in place.
 */
export function createOverlay(options: OverlayOptions): Element {
  const titleId = uid("sp-title");
  const descId = uid("sp-desc");
  const close = () => options.onOpenChange?.(false);

  const root = h("div", { class: "sp-overlay-root" }) as Element;
  let currentWrap: HTMLElement | null = null;
  let exiting: { wrap: HTMLElement; handle: AnimationHandle } | null = null;
  let disposed = false;

  const stop = effect(() => {
    if (!options.open()) return;

    // A previous close animation may still be in the DOM; drop it immediately.
    if (exiting) {
      exiting.handle.cancel();
      exiting.wrap.remove();
      exiting = null;
    }

    const handle =
      options.variant === "drawer"
        ? h("div", { class: "sp-drawer-handle", "aria-hidden": "true" })
        : null;

    const header =
      options.title || options.description
        ? h("div", { class: "sp-overlay-header" }, [
            options.title
              ? h("h2", { class: "sp-overlay-title", id: titleId }, options.title)
              : null,
            options.description
              ? h("p", { class: "sp-overlay-description", id: descId }, options.description)
              : null,
          ])
        : null;

    const closeBtn = options.showClose
      ? h(
          "button",
          {
            type: "button",
            class: "sp-overlay-close",
            "aria-label": options.closeLabel ?? "Close",
            onclick: close,
          },
          CLOSE_SVG(),
        )
      : null;

    const panel = h(
      "div",
      {
        class: cn("sp-overlay-panel", options.panelClass),
        role: options.role,
        "aria-modal": "true",
        tabindex: "-1",
        "aria-labelledby": options.title ? titleId : undefined,
        "aria-describedby": options.description ? descId : undefined,
      },
      [
        handle,
        closeBtn,
        header,
        h("div", { class: "sp-overlay-content" }, options.content),
        options.footer
          ? h("div", { class: "sp-overlay-footer" }, options.footer)
          : null,
      ],
    ) as HTMLElement;

    const wrap = h(
      "div",
      { class: "sp-overlay", "data-variant": options.variant },
      [h("div", { class: "sp-overlay-backdrop" }), panel],
    ) as HTMLElement;
    currentWrap = wrap;

    document.body.appendChild(wrap);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const trap = createFocusTrap(panel, {
      initialFocus: () =>
        panel.querySelector<HTMLElement>("[data-autofocus]") ?? null,
    });
    trap.activate();

    const dismiss = options.dismissible
      ? createDismissLayer({
          el: panel,
          onOutside: () => {
            if (options.dismissible) close();
          },
          onEscape: close,
        })
      : undefined;

    return () => {
      dismiss?.();
      trap.deactivate();
      document.body.style.overflow = previousOverflow;
      // Detach without unmounting: the content nodes (footer actions, form
      // fields…) are reused on reopen and must keep their listeners. They are
      // released once in the component cleanup below.
      if (disposed) {
        wrap.remove();
        return;
      }
      const handle = animateOut(
        wrap,
        () => {
          exiting = null;
          wrap.remove();
        },
        "overlay",
      );
      exiting = { wrap, handle };
    };
  });

  const cleanup = (): void => {
    disposed = true;
    const wrap = currentWrap;
    exiting?.handle.cancel();
    exiting?.wrap.remove();
    exiting = null;
    stop();
    if (wrap) unmount(wrap);
  };
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(cleanup);
  return root;
}
