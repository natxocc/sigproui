import { Avatar, AvatarGroup, AvatarGroupCount } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const avatarProps = (v: Record<string, string>): Record<string, unknown> => ({
  alt: "Ada Lovelace",
  size: v.size,
  ...(v.fallback === "true" ? { src: "/no-existe.jpg" } : {}),
});

export const avatarPage: ComponentPage = {
  id: "avatar",
  title: "Avatar",
  description: "Imagen con fallback de iniciales y grupos solapados.",
  playground: {
    options: [
      {
        id: "size",
        label: "Tamaño",
        values: [{ value: "sm" }, { value: "default" }, { value: "lg" }],
        default: "default",
      },
      {
        id: "fallback",
        label: "Forzar fallback",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Usa una imagen rota para mostrar las iniciales.",
      },
    ],
    render: (v) => Avatar(avatarProps(v)),
    code: (v) => `Avatar(${propsCode(avatarProps(v))})`,
  },
  examples: [
    {
      title: "Grupo de avatares",
      code: `AvatarGroup({ "aria-label": "Equipo" },
  Avatar({ alt: "Ada Lovelace", size: "sm" }),
  Avatar({ alt: "Alan Turing", size: "sm" }),
  Avatar({ alt: "Grace Hopper", size: "sm" }),
  AvatarGroupCount({ size: "sm" }, "+3"))`,
      element: AvatarGroup(
        { "aria-label": "Equipo" },
        Avatar({ alt: "Ada Lovelace", size: "sm" }),
        Avatar({ alt: "Alan Turing", size: "sm" }),
        Avatar({ alt: "Grace Hopper", size: "sm" }),
        AvatarGroupCount({ size: "sm" }, "+3"),
      ),
    },
  ],
  options: [
    {
      name: "src",
      type: "string",
      description: "URL de la imagen.",
    },
    {
      name: "alt",
      type: "string",
      description: "Texto alternativo; sus iniciales son el fallback.",
    },
    {
      name: "fallback",
      type: "string",
      description: "Texto de fallback personalizado.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Tamaño del avatar.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Clases extra; se combinan con las internas.",
    },
  ],
};
