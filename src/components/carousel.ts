import { h, signal } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";
import { pagerArrow, pagerDots } from "./_pager.ts";

export interface CarouselProps {
  slides: Child[];
  /** Accessible name for the region. */
  label?: string;
  showControls?: boolean;
  showDots?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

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
      class: "ig-carousel-track",
      style: (): Record<string, string> => ({
        transform: `translateX(-${index() * 100}%)`,
      }),
    },
    slides.map((slide) => h("div", { class: "ig-carousel-slide" }, slide)),
  );

  const prev = pagerArrow({
    dir: "left",
    onSelect: () => go(index() - 1),
    label: () => t("ig.previousSlide")(),
    class: "ig-carousel-arrow ig-carousel-arrow--prev",
    disabled: () => index() === 0,
  });

  const next = pagerArrow({
    dir: "right",
    onSelect: () => go(index() + 1),
    label: () => t("ig.nextSlide")(),
    class: "ig-carousel-arrow ig-carousel-arrow--next",
    disabled: () => index() === slides.length - 1,
  });

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-carousel", cls),
      role: "region",
      "aria-roledescription": t("ig.carousel"),
      "aria-label": () => label ?? t("ig.carousel")(),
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
      h("div", { class: "ig-carousel-viewport" }, track),
      showControls ? prev : null,
      showControls ? next : null,
      showDots
        ? pagerDots({
            count: () => slides.length,
            index,
            onSelect: (i) => go(i),
            label: (i) => `Ir a la diapositiva ${i + 1}`,
            class: "ig-carousel-dots",
            dotClass: "ig-carousel-dot",
          })
        : null,
    ],
  );
}
