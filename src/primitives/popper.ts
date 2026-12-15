export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";

export interface PopperOptions {
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  padding?: number;
  /** Match the floating element's width to the anchor's width. */
  matchWidth?: boolean;
  /** Flip to the opposite side when there is not enough room. */
  flip?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Positions `floating` next to `anchor` using fixed coordinates.
 * Recomputes on scroll (any container), resize and visual viewport changes.
 * Returns a disposer that removes all listeners.
 */
export function createPopper(
  anchor: HTMLElement,
  floating: HTMLElement,
  options: PopperOptions = {},
): () => void {
  const {
    side = "bottom",
    align = "center",
    sideOffset = 6,
    alignOffset = 0,
    padding = 8,
    matchWidth = false,
    flip = true,
  } = options;

  const update = () => {
    if (!anchor.isConnected || !floating.isConnected) return;
    const a = anchor.getBoundingClientRect();

    // Measure while already positioned: a block-level popup (e.g. <ul>) would
    // otherwise report the full body width and end up clamped to the left.
    floating.style.position = "fixed";
    const prevWidth = floating.style.width;
    if (matchWidth) floating.style.width = `${a.width}px`;
    else floating.style.width = "max-content";
    const fw = floating.offsetWidth;
    const fh = floating.offsetHeight;
    if (!matchWidth) floating.style.width = prevWidth;

    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    let s = side;
    if (flip) {
      if (
        s === "bottom" &&
        a.bottom + sideOffset + fh > vh &&
        a.top - sideOffset - fh > 0
      ) {
        s = "top";
      } else if (
        s === "top" &&
        a.top - sideOffset - fh < 0 &&
        a.bottom + sideOffset + fh < vh
      ) {
        s = "bottom";
      } else if (
        s === "right" &&
        a.right + sideOffset + fw > vw &&
        a.left - sideOffset - fw > 0
      ) {
        s = "left";
      } else if (
        s === "left" &&
        a.left - sideOffset - fw < 0 &&
        a.right + sideOffset + fw < vw
      ) {
        s = "right";
      }
    }

    let x = 0;
    let y = 0;
    if (s === "bottom" || s === "top") {
      y = s === "bottom" ? a.bottom + sideOffset : a.top - fh - sideOffset;
      if (align === "start") x = a.left + alignOffset;
      else if (align === "end") x = a.right - fw - alignOffset;
      else x = a.left + (a.width - fw) / 2;
    } else {
      x = s === "right" ? a.right + sideOffset : a.left - fw - sideOffset;
      if (align === "start") y = a.top + alignOffset;
      else if (align === "end") y = a.bottom - fh - alignOffset;
      else y = a.top + (a.height - fh) / 2;
    }

    x = clamp(x, padding, vw - fw - padding);
    y = clamp(y, padding, vh - fh - padding);

    floating.dataset.side = s;
    floating.style.left = `${x}px`;
    floating.style.top = `${y}px`;
    if (matchWidth) floating.style.width = `${a.width}px`;
  };

  let raf = 0;
  const schedule = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(update);
  };

  document.addEventListener("scroll", schedule, true);
  window.addEventListener("resize", schedule);
  window.visualViewport?.addEventListener("resize", schedule);
  window.visualViewport?.addEventListener("scroll", schedule);
  update();
  requestAnimationFrame(update);
  setTimeout(update, 60);

  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("scroll", schedule, true);
    window.removeEventListener("resize", schedule);
    window.visualViewport?.removeEventListener("resize", schedule);
    window.visualViewport?.removeEventListener("scroll", schedule);
  };
}

/** Positions `floating` at viewport coordinates (context menus). Call once. */
export function positionAtPoint(
  floating: HTMLElement,
  x: number,
  y: number,
  padding = 8,
): void {
  // Measure as a fixed, intrinsic-width box (a block element would report the
  // whole body width before positioning and end up clamped to the left).
  floating.style.position = "fixed";
  const prevWidth = floating.style.width;
  floating.style.width = "max-content";
  const fw = floating.offsetWidth;
  const fh = floating.offsetHeight;
  floating.style.width = prevWidth;
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;

  let px = x + fw + padding > vw ? x - fw : x;
  let py = y + fh + padding > vh ? y - fh : y;
  px = clamp(px, padding, vw - fw - padding);
  py = clamp(py, padding, vh - fh - padding);

  floating.style.position = "fixed";
  floating.dataset.side = "bottom";
  floating.style.left = `${px}px`;
  floating.style.top = `${py}px`;
}
