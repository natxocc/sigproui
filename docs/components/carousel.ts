import { h } from "sigpro";
import { Carousel } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const slide = (title: string, text: string): Element =>
  div({}, [
    h("h3", { style: "margin:0 0 .375rem" }, title),
    p({ style: "margin:0;color:var(--muted-foreground)" }, text),
  ]);

export const carouselPage: ComponentPage = {
  id: "carousel",
  title: "Carousel",
  description: "Slider con flechas, puntos y navegación por teclado.",
  examples: [
    {
      title: "Novedades",
      code: `Carousel({
  label: "Novedades",
  slides: [
    p("Diapositiva 1"),
    p("Diapositiva 2"),
    p("Diapositiva 3"),
  ],
})`,
      element: Carousel({
        label: "Novedades",
        slides: [
          slide("Diapositiva 1", "Reactividad fina, sin Virtual DOM."),
          slide("Diapositiva 2", "Componentes auto-estilizados con tokens shadcn."),
          slide("Diapositiva 3", "Cero dependencias en runtime."),
        ],
      }),
    },
  ],
  options: [
    {
      name: "slides",
      type: "Child[]",
      description: "Contenido de cada diapositiva.",
    },
    {
      name: "label",
      type: "string",
      description: "Nombre accesible del carrusel.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
