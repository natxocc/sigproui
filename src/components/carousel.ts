import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";

export interface CarouselProps {
  slides: Child[];
  /** Accessible name for the region. */
  label?: string;
  showControls?: boolean;
  showDots?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const ARROW = (dir: "left" | "right"): Element =>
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
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6" }),
  );

/** Carousel — scroll-snap style slider with arrows, dots and arrow keys. */
export function Carousel(props: CarouselProps): Element {
  const {
    slides,
    label,
    showControls = true,
    showDots = true,
    class: cls,
    ...rest
  } = props;

  const index = signal(0);
  const go = (i: number): void =>
    index(Math.min(slides.length - 1, Math.max(0, i)));

  const track = h(
    "div",
    {
      class: "sp-carousel-track",
      style: (): Record<string, string> => ({
        transform: `translateX(-${index() * 100}%)`,
      }),
    },
    slides.map((slide) => h("div", { class: "sp-carousel-slide" }, slide)),
  );

  const prev = h(
    "button",
    {
      type: "button",
      class: "sp-carousel-arrow sp-carousel-arrow--prev",
      "aria-label": t("sp.previousSlide"),
      disabled: () => index() === 0,
      onclick: () => go(index() - 1),
    },
    ARROW("left"),
  );

  const next = h(
    "button",
    {
      type: "button",
      class: "sp-carousel-arrow sp-carousel-arrow--next",
      "aria-label": t("sp.nextSlide"),
      disabled: () => index() === slides.length - 1,
      onclick: () => go(index() + 1),
    },
    ARROW("right"),
  );

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-carousel", cls),
      role: "region",
      "aria-roledescription": t("sp.carousel"),
      "aria-label": () => label ?? t("sp.carousel")(),
      tabindex: "0",
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(index() - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(index() + 1);
        }
      },
    },
    [
      h("div", { class: "sp-carousel-viewport" }, track),
      showControls ? prev : null,
      showControls ? next : null,
      showDots
        ? h(
            "div",
            { class: "sp-carousel-dots" },
            () =>
              slides.map((_, i) =>
                h("button", {
                  type: "button",
                  class: () => cn("sp-carousel-dot", index() === i && "is-active"),
                  "aria-label": `Ir a la diapositiva ${i + 1}`,
                  "aria-current": index() === i ? "true" : undefined,
                  onclick: () => go(i),
                }),
              ),
          )
        : null,
    ],
  );
}
