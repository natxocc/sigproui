import { Alert } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const alertProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  title: v.variant === "destructive" ? "Error de conexión" : "Nueva versión disponible",
  description:
    v.variant === "destructive"
      ? "No se pudo contactar con el servidor."
      : "SigPro 2.2 incluye mejoras de rendimiento.",
  ...(v.icon === "false" ? { icon: null } : {}),
});

export const alertPage: ComponentPage = {
  id: "alert",
  title: "Alert",
  description: "Avisos en línea, con variante destructiva.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variante",
        values: [{ value: "default" }, { value: "destructive" }],
      },
      {
        id: "icon",
        label: "Icono",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
      },
    ],
    render: (v) => div({ style: "max-width: 26rem" }, [Alert(alertProps(v))]),
    code: (v) => `Alert(${propsCode(alertProps(v))})`,
  },
  examples: [
    {
      title: "Ambas variantes",
      code: `Alert({ title: "Nueva versión disponible", description: "…" })
Alert({ variant: "destructive", title: "Error de conexión", description: "…" })`,
      element: [
        Alert({
          title: "Nueva versión disponible",
          description: "SigPro 2.2 incluye mejoras de rendimiento.",
        }),
        Alert({
          variant: "destructive",
          title: "Error de conexión",
          description:
            "No se pudo contactar con el servidor. Reintenta en unos segundos.",
        }),
      ],
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "destructive"',
      default: '"default"',
      description: "Tono del aviso.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Contenido del aviso.",
    },
    {
      name: "icon",
      type: "Child | null",
      description: "Sustituye el icono por defecto; null lo oculta.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
