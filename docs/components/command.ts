import { signal } from "sigpro";
import { Button, Command, CommandDialog, toast } from "../../src/index.ts";
import type { CommandProps } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const items = [
  { value: "inicio", label: "Ir a inicio", group: "Navegación", shortcut: "G H" },
  { value: "docs", label: "Abrir documentación", group: "Navegación", shortcut: "G D" },
  { value: "perfil", label: "Editar perfil", group: "Cuenta" },
  { value: "tema", label: "Cambiar tema", group: "Cuenta", shortcut: "⌘T" },
  { value: "salir", label: "Cerrar sesión", group: "Cuenta", disabled: true },
];

const commandOpen = signal(false);

const commandProps = (v: Record<string, string>): CommandProps =>
  ({
    items,
    placeholder: "Escribe un comando…",
    ...(v.creatable === "true"
      ? { onCreate: (value: string) => toast(`Crear: ${value}`) }
      : {}),
    onSelect: (value: string) => toast(`Comando: ${value}`),
  }) as CommandProps;

export const commandPage: ComponentPage = {
  id: "command",
  title: "Command",
  description:
    "Paleta de comandos con búsqueda, grupos, atajos y navegación con teclado.",
  playground: {
    options: [
      {
        id: "creatable",
        label: "Crear si no existe",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Muestra una fila Crear «X» con lo escrito.",
      },
    ],
    render: (v) => Command(commandProps(v)),
    code: (v) =>
      `Command(${propsCode({ ...commandProps(v), items: "[…]" })})`,
  },
  examples: [
    {
      title: "CommandDialog",
      code: `CommandDialog({
  open: commandOpen,
  onOpenChange: (v) => commandOpen(v),
  items,
  onSelect: (value) => toast(value),
})`,
      element: [
        Button(
          { variant: "outline", onclick: () => commandOpen(true) },
          "Abrir CommandDialog",
        ),
        CommandDialog({
          open: commandOpen,
          onOpenChange: (v) => commandOpen(v),
          items,
          placeholder: "Escribe un comando…",
          onSelect: (v) => toast(`Ejecutado: ${v}`),
        }),
      ],
    },
  ],
  options: [
    {
      name: "items",
      type: "CommandItem[]",
      description: "Valor, etiqueta, grupo, atajo, icono y estado deshabilitado.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Texto del buscador.",
    },
    {
      name: "empty",
      type: "string",
      description: "Mensaje cuando no hay resultados.",
    },
    {
      name: "onSelect",
      type: "(value: string) => void",
      description: "Se llama al elegir un item con Enter o click.",
    },
    {
      name: "onCreate / createLabel",
      type: "(value: string) => void y (value) => string",
      description: "Fila Crear «X» cuando lo escrito no coincide con ningún item.",
    },
  ],
};
