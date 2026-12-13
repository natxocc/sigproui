import { signal } from "sigpro";
import { Button, Dialog } from "../../src/index.ts";
import type { DialogProps } from "../../src/index.ts";
import { p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

const dialogProps = (v: Record<string, string>): Record<string, unknown> => ({
  open,
  onOpenChange: (next: boolean) => open(next),
  title: "¿Guardar cambios?",
  description: "Esta acción actualizará tu perfil.",
  ...(v.dismissible === "false" ? { dismissible: false } : {}),
  ...(v.showClose === "false" ? { showClose: false } : {}),
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
    Button({ onclick: () => open(false) }, "Guardar"),
  ],
  children: p("Contenido del diálogo…"),
});

export const dialogPage: ComponentPage = {
  id: "dialog",
  title: "Dialog",
  description:
    "Modal centrado: focus trap, scroll lock, Escape y click fuera para cerrar.",
  playground: {
    options: [
      {
        id: "dismissible",
        label: "Descartable",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
        hint: "Cerrar con Escape o click en el fondo.",
      },
      {
        id: "showClose",
        label: "Botón de cierre",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
      },
    ],
    render: (v) => [
      Button({ onclick: () => open(true) }, "Abrir dialog"),
      Dialog(dialogProps(v) as unknown as DialogProps),
    ],
    code: (v) => {
      const props = dialogProps(v);
      return `Dialog(${propsCode({
        open: "isOpen",
        onOpenChange: "(v) => isOpen(v)",
        title: props.title,
        description: props.description,
        dismissible: props.dismissible,
        showClose: props.showClose,
        footer: "[Button(…), Button(…)]",
      })}, p("Contenido del diálogo…"))`;
    },
  },
  options: [
    {
      name: "open",
      type: "boolean | (() => boolean)",
      description: "Estado de apertura, normalmente una señal.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Se llama al cerrar o abrir.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Cabecera accesible del diálogo (aria-labelledby/describedby).",
    },
    {
      name: "footer",
      type: "Child",
      description: "Acciones del diálogo.",
    },
    {
      name: "dismissible",
      type: "boolean",
      default: "true",
      description: "Cerrar con Escape o click en el fondo.",
    },
    {
      name: "showClose",
      type: "boolean",
      default: "true",
      description: "Muestra la X de la esquina.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Contenido del cuerpo.",
    },
  ],
};
