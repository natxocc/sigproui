import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface ChartDatum {
  label: string;
  value: number;
}

export interface ChartProps {
  data: ChartDatum[];
  type?: "bar" | "line";
  /** Rendered height in pixels (width is fluid). */
  height?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Chart — lightweight SVG bar/line chart using the shadcn `--chart-*` tokens.
 * No dependencies and fully theme-aware.
 */
export function Chart(props: ChartProps): Element {
  const { data, type = "bar", height = 220, class: cls, ...rest } = props;

  const W = 600;
  const H = 220;
  const padX = 36;
  const padTop = 16;
  const padBottom = 32;
  const innerW = W - padX * 2;
  const innerH = H - padTop - padBottom;
  const max = Math.max(1, ...data.map((d) => d.value));
  const yOf = (v: number): number => padTop + innerH - (v / max) * innerH;

  const nodes: Element[] = [];

  // Horizontal grid lines.
  for (let i = 0; i <= 4; i++) {
    const y = padTop + (innerH / 4) * i;
    nodes.push(
      h("line", {
        x1: padX,
        x2: W - padX,
        y1: y,
        y2: y,
        class: "sp-chart-grid",
      }),
    );
  }

  if (type === "bar") {
    const slot = innerW / Math.max(1, data.length);
    const barW = Math.min(48, slot * 0.55);
    data.forEach((d, i) => {
      const x = padX + slot * i + (slot - barW) / 2;
      const y = yOf(d.value);
      nodes.push(
        h(
          "rect",
          {
            x,
            y,
            width: barW,
            height: Math.max(1, padTop + innerH - y),
            rx: 4,
            class: "sp-chart-bar",
          },
          h("title", {}, `${d.label}: ${d.value}`),
        ),
      );
    });
  } else {
    const step = data.length > 1 ? innerW / (data.length - 1) : 0;
    const points = data
      .map((d, i) => `${padX + step * i},${yOf(d.value)}`)
      .join(" ");
    nodes.push(
      h("polyline", { points, class: "sp-chart-line", fill: "none" }),
    );
    data.forEach((d, i) => {
      nodes.push(
        h(
          "circle",
          {
            cx: padX + step * i,
            cy: yOf(d.value),
            r: 4,
            class: "sp-chart-dot",
          },
          h("title", {}, `${d.label}: ${d.value}`),
        ),
      );
    });
  }

  const slot = innerW / Math.max(1, data.length);
  data.forEach((d, i) => {
    const x =
      type === "bar" ? padX + slot * i + slot / 2 : padX + (data.length > 1 ? (innerW / (data.length - 1)) * i : innerW / 2);
    nodes.push(
      h(
        "text",
        {
          x,
          y: H - 8,
          class: "sp-chart-label",
          "text-anchor": "middle",
        },
        d.label,
      ),
    );
  });

  return h(
    "div",
    { ...rest, class: mergeClass("sp-chart", cls) },
    h(
      "svg",
      {
        viewBox: `0 0 ${W} ${H}`,
        role: "img",
        "aria-label": "Gráfico de datos",
        style: `width:100%;height:${height}px`,
      },
      nodes,
    ),
  );
}
