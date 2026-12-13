import { FileUpload } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const uploadProps = (v: Record<string, string>): Record<string, unknown> => ({
  accept: v.accept === "images" ? "image/*" : undefined,
  multiple: v.multiple === "true",
  ...(v.disabled === "true" ? { disabled: true } : {}),
  label: "Sube tus archivos",
  hint: v.accept === "images" ? "PNG, JPG o WebP" : "Cualquier tipo de archivo",
});

export const fileUploadPage: ComponentPage = {
  id: "file-upload",
  title: "FileUpload",
  description:
    "Zona de arrastre con previsualización de imágenes, lista de archivos y subida opcional vía db().",
  playground: {
    options: [
      {
        id: "accept",
        label: "Acepta",
        values: [
          { value: "images", label: "Solo imágenes" },
          { value: "any", label: "Cualquiera" },
        ],
      },
      {
        id: "multiple",
        label: "Múltiple",
        values: [
          { value: "true", label: "Sí" },
          { value: "false", label: "No" },
        ],
      },
      {
        id: "disabled",
        label: "Deshabilitado",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
      },
    ],
    render: (v) =>
      div({ style: "max-width: 26rem;width:100%" }, [FileUpload(uploadProps(v))]),
    code: (v) => `FileUpload(${propsCode(uploadProps(v))})`,
  },
  examples: [
    {
      title: "Subida con db()",
      description:
        "Con url, cada archivo se envía como FormData usando el helper db de sigpro.",
      code: `FileUpload({
  url: "/api/upload",
  name: "file",
  accept: "image/*",
  maxSize: 5 * 1024 * 1024,
  onUpload: (file, res) => console.log(file.name, res),
})`,
      element: div({ style: "max-width: 26rem" }, [
        FileUpload({
          accept: "image/*",
          maxSize: 5 * 1024 * 1024,
          label: "Sube tus imágenes",
          hint: "PNG, JPG o WebP · máx. 5 MB",
        }),
      ]),
    },
  ],
  options: [
    {
      name: "url",
      type: "string",
      description: "Endpoint de subida; sin él solo se previsualiza la lista.",
    },
    {
      name: "name",
      type: "string",
      default: '"file"',
      description: "Campo del FormData con cada archivo.",
    },
    {
      name: "accept",
      type: "string",
      description: "Tipos permitidos (MIME, image/* o extensiones).",
    },
    {
      name: "multiple",
      type: "boolean",
      default: "true",
      description: "Permite varios archivos.",
    },
    {
      name: "maxSize",
      type: "number",
      description: "Tamaño máximo por archivo en bytes.",
    },
    {
      name: "files",
      type: "File[]",
      description: "Archivos iniciales.",
    },
    {
      name: "onFilesChange / onUpload / onError",
      type: "callbacks",
      description: "Notifican cambios, subidas correctas y errores.",
    },
  ],
};
