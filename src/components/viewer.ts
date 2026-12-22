import { computed, effect, h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn } from "../core/cn.ts";
import { clamp } from "../core/math.ts";
import { propGetter, readProp } from "../core/props.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";
import { createDismissLayer } from "../primitives/dismissable.ts";
import { createFocusTrap } from "../primitives/focus-trap.ts";
import { onCleanup } from "../primitives/dom.ts";
import { createPortal } from "../primitives/portal.ts";
import { Icon } from "./icon.ts";

export interface ViewerImage {
  src: string;
  alt?: string;
  caption?: string;
}

export interface ViewerProps {
  /** Image list; each entry is a src string or `{ src, alt?, caption? }`. */
  images: PropValue<(string | ViewerImage)[]>;
  /** Reactive open state, typically a SigPro signal: `open: isOpen`. */
  open: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  /** Reactive index of the shown image (controlled). */
  index?: PropValue<number>;
  onIndexChange?: (index: number) => void;
  class?: PropValue<string>;
}

const MAX_ZOOM = 8;
const MIN_ZOOM = 1;
/** Horizontal distance (px) that triggers swipe navigation on touch. */
const SWIPE_THRESHOLD = 50;

const mod = (n: number, len: number): number => ((n % len) + len) % len;

const normalizeImage = (image: string | ViewerImage): ViewerImage =>
  typeof image === "string" ? { src: image } : image;

/**
 * Viewer — image lightbox: prev/next navigation (arrows, swipe), counter,
 * captions, wheel / pinch / double-click zoom, drag-to-pan, 90° rotation and
 * download. Portals to `<body>` while open, traps focus and locks scroll.
 *
 *   const open = signal(false);
 *   Viewer({ images: ["/a.jpg", "/b.jpg"], open, onOpenChange: (v) => open(v) })
 */
export function Viewer(props: ViewerProps): Element {
  const { open, onOpenChange, index, onIndexChange } = props;

  const openState = useStateValue<boolean>(open, false, onOpenChange);
  const idxState = useStateValue<number>(index, 0, onIndexChange);

  const zoom = signal(MIN_ZOOM);
  const rot = signal(0);
  const panX = signal(0);
  const panY = signal(0);

  const imagesGetter = propGetter<(string | ViewerImage)[]>(props.images, []);
  const imagesOf = (): ViewerImage[] => imagesGetter().map(normalizeImage);
  const currentOf = (): ViewerImage | undefined => {
    const list = imagesOf();
    return list.length ? list[mod(idxState.read(), list.length)] : undefined;
  };

  const transform = computed(
    () =>
      `translate(${panX()}px,${panY()}px) scale(${zoom()}) rotate(${rot() * 90}deg)`,
  );

  const close = (): void => openState.write(false);

  const setZoom = (value: number): void => {
    const v = clamp(value, MIN_ZOOM, MAX_ZOOM);
    zoom(v);
    if (v === MIN_ZOOM) {
      panX(0);
      panY(0);
    }
  };

  const resetView = (): void => {
    zoom(MIN_ZOOM);
    rot(0);
    panX(0);
    panY(0);
  };

  const go = (delta: number): void => {
    const len = imagesOf().length;
    if (len) idxState.write(mod(idxState.read() + delta, len));
  };

  const downloadCurrent = (): void => {
    const image = currentOf();
    if (!image?.src) return;
    const a = h("a", {
      href: image.src,
      download: image.alt || image.src.split("/").pop() || "image",
    }) as HTMLAnchorElement;
    a.click();
  };

  // On every index change: reset the view transform and preload neighbours.
  const stopIndexEffect = effect(() => {
    const list = imagesOf();
    const i = list.length ? mod(idxState.read(), list.length) : 0;
    resetView();
    for (const delta of [1, -1]) {
      const neighbour = list[mod(i + delta, list.length)];
      if (neighbour?.src) {
        const img = new Image();
        img.src = neighbour.src;
      }
    }
  });

  const root = h("div", { class: "sp-viewer-root" }) as HTMLElement;
  let activePanel: HTMLElement | null = null;

  const buildContent = (): HTMLElement => {
    const imgEl = h("img", {
      class: "sp-viewer-img",
      src: () => currentOf()?.src ?? "",
      alt: () => currentOf()?.alt ?? "",
      draggable: "false",
      style: () => `transform:${transform()};`,
    }) as HTMLImageElement;

    const captionEl = h("div", { class: "sp-viewer-caption" }) as HTMLElement;
    const counterEl = h("div", { class: "sp-viewer-counter" }) as HTMLElement;

    const iconButton = (
      name: string,
      label: () => string,
      onClick: () => void,
      extraClass = "",
    ): Element =>
      h(
        "button",
        {
          type: "button",
          class: cn("sp-viewer-btn", extraClass),
          "aria-label": label,
          onclick: onClick,
        },
        Icon({ name, size: 18 }),
      );

    // --- Wheel / double-click zoom (needs non-passive wheel listener). ---
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      setZoom(zoom() * (e.deltaY < 0 ? 1.2 : 1 / 1.2));
    };
    const onDblClick = (): void => {
      if (zoom() === MIN_ZOOM) setZoom(2);
      else resetView();
    };
    imgEl.addEventListener("wheel", onWheel, { passive: false });
    imgEl.addEventListener("dblclick", onDblClick);

    // --- Pointer gestures: pan when zoomed, swipe to navigate, pinch zoom. ---
    const pointers = new Map<number, { x: number; y: number }>();
    let panStart: { x: number; y: number; px: number; py: number } | null = null;
    let swipeStart: { x: number; y: number } | null = null;
    let pinchStart = 0;
    let pinchZoomStart = MIN_ZOOM;

    const distance = (): number => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };

    const onPointerDown = (e: PointerEvent): void => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        if (zoom() > MIN_ZOOM) {
          panStart = { x: e.clientX, y: e.clientY, px: panX(), py: panY() };
        } else {
          swipeStart = { x: e.clientX, y: e.clientY };
        }
        imgEl.setPointerCapture?.(e.pointerId);
      } else if (pointers.size === 2) {
        panStart = null;
        swipeStart = null;
        pinchStart = distance();
        pinchZoomStart = zoom();
      }
    };

    const onPointerMove = (e: PointerEvent): void => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && pinchStart > 0) {
        const d = distance();
        if (d > 0) setZoom(pinchZoomStart * (d / pinchStart));
      } else if (panStart) {
        panX(panStart.px + e.clientX - panStart.x);
        panY(panStart.py + e.clientY - panStart.y);
      }
    };

    const onPointerUp = (e: PointerEvent): void => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStart = 0;
      if (pointers.size > 0) return;
      const start = swipeStart;
      swipeStart = null;
      panStart = null;
      if (!start) return;
      const dx = e.clientX - start.x;
      if (Math.abs(dx) >= SWIPE_THRESHOLD) go(dx < 0 ? 1 : -1);
    };

    imgEl.addEventListener("pointerdown", onPointerDown);
    imgEl.addEventListener("pointermove", onPointerMove);
    imgEl.addEventListener("pointerup", onPointerUp);
    imgEl.addEventListener("pointercancel", onPointerUp);

    const teardownImage = (): void => {
      imgEl.removeEventListener("wheel", onWheel);
      imgEl.removeEventListener("dblclick", onDblClick);
      imgEl.removeEventListener("pointerdown", onPointerDown);
      imgEl.removeEventListener("pointermove", onPointerMove);
      imgEl.removeEventListener("pointerup", onPointerUp);
      imgEl.removeEventListener("pointercancel", onPointerUp);
    };

    const toolbar = h(
      "div",
      { class: "sp-viewer-toolbar" },
      [
        iconButton("zoom-out", () => t("sp.zoomOut")(), () => setZoom(zoom() / 1.5)),
        iconButton("zoom-in", () => t("sp.zoomIn")(), () => setZoom(zoom() * 1.5)),
        iconButton("maximize", () => t("sp.resetZoom")(), resetView),
        iconButton("rotate-cw", () => t("sp.rotate")(), () => rot(rot() + 1)),
        iconButton("download", () => t("sp.download")(), downloadCurrent),
        iconButton("x", () => t("sp.close")(), close),
      ],
    );

    const prevBtn = iconButton(
      "chevron-left",
      () => t("sp.previous")(),
      () => go(-1),
      "sp-viewer-nav--prev",
    );
    const nextBtn = iconButton(
      "chevron-right",
      () => t("sp.next")(),
      () => go(1),
      "sp-viewer-nav--next",
    );

    // Counter + caption are driven reactively from the current index.
    effect(() => {
      const list = imagesOf();
      const image = currentOf();
      counterEl.textContent = list.length
        ? `${mod(idxState.read(), list.length) + 1} / ${list.length}`
        : "";
      captionEl.textContent = image?.caption ?? "";
      captionEl.style.display = image?.caption ? "" : "none";
    });

    const onKeydown = (e: KeyboardEvent): void => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") setZoom(zoom() * 1.5);
      else if (e.key === "-" || e.key === "_") setZoom(zoom() / 1.5);
      else if (e.key === "0") resetView();
      else return;
      e.preventDefault();
    };

    const panel = h(
      "div",
      {
        class: cn("sp-viewer", readProp(props.class)),
        role: "dialog",
        "aria-modal": "true",
        "aria-label": () => t("sp.image")(),
        tabindex: "-1",
        onkeydown: onKeydown,
      },
      [
        h("div", {
          class: "sp-viewer-backdrop",
          onclick: close,
        }),
        imgEl,
        prevBtn,
        nextBtn,
        toolbar,
        counterEl,
        captionEl,
      ],
    ) as HTMLElement;

    activePanel = panel;
    return panel;
  };

  const disposePortal = createPortal({
    open: () => openState.read(),
    exit: "overlay",
    content: buildContent,
    onOpen: () => {
      const panel = activePanel!;
      // Lock scroll without the layout jump caused by the scrollbar vanishing.
      const body = document.body;
      const previousOverflow = body.style.overflow;
      const previousPaddingRight = body.style.paddingRight;
      const scrollbar = window.innerWidth - document.documentElement.clientWidth;
      body.style.overflow = "hidden";
      if (scrollbar > 0) {
        const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${current + scrollbar}px`;
      }

      const trap = createFocusTrap(panel, { initialFocus: () => panel });
      trap.activate();

      const dismiss = createDismissLayer({
        el: panel,
        onOutside: close,
        onEscape: close,
      });

      return () => {
        dismiss();
        trap.deactivate();
        body.style.overflow = previousOverflow;
        body.style.paddingRight = previousPaddingRight;
      };
    },
  });

  onCleanup(root, disposePortal, stopIndexEffect);
  return root;
}