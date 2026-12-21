import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";

export interface DockItem {
  label: string;
  icon?: Child;
  href?: string;
  disabled?: boolean;
  badge?: Child;
  color?: string;
  class?: PropValue<string>;
  onSelect?: () => void;
}

export interface DockProps {
  items: DockItem[];
  /** Anchor side. When set, the dock is positioned (absolute by default). */
  side?: "top" | "bottom" | "left" | "right";
  /** Fixed to viewport (does not move with scroll). Only used with side. Default false. */
  fixed?: boolean;
  /** Distance from the anchored edge. Default "1rem". */
  offset?: string;
  orientation?: "horizontal" | "vertical";
  /** Resting icon size in px. Default 48. */
  baseSize?: number;
  /** Max icon size in px under pointer. Default 72. */
  maxSize?: number;
  /** Falloff distance in px. Default baseSize * 3. */
  range?: number;
  disabled?: boolean;
  /** Enable magnification. Default true. */
  magnify?: boolean;
  class?: PropValue<string>;
  onSelect?: (item: DockItem, index: number) => void;
  [key: string]: unknown;
}

function falloff(distance: number, range: number): number {
  if (range <= 0) return 0;
  const d = Math.abs(distance);
  if (d >= range) return 0;
  return (1 + Math.cos((Math.PI * d) / range)) / 2;
}

/** Dock — macOS-style launcher row with pointer magnification. */
export function Dock(props: DockProps): Element {
  const {
    items,
    side,
    fixed = false,
    offset,
    orientation,
    baseSize = 48,
    maxSize = 72,
    range,
    disabled = false,
    magnify = true,
    class: cls,
    onSelect,
    ...rest
  } = props;

  const resolvedOrientation = orientation ?? (side === "left" || side === "right" ? "vertical" : "horizontal");
  const vertical = resolvedOrientation === "vertical";
  const R = range ?? baseSize * 3;
  const itemEls: HTMLElement[] = [];
  let pointerPos: number | null = null;
  let raf = 0;
  let touchStart: { x: number; y: number } | null = null;
  let touchSlid = false;

  const reduced = () =>
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  let restCenters: number[] = [];
  let enteredAt = 0;

  function measureRestCenters() {
    const rootRect = root.getBoundingClientRect();
    restCenters = itemEls.map((el) => {
      if (!el) return 0;
      const wrap = el.querySelector<HTMLElement>(".sp-dock-icon-wrap");
      if (!wrap) return 0;
      // use the item's slot position; when at rest margins are 0
      const r = el.getBoundingClientRect();
      return vertical ? r.top - rootRect.top + r.height / 2 : r.left - rootRect.left + r.width / 2;
    });
  }

  function layout() {
    raf = 0;
    if (!itemEls.length) return;
    if (pointerPos == null) measureRestCenters();
    const centers = restCenters.length === itemEls.length ? restCenters : itemEls.map(() => 0);
    const active = !disabled && magnify && pointerPos != null && !reduced();

    for (let i = 0; i < itemEls.length; i++) {
      const el = itemEls[i];
      if (!el) continue;
      const wrap = el.querySelector<HTMLElement>(".sp-dock-icon-wrap");
      if (!wrap) continue;
      const center = centers[i] ?? 0;
      const t = active ? falloff(pointerPos! - center, R) : 0;
      const scale = 1 + ((maxSize / baseSize) - 1) * t;
      const extra = (scale - 1) * baseSize;
      wrap.style.transform = scale === 1 ? "" : `scale(${scale.toFixed(3)})`;
      if (vertical) {
        wrap.style.marginTop = extra ? `${(extra / 2).toFixed(1)}px` : "";
        wrap.style.marginBottom = extra ? `${(extra / 2).toFixed(1)}px` : "";
        wrap.style.marginLeft = "";
        wrap.style.marginRight = "";
      } else {
        wrap.style.marginLeft = extra ? `${(extra / 2).toFixed(1)}px` : "";
        wrap.style.marginRight = extra ? `${(extra / 2).toFixed(1)}px` : "";
        wrap.style.marginTop = "";
        wrap.style.marginBottom = "";
      }
      el.style.zIndex = t > 0.01 ? String(10 + Math.round(t * 10)) : "";
    }
  }

  function schedule() {
    if (!raf && typeof requestAnimationFrame !== "undefined") raf = requestAnimationFrame(layout);
  }

  function setPointerFromEvent(e: PointerEvent) {
    const rect = root.getBoundingClientRect();
    const entering = pointerPos == null;
    if (entering) {
      measureRestCenters();
      enteredAt = typeof performance !== "undefined" ? performance.now() : Date.now();
    }
    pointerPos = vertical ? e.clientY - rect.top : e.clientX - rect.left;
    // On enter keep the CSS transition so magnification grows smoothly.
    // After the entry window, disable transitions for responsive tracking.
    const justEntered = (typeof performance !== "undefined" ? performance.now() : Date.now()) - enteredAt < 140;
    for (const el of itemEls) {
      const wrap = el?.querySelector<HTMLElement>(".sp-dock-icon-wrap");
      if (wrap) wrap.style.transition = entering || justEntered ? "" : "transform 0s, margin 0s";
    }
    schedule();
  }

  function reset() {
    pointerPos = null;
    touchStart = null;
    touchSlid = false;
    for (const el of itemEls) {
      const wrap = el?.querySelector<HTMLElement>(".sp-dock-icon-wrap");
      if (wrap) wrap.style.transition = "transform 0.18s cubic-bezier(.2,.8,.2,1), margin 0.18s cubic-bezier(.2,.8,.2,1)";
    }
    schedule();
  }

  function onPointerDown(e: PointerEvent) {
    if (e.pointerType === "mouse") return;
    touchStart = { x: e.clientX, y: e.clientY };
    touchSlid = false;
  }
  function onPointerMove(e: PointerEvent) {
    if (disabled || !magnify) return;
    if (e.pointerType === "mouse") {
      setPointerFromEvent(e);
      return;
    }
    if (touchStart) {
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      const along = vertical ? Math.abs(dy) : Math.abs(dx);
      if (along > 8) touchSlid = true;
    }
    if (touchSlid) setPointerFromEvent(e);
  }

  function moveFocus(current: number, dir: 1 | -1) {
    const indices = items.map((_, i) => i).filter((i) => !items[i]?.disabled && !disabled);
    if (indices.length === 0) return;
    const pos = indices.indexOf(current);
    const next = pos === -1 ? indices[0] : indices[(pos + dir + indices.length) % indices.length];
    if (next == null) return;
    itemEls[next]?.focus();
  }

  function select(item: DockItem, index: number) {
    if (disabled || item.disabled) return;
    item.onSelect?.();
    onSelect?.(item, index);
  }

  const floating = !!side;
  const restStyle = (rest as any).style as string | undefined;
  const floatingStyle = floating ? `--sp-dock-offset:${offset ?? "1rem"}${restStyle ? ";" + restStyle : ""}` : restStyle;

  const root = h(
    "div",
    {
      ...rest,
      role: "toolbar",
      "aria-label": (rest as any)["aria-label"] ?? t("sp.dock"),
      "aria-orientation": vertical ? "vertical" : "horizontal",
      class: mergeClass(
        [
          "sp-dock",
          vertical ? "sp-dock--vertical" : "",
          disabled ? "sp-dock--disabled" : "",
          floating ? "sp-dock--floating" : "",
          floating ? (fixed ? "sp-dock--fixed" : "sp-dock--absolute") : "",
          floating && side ? `sp-dock--${side}` : "",
        ].filter(Boolean).join(" "),
        cls,
      ),
      style: floatingStyle,
      onpointerdown: onPointerDown,
      onpointermove: onPointerMove,
      onpointerleave: reset,
      onpointerup: reset,
      onpointercancel: reset,
    },
    items.map((item, index) => {
      const isLink = !!item.href;
      const tag = isLink ? "a" : "button";
      const el = h(
        tag,
        {
          type: isLink ? undefined : "button",
          href: item.href,
          class: mergeClass("sp-dock-item", item.class),
          style: item.color ? `color:${item.color}` : undefined,
          disabled: !isLink ? (disabled || item.disabled) : undefined,
          "aria-disabled": isLink && (disabled || item.disabled) ? "true" : undefined,
          "aria-label": item.badge != null ? `${item.label}, ${String(item.badge)}` : item.label,
          title: item.label,
          tabindex: index === 0 ? 0 : -1,
          onclick: (e: MouseEvent) => {
            if (disabled || item.disabled) { e.preventDefault(); return; }
            if (touchSlid) { e.preventDefault(); return; }
            select(item, index);
          },
          onkeydown: (e: KeyboardEvent) => {
            const prevKey = vertical ? "ArrowUp" : "ArrowLeft";
            const nextKey = vertical ? "ArrowDown" : "ArrowRight";
            if (e.key === prevKey) { e.preventDefault(); moveFocus(index, -1); }
            else if (e.key === nextKey) { e.preventDefault(); moveFocus(index, 1); }
            else if (e.key === "Home") { e.preventDefault(); const first = items.findIndex((it) => !it.disabled); if (first >= 0) itemEls[first]?.focus(); }
            else if (e.key === "End") { e.preventDefault(); for (let i = items.length - 1; i >= 0; i--) { if (!items[i]?.disabled) { itemEls[i]?.focus(); break; } } }
            else if (e.key === "Enter" || e.key === " ") {
              if (isLink) return;
              e.preventDefault();
              select(item, index);
            }
          },
          onfocus: () => { for (let i = 0; i < itemEls.length; i++) itemEls[i]?.setAttribute("tabindex", i === index ? "0" : "-1"); },
        },
        h(
          "span",
          {
            class: "sp-dock-icon-wrap",
            style: `width:${baseSize}px;height:${baseSize}px;`,
          },
          [
            h(
              "span",
              { class: "sp-dock-icon", "aria-hidden": "true" },
              item.icon ?? item.label.slice(0, 1),
            ),
            item.badge != null ? h("span", { class: "sp-dock-badge", "aria-hidden": "true" }, item.badge) : null,
          ],
        ),
      ) as HTMLElement;
      itemEls[index] = el;
      return el;
    }),
  ) as Element;

  queueMicrotask(() => schedule());
  return root;
}
