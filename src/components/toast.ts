import { effect, h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { prefersReducedMotion } from "../primitives/animation.ts";
import type { AlertStyle } from "./alert.ts";

export type ToastVariant = "default" | "info" | "success" | "warning" | "error";

/**
 * Visual treatment of the colored variants — same vocabulary as Alert:
 * "soft" tints the background, "outline" strengthens the colored border.
 * Omitted = the default style (a light tinted background, like Alert).
 */
export type ToastStyle = AlertStyle;

export interface ToastAction {
  label: Child;
  /** Runs before the toast is dismissed. */
  onClick?: () => void;
}

export interface ToastOptions {
  title?: Child;
  description?: Child;
  variant?: ToastVariant;
  /**
   * Background treatment like Alert: "soft" tints the background with the
   * variant color, "outline" keeps the popover background and a full-color
   * border. Colored variants already get Alert's light tint by default.
   */
  style?: ToastStyle;
  /** Optional action button, e.g. Undo. */
  action?: ToastAction;
  /** Auto-dismiss delay in ms. Default 4000. Ignored when persistent. */
  duration?: number;
  /** Keeps the toast visible until the user closes it. */
  persistent?: boolean;
}

interface ToastRecord extends ToastOptions {
  id: number;
  /** Timestamp so the progress bar keeps its position across re-renders. */
  createdAt: number;
  /** Resolved auto-dismiss delay; 0 means persistent. */
  timeout: number;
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
  const duration = opts.persistent ? 0 : (opts.duration ?? 4000);
  const id = ++nextId;
  const record: ToastRecord = {
    ...opts,
    id,
    createdAt: Date.now(),
    timeout: duration,
  };
  toasts([...toasts(), record]);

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

export type ToasterPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface ToasterProps {
  position?: PropValue<ToasterPosition>;
  /** Default background style for toasts that don't set their own `style`. */
  style?: PropValue<ToastStyle>;
  class?: PropValue<string>;
}

function toastNode(t: ToastRecord, style?: ToastStyle): HTMLElement {
  return h(
    "div",
    {
      class: cn(
        "sp-toast",
        t.variant && t.variant !== "default"
          ? `sp-toast--${t.variant}`
          : undefined,
        style ? `sp-toast--${style}` : undefined,
      ),
      role: "status",
      "data-toast-id": String(t.id),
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
      t.timeout > 0
        ? h(
            "div",
            { class: "sp-toast-progress", "aria-hidden": "true" },
            h("span", {
              class: "sp-toast-progress-bar",
              style: `--sp-toast-duration:${t.timeout}ms;--sp-toast-delay:${-Math.max(0, Date.now() - t.createdAt)}ms`,
            }),
          )
        : null,
    ],
  ) as HTMLElement;
}

/**
 * Toaster — mount once; renders active toasts in a vertical stack.
 * Toast nodes are reused between updates so adding/removing one never
 * restarts the animations of the others.
 */
export function Toaster(props: ToasterProps = {}): Element {
  const { position, style, class: cls } = props;
  const resolved = (): ToasterPosition =>
    typeof position === "function"
      ? (position as () => ToasterPosition)()
      : (position ?? "bottom-right");
  const resolvedStyle = (): ToastStyle | undefined =>
    typeof style === "function"
      ? (style as () => ToastStyle | undefined)()
      : style;
  const nodes = new Map<number, HTMLElement>();

  const root = h("div", {
    class: mergeClass(
      () => cn("sp-toaster", `sp-toaster--${resolved()}`),
      cls,
    ),
    "aria-live": "polite",
    "aria-atomic": "false",
  }) as HTMLElement;

  effect(() => {
    const list = toasts();
    const defaultStyle = resolvedStyle();
    const ids = new Set(list.map((t) => t.id));

    for (const [id, node] of [...nodes]) {
      if (!ids.has(id)) {
        node.remove();
        nodes.delete(id);
      }
    }

    for (const t of list) {
      const effectiveStyle = t.style ?? defaultStyle;
      let node = nodes.get(t.id);
      if (!node) {
        node = toastNode(t, effectiveStyle);
        nodes.set(t.id, node);
        root.appendChild(node);
      }
      // A toast's own style wins; otherwise follow the Toaster default.
      node.classList.toggle("sp-toast--soft", effectiveStyle === "soft");
      node.classList.toggle("sp-toast--outline", effectiveStyle === "outline");
      node.classList.toggle("sp-anim", !!t.leaving);
      node.classList.toggle("sp-anim-out", !!t.leaving);
    }
  });

  return root;
}
