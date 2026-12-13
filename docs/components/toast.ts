import { Button, toast } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const eventToast = (): number =>
  toast({
    title: "Evento creado",
    description: "domingo, 3 de diciembre a las 9:00",
    action: {
      label: "Deshacer",
      onClick: () => toast("Evento deshecho"),
    },
  });

export const toastPage: ComponentPage = {
  id: "toast",
  title: "Toast",
  description:
    "Se apilan verticalmente en la esquina. Con duración muestran una barra de progreso; persistent los deja fijos hasta cerrarlos.",
  examples: [
    {
      title: "Variantes",
      code: `toast("Enlace copiado")

toast({
  title: "Evento creado",
  description: "domingo, 3 de diciembre a las 9:00",
  action: { label: "Deshacer", onClick: () => toast("Evento deshecho") },
})

toast({ title: "Fijo", description: "Hasta que lo cierres.", persistent: true })
toast({ title: "8 segundos", duration: 8000 })
toast({ title: "Cambios guardados", variant: "success" })
toast({ title: "Error al guardar", variant: "destructive" })`,
      element: div({ class: "sp-flex sp-flex-wrap sp-items-center sp-gap-2" }, [
        Button(
          { variant: "outline", onclick: () => toast("Enlace copiado") },
          "Toast simple",
        ),
        Button(
          { variant: "outline", onclick: eventToast },
          "Con acción",
        ),
        Button(
          {
            variant: "outline",
            onclick: () => {
              eventToast();
              eventToast();
              eventToast();
            },
          },
          "3 seguidas",
        ),
        Button(
          {
            variant: "outline",
            onclick: () =>
              toast({
                title: "Se cierra en 8s",
                description: "Tiempo de lectura ampliado.",
                duration: 8000,
              }),
          },
          "8 segundos",
        ),
        Button(
          {
            variant: "outline",
            onclick: () =>
              toast({
                title: "Fijo",
                description: "Hasta que lo cierres manualmente.",
                persistent: true,
              }),
          },
          "Fijo",
        ),
        Button(
          {
            variant: "outline",
            onclick: () =>
              toast({
                title: "Cambios guardados",
                description: "Tu perfil se actualizó correctamente.",
                variant: "success",
              }),
          },
          "Success",
        ),
        Button(
          {
            variant: "destructive",
            onclick: () =>
              toast({
                title: "Error al guardar",
                description: "Revisa tu conexión e inténtalo de nuevo.",
                variant: "destructive",
              }),
          },
          "Destructivo",
        ),
      ]),
    },
  ],
  options: [
    {
      name: "title / description",
      type: "string | Child",
      description: "Contenido principal y secundario del toast.",
    },
    {
      name: "variant",
      type: '"default" | "success" | "destructive"',
      default: '"default"',
      description: "Tono visual.",
    },
    {
      name: "duration",
      type: "number",
      default: "4000",
      description: "Ms antes de cerrarse; 0 lo mantiene fijo.",
    },
    {
      name: "persistent",
      type: "boolean",
      default: "false",
      description: "No se cierra solo.",
    },
    {
      name: "action",
      type: "{ label: string; onClick: () => void }",
      description: "Botón extra (p. ej. Deshacer); ejecuta y cierra.",
    },
    {
      name: "Toaster()",
      type: "Element",
      description: "Monta la pila de toasts una vez, en la raíz de la app.",
    },
  ],
};
