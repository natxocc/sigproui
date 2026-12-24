import { effect, h, signal, unmount, untrack } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import { flattenChildren } from "../core/args.ts";
import { clamp } from "../core/math.ts";
import { animateIn } from "../primitives/animation.ts";
import { uid, onCleanup } from "../primitives/dom.ts";
import { t } from "../lang/index.ts";

export interface WinboxSize {
  width: number;
  height: number;
}

export interface WinboxPosition {
  x: number;
  y: number;
}

export interface WinboxProps {
  /** Reactive open state, typically a ignaJS signal: `open: isOpen`. */
  open: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  title?: Child;
  /** Small glyph shown before the title. */
  icon?: Child;
  /** Actions rendered in the bottom bar. */
  footer?: Child;
  /** Initial position in px; defaults to centered. */
  defaultPosition?: WinboxPosition;
  /** Initial size in px; defaults to 560 × 360 (clamped to the viewport). */
  defaultSize?: WinboxSize;
  minWidth?: number;
  minHeight?: number;
  /** Gap used to fit the initial size inside the viewport. Default 8. */
  margin?: number;
  /** Allow moving the window from its title bar. Default true. */
  draggable?: boolean;
  /** Show the edge/corner resize handles. Default true. */
  resizable?: boolean;
  /** Show the minimize/restore button. Default true. */
  minimizable?: boolean;
  /** Show the maximize/restore button. Default true. */
  maximizable?: boolean;
  /** Show the close button. Default true. */
  closable?: boolean;
  /** Close the frontmost window on Escape. Default true. */
  closeOnEscape?: boolean;
  /**
   * Controlled focus flag. When it becomes true the window is restored
   * (if minimized) and raised above the other windows.
   */
  focused?: PropValue<boolean>;
  /** Called whenever the window is raised to the front. */
  onFocus?: () => void;
  class?: PropValue<string>;
  onMinimizeChange?: (minimized: boolean) => void;
  onMaximizeChange?: (maximized: boolean) => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const DIRECTIONS: ResizeDirection[] = [
  "n",
  "s",
  "e",
  "w",
  "ne",
  "nw",
  "se",
  "sw",
];

/** Title-bar height in px (matches `--ig-winbox-header`). */
const HEADER_HEIGHT = 40;
/** Pixels of the window that always stay on screen when moving/resizing. */
const KEEP_VISIBLE = 96;

const icon = (contents: Element[], cls = ""): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "14",
      height: "14",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      class: cn("ig-winbox-ico", cls),
    },
    contents,
  );

const MINIMIZE_ICON = (): Element => icon([h("path", { d: "M5 12h14" })], "ig-winbox-ico--main");
const RESTORE_ICON = (): Element => icon([h("path", { d: "m6 15 6-6 6 6" })], "ig-winbox-ico--alt");
const MAXIMIZE_ICON = (): Element =>
  icon([h("rect", { x: "4", y: "4", width: "16", height: "16", rx: "2" })], "ig-winbox-ico--main");
const RESTORE_MAX_ICON = (): Element =>
  icon(
    [
      h("path", { d: "M8 8h11v11H8z" }),
      h("path", { d: "M5 16V5h11" }),
    ],
    "ig-winbox-ico--alt",
  );
const CLOSE_ICON = (): Element =>
  icon([h("path", { d: "M18 6 6 18" }), h("path", { d: "m6 6 12 12" })]);

/** Stack of windows, last = front, shared by every instance. */
const windowStack: HTMLElement[] = [];
const BASE_Z_INDEX = 40;

const raise = (el: HTMLElement): void => {
  const index = windowStack.indexOf(el);
  if (index >= 0) windowStack.splice(index, 1);
  windowStack.push(el);
  windowStack.forEach((win, i) => {
    win.style.zIndex = String(BASE_Z_INDEX + i);
  });
};

/**
 * Winbox — non-blocking floating window: movable, resizable, minimizable and
 * maximizable. No backdrop, no focus trap and no scroll lock, so the page
 * behind stays fully interactive.
 *
 *   const open = signal(true);
 *   Winbox({ open, onOpenChange: (v) => open(v), title: "Notes" }, p("Hi"))
 *
 * The window is portaled to <body> and clamped so at least part of its title
 * bar always stays on screen, even after moving or resizing it to an extreme.
 */
export function Winbox(props: WinboxProps, ...kids: Child[]): Element {
  const {
    title,
    icon: titleIcon,
    footer,
    defaultPosition,
    defaultSize,
    minWidth = 320,
    minHeight = 180,
    margin = 8,
    draggable = true,
    resizable = true,
    minimizable = true,
    maximizable = true,
    closable = true,
    closeOnEscape = true,
    focused,
    onFocus,
    class: cls,
    onOpenChange,
    onMinimizeChange,
    onMaximizeChange,
  } = props;

  const titleId = uid("ig-winbox-title");

  /* ------------------------------------------------------------ state -- */

  const controlled = typeof props.open === "function";
  const innerOpen = signal<boolean>(
    typeof props.open === "boolean" ? props.open : false,
  );
  const isOpen = (): boolean =>
    controlled ? (props.open as () => boolean)() : innerOpen();
  const setOpen = (value: boolean): void => {
    onOpenChange?.(value);
    if (!controlled) innerOpen(value);
  };

  const viewportWidth = signal(window.innerWidth);
  const viewportHeight = signal(window.innerHeight);

  const initialWidth = Math.max(
    1,
    Math.min(defaultSize?.width ?? 560, Math.max(1, viewportWidth() - margin * 2)),
  );
  const initialHeight = Math.max(
    1,
    Math.min(defaultSize?.height ?? 360, Math.max(1, viewportHeight() - margin * 2)),
  );

  const posX = signal(
    defaultPosition?.x ?? Math.round((viewportWidth() - initialWidth) / 2),
  );
  const posY = signal(
    defaultPosition?.y ?? Math.round((viewportHeight() - initialHeight) / 2),
  );
  const boxWidth = signal(initialWidth);
  const boxHeight = signal(initialHeight);

  const minimized = signal(false);
  const maximized = signal(false);
  let restoreBox: Box | null = null;

  /** Displayed geometry: viewport-clamped and derived from the state. */
  const rect = (): Box => {
    const vw = viewportWidth();
    const vh = viewportHeight();
    if (maximized()) return { x: 0, y: 0, w: vw, h: vh };

    const w = Math.min(
      Math.max(boxWidth(), Math.min(minWidth, vw)),
      Math.max(vw, 1),
    );
    const h = minimized()
      ? Math.min(HEADER_HEIGHT, vh)
      : Math.min(Math.max(boxHeight(), Math.min(minHeight, vh)), Math.max(vh, 1));
    const x = clamp(
      posX(),
      Math.min(KEEP_VISIBLE - w, 0),
      Math.max(vw - KEEP_VISIBLE, 0),
    );
    const y = clamp(posY(), 0, Math.max(vh - HEADER_HEIGHT, 0));
    return { x, y, w, h };
  };

  const bringToFront = (): void => {
    const wasFront = windowStack[windowStack.length - 1] === root;
    raise(root);
    if (!wasFront) onFocus?.();
  };

  /** Clicking bare window content focuses the window so Escape works there. */
  const onRootPointerDown = (event: PointerEvent): void => {
    bringToFront();
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("button,a,input,select,textarea,[tabindex]")
    ) {
      return;
    }
    root.focus({ preventScroll: true });
  };

  const close = (): void => {
    if (isOpen()) setOpen(false);
  };

  const toggleMinimize = (): void => {
    if (minimized()) {
      minimized(false);
      onMinimizeChange?.(false);
      return;
    }
    if (maximized()) {
      maximized(false);
      if (restoreBox) {
        posX(restoreBox.x);
        posY(restoreBox.y);
        boxWidth(restoreBox.w);
        boxHeight(restoreBox.h);
      }
      onMaximizeChange?.(false);
    }
    minimized(true);
    onMinimizeChange?.(true);
  };

  const toggleMaximize = (): void => {
    if (!maximizable) return;
    if (maximized()) {
      maximized(false);
      if (restoreBox) {
        posX(restoreBox.x);
        posY(restoreBox.y);
        boxWidth(restoreBox.w);
        boxHeight(restoreBox.h);
      }
      onMaximizeChange?.(false);
      return;
    }
    if (minimized()) {
      minimized(false);
      onMinimizeChange?.(false);
    }
    restoreBox = rect();
    maximized(true);
    onMaximizeChange?.(true);
  };

  /* --------------------------------------------------------- dragging -- */

  interface DragState {
    el: HTMLElement;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }

  let drag: DragState | null = null;

  const onDocumentPointerUp = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    stopDrag();
  };

  const stopDrag = (): void => {
    const state = drag;
    if (!state) return;
    drag = null;
    document.removeEventListener("pointerup", onDocumentPointerUp, true);
    document.removeEventListener("pointercancel", onDocumentPointerUp, true);
    if (state.el.hasPointerCapture(state.pointerId)) {
      state.el.releasePointerCapture(state.pointerId);
    }
    root.removeAttribute("data-dragging");
  };

  const onHeaderPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    bringToFront();

    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("button,a,input,select,textarea,[data-no-drag]")
    ) {
      return;
    }
    if (!draggable || maximized()) return;

    const r = rect();
    drag = {
      el: event.currentTarget as HTMLElement,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: r.x,
      originY: r.y,
    };
    drag.el.setPointerCapture(event.pointerId);
    document.addEventListener("pointerup", onDocumentPointerUp, true);
    document.addEventListener("pointercancel", onDocumentPointerUp, true);
    root.setAttribute("data-dragging", "");
    event.preventDefault();
  };

  const onHeaderPointerMove = (event: PointerEvent): void => {
    const state = drag;
    if (!state || event.pointerId !== state.pointerId) return;
    const w = rect().w;
    posX(
      clamp(
        state.originX + event.clientX - state.startX,
        Math.min(KEEP_VISIBLE - w, 0),
        Math.max(viewportWidth() - KEEP_VISIBLE, 0),
      ),
    );
    posY(
      clamp(
        state.originY + event.clientY - state.startY,
        0,
        Math.max(viewportHeight() - HEADER_HEIGHT, 0),
      ),
    );
  };

  const onHeaderPointerUp = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    stopDrag();
  };

  const onHeaderDoubleClick = (event: MouseEvent): void => {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("button,a,input,select,textarea")
    ) {
      return;
    }
    if (minimized()) {
      minimized(false);
      onMinimizeChange?.(false);
      return;
    }
    toggleMaximize();
  };

  /* --------------------------------------------------------- resizing -- */

  interface ResizeState {
    el: HTMLElement;
    pointerId: number;
    dir: ResizeDirection;
    startX: number;
    startY: number;
    origin: Box;
  }

  let resizing: ResizeState | null = null;

  const stopResize = (): void => {
    const state = resizing;
    if (!state) return;
    resizing = null;
    state.el.removeEventListener("pointermove", onResizeMove);
    state.el.removeEventListener("pointerup", onResizeEnd);
    state.el.removeEventListener("pointercancel", onResizeEnd);
    state.el.removeEventListener("lostpointercapture", onResizeEnd);
    document.removeEventListener("pointerup", onResizeEnd, true);
    document.removeEventListener("pointercancel", onResizeEnd, true);
    if (state.el.hasPointerCapture(state.pointerId)) {
      state.el.releasePointerCapture(state.pointerId);
    }
    root.removeAttribute("data-resizing");
  };

  const onResizeEnd = (event: PointerEvent): void => {
    if (!resizing || event.pointerId !== resizing.pointerId) return;
    stopResize();
  };

  const onResizeMove = (event: PointerEvent): void => {
    const state = resizing;
    if (!state || event.pointerId !== state.pointerId) return;

    const vw = viewportWidth();
    const vh = viewportHeight();
    const smallestW = Math.min(minWidth, vw);
    const smallestH = Math.min(minHeight, vh);
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    let { x, y, w, h } = state.origin;

    if (state.dir.includes("e")) {
      w = clamp(state.origin.w + dx, smallestW, Math.max(smallestW, Math.min(vw, vw - x)));
    }
    if (state.dir.includes("s")) {
      h = clamp(state.origin.h + dy, smallestH, Math.max(smallestH, Math.min(vh, vh - y)));
    }
    if (state.dir.includes("w")) {
      const right = state.origin.x + state.origin.w;
      const low = Math.min(right - vw, right - smallestW);
      const high = Math.max(right - vw, right - smallestW);
      x = clamp(state.origin.x + dx, low, high);
      w = right - x;
    }
    if (state.dir.includes("n")) {
      const bottom = state.origin.y + state.origin.h;
      const low = Math.min(Math.max(bottom - vh, 0), Math.max(bottom - smallestH, 0));
      const high = Math.max(Math.max(bottom - vh, 0), Math.max(bottom - smallestH, 0));
      y = clamp(state.origin.y + dy, low, high);
      h = bottom - y;
    }

    posX(x);
    posY(y);
    boxWidth(w);
    boxHeight(h);
  };

  const startResize = (
    event: PointerEvent,
    dir: ResizeDirection,
  ): void => {
    if (event.button !== 0 || !resizable || maximized() || minimized()) return;
    event.preventDefault();
    event.stopPropagation();
    bringToFront();

    const el = event.currentTarget as HTMLElement;
    resizing = {
      el,
      pointerId: event.pointerId,
      dir,
      startX: event.clientX,
      startY: event.clientY,
      origin: rect(),
    };
    el.setPointerCapture(event.pointerId);
    el.addEventListener("pointermove", onResizeMove);
    el.addEventListener("pointerup", onResizeEnd);
    el.addEventListener("pointercancel", onResizeEnd);
    el.addEventListener("lostpointercapture", onResizeEnd);
    document.addEventListener("pointerup", onResizeEnd, true);
    document.addEventListener("pointercancel", onResizeEnd, true);
    root.setAttribute("data-resizing", "");
  };

  /* ------------------------------------------------------------ build -- */

  const actionButton = (
    kind: string,
    label: () => string,
    onclick: () => void,
    contents: Element[],
  ): Element =>
    h(
      "button",
      {
        type: "button",
        class: `ig-winbox-action ig-winbox-action--${kind}`,
        "aria-label": label,
        title: label,
        onclick,
      },
      contents,
    );

  const header = h(
    "div",
    {
      class: "ig-winbox-header",
      onpointerdown: onHeaderPointerDown,
      onpointermove: onHeaderPointerMove,
      onpointerup: onHeaderPointerUp,
      onpointercancel: onHeaderPointerUp,
      onlostpointercapture: onHeaderPointerUp,
      ondblclick: onHeaderDoubleClick,
    },
    [
      titleIcon ? h("span", { class: "ig-winbox-icon" }, titleIcon) : null,
      title
        ? h("h2", { class: "ig-winbox-title", id: titleId }, title)
        : null,
      h("div", { class: "ig-winbox-actions" }, [
        minimizable
          ? actionButton(
              "min",
              () => (minimized() ? t("ig.restore")() : t("ig.minimize")()),
              toggleMinimize,
              [MINIMIZE_ICON(), RESTORE_ICON()],
            )
          : null,
        maximizable
          ? actionButton(
              "max",
              () => (maximized() ? t("ig.restore")() : t("ig.maximize")()),
              toggleMaximize,
              [MAXIMIZE_ICON(), RESTORE_MAX_ICON()],
            )
          : null,
        closable
          ? actionButton("close", t("ig.close"), close, [CLOSE_ICON()])
          : null,
      ]),
    ],
  );

  const root = h(
    "div",
    {
      class: mergeClass("ig-winbox", cls),
      role: "dialog",
      "aria-modal": "false",
      "aria-labelledby": title ? titleId : undefined,
      tabindex: "-1",
      hidden: true,
      style: (): Record<string, string> => {
        const r = rect();
        return {
          left: `${r.x}px`,
          top: `${r.y}px`,
          width: `${r.w}px`,
          height: `${r.h}px`,
        };
      },
      onpointerdown: onRootPointerDown,
      onfocusin: bringToFront,
    },
    [
      header,
      h(
        "div",
        { class: "ig-winbox-body" },
        flattenChildren(kids),
      ),
      footer ? h("div", { class: "ig-winbox-footer" }, footer) : null,
      ...(resizable
        ? DIRECTIONS.map((dir) =>
            h("div", {
              class: `ig-winbox-resize ig-winbox-resize--${dir}`,
              "aria-hidden": "true",
              onpointerdown: (event: PointerEvent) => startResize(event, dir),
            }),
          )
        : []),
    ],
  ) as HTMLElement;

  document.body.appendChild(root);
  raise(root);

  /* ---------------------------------------------------- reactions/open -- */

  const stopState = effect(() => {
    root.dataset.state = minimized()
      ? "minimized"
      : maximized()
        ? "maximized"
        : "normal";
  });

  let wasOpen = false;
  const stopOpen = effect(() => {
    const visible = isOpen();
    root.hidden = !visible;
    if (visible) {
      bringToFront();
      if (!wasOpen) animateIn(root, "popup");
    } else if (wasOpen) {
      stopDrag();
      stopResize();
      if (minimized()) {
        minimized(false);
        onMinimizeChange?.(false);
      }
    }
    wasOpen = visible;
  });

  const stopFocused = effect(() => {
    const wanted = readProp(focused);
    if (!wanted || !isOpen()) return;
    untrack(() => {
      if (minimized()) {
        minimized(false);
        onMinimizeChange?.(false);
      }
      bringToFront();
    });
  });

  const onViewportResize = (): void => {
    viewportWidth(window.innerWidth);
    viewportHeight(window.innerHeight);
  };
  window.addEventListener("resize", onViewportResize);

  const onWindowBlur = (): void => {
    stopDrag();
    stopResize();
  };
  window.addEventListener("blur", onWindowBlur);

  const onWindowKeyDown = (event: KeyboardEvent): void => {
    if (
      !closeOnEscape ||
      !isOpen() ||
      event.key !== "Escape" ||
      event.defaultPrevented
    ) {
      return;
    }
    // Claim the key so other windows (or dialogs) don't close as well.
    event.preventDefault();
    event.stopPropagation();
    close();
  };
  root.addEventListener("keydown", onWindowKeyDown);

  /* ----------------------------------------------------------- cleanup -- */

  const placeholder = h("span", {
    class: "ig-winbox-root",
    hidden: true,
  }) as Element;

  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("keydown", onWindowKeyDown);
    window.removeEventListener("resize", onViewportResize);
    window.removeEventListener("blur", onWindowBlur);
    stopDrag();
    stopResize();
    stopState();
    stopOpen();
    stopFocused();
    const index = windowStack.indexOf(root);
    if (index >= 0) windowStack.splice(index, 1);
    unmount(root);
  };
  onCleanup(placeholder,
    cleanup,
  );

  return placeholder;
}
