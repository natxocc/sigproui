import { Trace, TraceIcon, TraceLine, TraceTitle } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const statuses = ["none", "running", "error", "pending"] as const;

const traceProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.status !== "none" ? { status: v.status } : {}),
});

export const tracePage: ComponentPage = {
  id: "trace",
  title: "Trace",
  description:
    "Líneas de razonamiento y pasos de herramientas con icono, estado, descripción y detalle expandible.",
  playground: {
    options: [
      {
        id: "status",
        label: "Estado",
        values: statuses.map((value) => ({
          value,
          label: value === "none" ? "Normal" : value,
        })),
        hint: "running muestra shimmer; error pinta en rojo; pending atenúa.",
      },
    ],
    render: (v) =>
      div({ style: "max-width:26rem;width:100%" }, [
        Trace(
          {},
          TraceLine(
            traceProps(v),
            TraceIcon({}, "▸"),
            TraceTitle({}, "Ejecutando pnpm build"),
          ),
        ),
      ]),
    code: (v) =>
      `Trace({},\n  TraceLine(${propsCode(traceProps(v))},\n    TraceIcon({}, "▸"),\n    TraceTitle({}, "Ejecutando pnpm build")))`,
  },
  options: [
    {
      name: "TraceLine status",
      type: '"running" | "error" | "pending"',
      description: "Estado del trabajo que reporta la línea.",
    },
    {
      name: "TraceIcon",
      type: "slot",
      description: "Icono decorativo, oculto a lectores de pantalla.",
    },
    {
      name: "TraceTitle",
      type: "slot",
      description: "Nombre accesible; trunca y hace shimmer en running.",
    },
    {
      name: "TraceDescription",
      type: "slot",
      description: "Texto secundario (duración, contadores…).",
    },
    {
      name: "TraceCollapsible",
      type: "{ open?, defaultOpen?, onOpenChange? }",
      description: "Fila que expande detalle con TraceCollapsibleTrigger y Content.",
    },
  ],
};
