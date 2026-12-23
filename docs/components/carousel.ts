import type { ComponentPage } from "../page.ts";

export const carouselPage: ComponentPage = {
  id: "carousel",
  title: "Carousel",
  description: "Slider with arrows, dots, and keyboard navigation.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Carousel } from "sigproui";

const slide = (title, text) =>
  div([
    h("h3", { class: "mb-2" }, title),
    p({ style: "margin:0; color:var(--muted-foreground)" }, text),
  ]);

return Carousel({
  label: "What's new",
  slides: [
    slide("Reactive", "Fine-grained reactivity, no Virtual DOM."),
    slide("Styled", "Self-styled components with design tokens."),
    slide("Light", "Zero runtime dependencies."),
  ],
});`,
    },
    {
      id: "controls",
      label: "Controls & dots",
      code: `// import { h } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Carousel } from "sigproui";

const slide = (title, text) =>
  div([
    h("h3", { class: "mb-2" }, title),
    p({ style: "margin:0; color:var(--muted-foreground)" }, text),
  ]);

return div({ class: "flex flex-col gap-4" }, [
  Carousel({
    label: "No arrows",
    showControls: false,
    slides: [
      slide("No arrows", "showControls: false"),
      slide("Dots remain", "Navigate with the dots below."),
    ],
  }),
  Carousel({
    label: "No dots",
    showDots: false,
    slides: [
      slide("No dots", "showDots: false"),
      slide("Arrows remain", "Navigate with the arrows."),
    ],
  }),
]);`,
    },
  ],
  props: [
    { name: "slides", type: "Child[]", description: "Content of each slide." },
    { name: "label", type: "string", description: "Accessible name of the carousel." },
    { name: "showControls", type: "boolean", default: "true", description: "Show previous/next arrows." },
    { name: "showDots", type: "boolean", default: "true", description: "Show slide indicator dots." },
  ],
};
