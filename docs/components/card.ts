import { Button, Card } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const cardProps = (v: Record<string, string>): Record<string, unknown> => ({
  title: "Plan Pro",
  ...(v.description === "true"
    ? { description: "Acceso completo a todas las funciones." }
    : {}),
  content: p("Facturación mensual, cancela cuando quieras."),
  ...(v.footer === "true"
    ? {
        footer: [
          Button({ variant: "outline", size: "sm" }, "Cambiar plan"),
          Button({ size: "sm" }, "Suscribirme"),
        ],
      }
    : {}),
});

export const cardPage: ComponentPage = {
  id: "card",
  title: "Card",
  description: "Contenedor con cabecera, cuerpo y footer opcionales.",
  playground: {
    options: [
      {
        id: "description",
        label: "Descripción",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
      },
      {
        id: "footer",
        label: "Footer",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
      },
    ],
    render: (v) => div({ class: "sp-max-w-80" }, [Card(cardProps(v))]),
    code: (v) =>
      `Card(${propsCode({ ...cardProps(v), content: 'p("…")', footer: v.footer === "true" ? "[Button(…), Button(…)]" : undefined })})`,
  },
  examples: [
    {
      title: "Comparativa de planes",
      code: `Card({
  title: "Plan Free",
  description: "Para probar SigPro.",
  content: p("1 proyecto · comunidad"),
  footer: Button({ variant: "outline", size: "sm" }, "Elegir Free"),
})`,
      element: div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
        Card({
          title: "Plan Free",
          description: "Para probar SigPro.",
          content: p("1 proyecto · comunidad"),
          footer: Button({ variant: "outline", size: "sm" }, "Elegir Free"),
        }),
        Card({
          title: "Plan Pro",
          description: "Acceso completo.",
          content: p("Proyectos ilimitados · soporte"),
          footer: Button({ size: "sm" }, "Elegir Pro"),
        }),
      ]),
    },
  ],
  options: [
    {
      name: "title / description",
      type: "Child",
      description: "Cabecera de la tarjeta.",
    },
    {
      name: "content",
      type: "Child | Child[]",
      description: "Cuerpo; se ignora si pasas hijos posicionales.",
    },
    {
      name: "footer",
      type: "Child | Child[]",
      description: "Pie con acciones.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
