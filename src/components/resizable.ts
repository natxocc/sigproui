import { h, signal } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";

export interface ResizableProps {
  first: Child;
  second: Child;
  /** Layout axis. Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  /** Initial size of the first panel as a percentage (default 50). */
  defaultSize?: number;
  min?: number;
  max?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Resizable — two-pane split with a draggable, keyboard-accessible separator.
 * Arrow keys move it (Shift = larger steps).
 */
export function Resizable(props: ResizableProps): Element {
  const {
    first,
    second,
    orientation = "horizontal",
    defaultSize = 50,
    min = 15,
    max = 85,
    class: cls,
    ...rest
  } = props;

  const size = signal(defaultSize);
  const clamp = (v: number): number => Math.min(max, Math.max(min, v));

  const firstPanel = h(
    "div",
    {
      class: "ig-resizable-panel ig-resizable-panel--first",
      style: (): Record<string, string> => ({ flexBasis: `${size()}%` }),
    },
    first,
  );

  const handle = h("div", {
    class: "ig-resizable-handle",
    role: "separator",
    "aria-orientation": orientation === "horizontal" ? "vertical" : "horizontal",
    "aria-valuenow": () => Math.round(size()),
    "aria-valuemin": min,
    "aria-valuemax": max,
    tabindex: "0",
    onpointerdown: (e: PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onpointermove: (e: PointerEvent) => {
      const handleEl = e.currentTarget as HTMLElement;
      if (!handleEl.hasPointerCapture(e.pointerId)) return;
      const rect = root.getBoundingClientRect();
      const ratio =
        orientation === "horizontal"
          ? (e.clientX - rect.left) / rect.width
          : (e.clientY - rect.top) / rect.height;
      size(clamp(ratio * 100));
    },
    onpointerup: (e: PointerEvent) => {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    },
    onkeydown: (e: KeyboardEvent) => {
      const step = e.shiftKey ? 10 : 2;
      const back =
        orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
      const forward =
        orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
      if (e.key === back) {
        e.preventDefault();
        size(clamp(size() - step));
      } else if (e.key === forward) {
        e.preventDefault();
        size(clamp(size() + step));
      }
    },
  });

  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass(
        cn("ig-resizable", orientation === "vertical" && "ig-resizable--vertical"),
        cls,
      ),
    },
    [firstPanel, handle, h("div", { class: "ig-resizable-panel" }, second)],
  ) as HTMLElement;

  return root;
}
