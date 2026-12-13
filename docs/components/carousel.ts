import { h } from "sigpro";
import { Carousel } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const slide = (title: string, text: string): Element =>
  div({}, [
    h("h3", { class: "mb-2" }, title),
    p({ class: "m-0", style: "color:var(--muted-foreground)" }, text),
  ]);

export const carouselPage: ComponentPage = {
  id: "carousel",
  title: "Carousel",
  description: "Slider with arrows, dots, and keyboard navigation.",
  examples: [
    {
      title: "What's new",
      code: `Carousel({
  label: "What's new",
  slides: [
    p("Slide 1"),
    p("Slide 2"),
    p("Slide 3"),
  ],
})`,
      element: Carousel({
        label: "What's new",
        slides: [
          slide("Slide 1", "Fine-grained reactivity, no Virtual DOM."),
          slide("Slide 2", "Self-styled components with shadcn tokens."),
          slide("Slide 3", "Zero runtime dependencies."),
        ],
      }),
    },
  ],
  options: [
    {
      name: "slides",
      type: "Child[]",
      description: "Content of each slide.",
    },
    {
      name: "label",
      type: "string",
      description: "Accessible name of the carousel.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
