import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { prefersReducedMotion } from "../primitives/animation.ts";

export type ToastVariant = "default" | "success" | "destructive";

export interface ToastAction {
  label: Child;
  /** Runs before the toast is dismissed. */
  onClick?: () => void;
}

export interface ToastOptions {
  title?: Child;
  description?: Child;
  variant?: ToastVariant;
  /** Optional action button, e.g. Undo. */
  action?: ToastAction;
  /** Auto-dismiss delay in ms; 0 keeps it until dismissed. Default 4000. */
  duration?: number;
}

interface ToastRecord extends ToastOptions {
  id: number;
  /** Playing the exit animation; removed from the list after a short delay. */
  leaving?: boolean;
}

const toasts = signal<ToastRecord[]>([]);
let nextId = 0;

/**
 * toast() — imperative API usable from anywhere.
 *
 *   toast({ title: "Guardado", variant: "success" })
 *   toast("Enlace copiado")
 */
export function toast(options: ToastOptions | string): number {
  const opts = typeof options === "string" ? { title: options } : options;
  const id = ++nextId;
  const record: ToastRecord = { id, ...opts };
  toasts([...toasts(), record]);

  const duration = opts.duration ?? 4000;
  if (duration > 0) setTimeout(() => dismissToast(id), duration);
  return id;
}

const REMOVE_DELAY = 240;

export function dismissToast(id: number): void {
  const list = toasts();
  const target = list.find((t) => t.id === id);
  if (!target || target.leaving) return;

  if (prefersReducedMotion()) {
    toasts(list.filter((t) => t.id !== id));
    return;
  }

  // Mark it as leaving so the renderer can play the shared exit animation,
  // then drop it once the animation is over.
  toasts(list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => {
    toasts(toasts().filter((t) => t.id !== id));
  }, REMOVE_DELAY);
}

export interface ToasterProps {
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  class?: PropValue<string>;
}

/** Toaster — mount once; renders active toasts. */
export function Toaster(props: ToasterProps = {}): Element {
  const { position = "bottom-right", class: cls } = props;
  const expanded = signal(false);
  const isTop = position.startsWith("top");

  // Newest toast is the visible one: last in the DOM for bottom positions and
  // first for top positions.
  const ordered = (): ToastRecord[] => {
    const list = toasts();
    return isTop ? [...list].reverse() : list;
  };

  return h(
    "div",
    {
      class: mergeClass(cn("sp-toaster", `sp-toaster--${position}`), cls),
      "aria-live": "polite",
      "aria-atomic": "false",
      "data-expanded": () => (expanded() ? "true" : "false"),
      onpointerover: (e: PointerEvent) => {
        const root = e.currentTarget as HTMLElement;
        const from = e.relatedTarget;
        if (!(from instanceof Node) || !root.contains(from)) expanded(true);
      },
      onpointerout: (e: PointerEvent) => {
        const root = e.currentTarget as HTMLElement;
        const to = e.relatedTarget;
        if (!(to instanceof Node) || !root.contains(to)) expanded(false);
      },
      onfocusin: () => expanded(true),
      onfocusout: (e: FocusEvent) => {
        const root = e.currentTarget as HTMLElement;
        const next = e.relatedTarget;
        if (!(next instanceof Node) || !root.contains(next)) expanded(false);
      },
    },
    () => {
      const list = ordered();
      const total = list.length;

      return list.map((t, index) => {
        const depth = isTop ? index : total - 1 - index;

        return h(
          "div",
          {
            class: cn(
              "sp-toast",
              t.variant && t.variant !== "default"
                ? `sp-toast--${t.variant}`
                : undefined,
              t.leaving && "sp-anim sp-anim-toast sp-anim-out",
            ),
            role: "status",
            "data-toast-id": String(t.id),
            "data-front": depth === 0 ? "true" : undefined,
            style: `--sp-toast-depth:${depth};z-index:${100 - depth}`,
          },
          [
            h("div", { class: "sp-toast-body" }, [
              t.title ? h("div", { class: "sp-toast-title" }, t.title) : null,
              t.description
                ? h("div", { class: "sp-toast-description" }, t.description)
                : null,
            ]),
            t.action
              ? h(
                  "button",
                  {
                    type: "button",
                    class: "sp-toast-action",
                    onclick: () => {
                      t.action?.onClick?.();
                      dismissToast(t.id);
                    },
                  },
                  t.action.label,
                )
              : null,
            h(
              "button",
              {
                type: "button",
                class: "sp-toast-close",
                "aria-label": "Cerrar notificación",
                onclick: () => dismissToast(t.id),
              },
              "×",
            ),
          ],
        );
      });
    },
  );
}
