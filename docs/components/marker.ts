import { Marker, MarkerContent, MarkerIcon, Spinner } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const markerProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.variant !== "default" ? { variant: v.variant } : {}),
});

export const markerPage: ComponentPage = {
  id: "marker",
  title: "Marker",
  description:
    "Notas inline, filas con borde y separadores etiquetados para conversaciones.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: [
          { value: "default" },
          { value: "border" },
          { value: "separator" },
        ],
        hint: "border añade línea inferior; separator centra con líneas a los lados.",
      },
    ],
    render: (v) =>
      div({ style: "max-width:26rem;width:100%" }, [
        Marker(markerProps(v), MarkerContent({}, "Hoy")),
      ]),
    code: (v) => `Marker(${propsCode(markerProps(v))}, MarkerContent({}, "Hoy"))`,
  },
  examples: [
    {
      title: "Con icono y estado",
      code: `Marker({}, MarkerIcon({}, "✓"), MarkerContent({}, "Exploró 4 archivos"))

Marker({ role: "status" },
  MarkerIcon({}, Spinner({ size: "sm" })),
  MarkerContent({}, "Compactando conversación"))`,
      element: div(
        { style: "display:flex;flex-direction:column;gap:1rem;max-width:30rem" },
        [
          Marker({}, MarkerIcon({}, "✓"), MarkerContent({}, "Exploró 4 archivos")),
          Marker(
            { role: "status" },
            MarkerIcon({}, Spinner({ size: "sm" })),
            MarkerContent({}, "Compactando conversación"),
          ),
        ],
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "border" | "separator"',
      default: '"default"',
      description: "Estilo de la fila.",
    },
    {
      name: "MarkerIcon",
      type: "slot",
      description: "Icono decorativo a la izquierda.",
    },
    {
      name: "MarkerContent",
      type: "slot",
      description: "Texto de la nota.",
    },
  ],
};
