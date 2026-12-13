import { signal } from "sigpro";
import { AlertDialog, Button } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const open = signal(false);

export const alertDialogPage: ComponentPage = {
  id: "alert-dialog",
  title: "AlertDialog",
  description:
    "Confirmación bloqueante: sin botón de cierre y con Escape deshabilitado.",
  examples: [
    {
      title: "Confirmar acción destructiva",
      code: `const open = signal(false);

Button({ variant: "destructive", onclick: () => open(true) }, "Eliminar proyecto")
AlertDialog({
  open,
  onOpenChange: (v) => open(v),
  title: "¿Eliminar proyecto?",
  description: "Esta acción no se puede deshacer.",
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
    Button({ variant: "destructive", onclick: () => open(false) }, "Eliminar"),
  ],
})`,
      element: [
        Button(
          { variant: "destructive", onclick: () => open(true) },
          "Eliminar proyecto",
        ),
        AlertDialog({
          open,
          onOpenChange: (v) => open(v),
          title: "¿Eliminar proyecto?",
          description: "Esta acción no se puede deshacer.",
          footer: [
            Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
            Button(
              { variant: "destructive", onclick: () => open(false) },
              "Eliminar",
            ),
          ],
        }),
      ],
    },
  ],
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
      description: "Cabecera accesible del diálogo.",
    },
    {
      name: "footer",
      type: "Child",
      description: "Acciones de confirmación.",
    },
    {
      name: "children",
      type: "Child | Child[]",
      description: "Contenido del cuerpo.",
    },
  ],
};
