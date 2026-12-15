interface Layer {
  el: HTMLElement;
  onOutside?: (e?: PointerEvent) => void;
  onEscape?: () => void;
  escape: boolean;
}

const layers: Layer[] = [];
let bound = false;

function top(): Layer | undefined {
  return layers[layers.length - 1];
}

function onPointerDown(e: PointerEvent) {
  const layer = top();
  if (!layer) return;
  const target = e.target;
  if (target instanceof Node && layer.el.contains(target)) return;
  layer.onOutside?.(e);
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key !== "Escape") return;
  const layer = top();
  if (!layer || !layer.escape) return;
  e.stopPropagation();
  layer.onEscape?.();
}

function bind() {
  if (bound) return;
  bound = true;
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
}

function unbind() {
  if (!bound || layers.length > 0) return;
  bound = false;
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("keydown", onKeyDown, true);
}

export interface DismissLayerOptions {
  /** Element considered "inside" the layer (clicks on it don't dismiss). */
  el: HTMLElement;
  onOutside?: (e?: PointerEvent) => void;
  onEscape?: () => void;
  /** Close on Escape (default true). */
  escape?: boolean;
}

/**
 * Registers a dismissible layer (popover, menu, dialog...). Only the topmost
 * layer reacts to outside pointerdown / Escape, so nested overlays close in
 * order. Returns a disposer.
 */
export function createDismissLayer(options: DismissLayerOptions): () => void {
  const layer: Layer = {
    el: options.el,
    onOutside: options.onOutside,
    onEscape: options.onEscape,
    escape: options.escape !== false,
  };
  layers.push(layer);
  bind();

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    const i = layers.indexOf(layer);
    if (i >= 0) layers.splice(i, 1);
    unbind();
  };
}

/**
 * Guards popup triggers against re-opening during the click that follows an
 * outside-pointerdown dismissal (pointerdown closes, click would toggle again).
 */
export interface DismissGuard {
  mark(): void;
  recent(): boolean;
}

export function createDismissGuard(): DismissGuard {
  let at = 0;
  return {
    mark(): void {
      at = Date.now();
    },
    recent(): boolean {
      return Date.now() - at < 250;
    },
  };
}
