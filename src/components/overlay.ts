import { h } from "sigpro";
import { t } from "../lang/index.ts";
import type { Child } from "sigpro";
import { cn } from "../core/cn.ts";
import { createDismissLayer } from "../primitives/dismissable.ts";
import { createFocusTrap } from "../primitives/focus-trap.ts";
import { uid, onCleanup } from "../primitives/dom.ts";
import { createPortal } from "../primitives/portal.ts";
import { Icon } from "./icon.ts";
import { ScrollArea } from "./scroll-area.ts";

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

const CLOSE_SVG = (): Element => Icon({ name: "x", size: 16 });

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
  let activePanel: HTMLElement | null = null;

  /** Builds the backdrop + panel tree; called by the portal on every open. */
  const buildContent = (): HTMLElement => {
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
            "aria-label": () => options.closeLabel ?? t("sp.close")(),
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
        ScrollArea({ class: "sp-overlay-content" }, options.content),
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
    activePanel = panel;
    return wrap;
  };

  // Fullscreen panels cover the whole viewport: fading an opaque full-screen
  // layer reads as the entire page blinking/refreshing. Close them instantly
  // (like Winbox) while smaller overlays keep their fade/zoom/slide.
  const fullscreen = options.panelClass?.includes("sp-dialog--fullscreen") === true;

  const disposePortal = createPortal({
    open: options.open,
    exit: fullscreen ? undefined : "overlay",
    content: buildContent,
    onOpen: () => {
      const panel = activePanel!;
      // Lock scroll without the layout jump caused by the scrollbar vanishing
      // (very visible when a fullscreen overlay closes and the page returns).
      const body = document.body;
      const previousOverflow = body.style.overflow;
      const previousPaddingRight = body.style.paddingRight;
      const scrollbar = window.innerWidth - document.documentElement.clientWidth;
      body.style.overflow = "hidden";
      if (scrollbar > 0) {
        const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${current + scrollbar}px`;
      }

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
        body.style.overflow = previousOverflow;
        body.style.paddingRight = previousPaddingRight;
      };
    },
  });

  onCleanup(root, disposePortal);
  return root;
}
