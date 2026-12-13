import { AspectRatio } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const ratios: Record<string, number> = {
  "16:9": 16 / 9,
  "4:3": 4 / 3,
  "1:1": 1,
  "21:9": 21 / 9,
};

const ratioProps = (v: Record<string, string>): Record<string, unknown> => ({
  ratio: ratios[v.ratio ?? ""] ?? 16 / 9,
});

export const aspectRatioPage: ComponentPage = {
  id: "aspect-ratio",
  title: "AspectRatio",
  description: "Contenedor con una relación de aspecto fija.",
  playground: {
    options: [
      {
        id: "ratio",
        label: "Proporción",
        values: Object.keys(ratios).map((value) => ({ value })),
      },
    ],
    render: (v) =>
      div({ class: "sp-w-56" }, [
        AspectRatio(
          ratioProps(v),
          div({
            class: "sp-w-full sp-h-full sp-grid sp-place-items-center",
            style:
              "background:var(--muted);color:var(--muted-foreground);font-size:.8rem",
          }, v.ratio),
        ),
      ]),
    code: (v) => `AspectRatio(${propsCode(ratioProps(v))}, content)`,
  },
  options: [
    {
      name: "ratio",
      type: "number",
      default: "16 / 9",
      description: "Ancho dividido entre alto.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
