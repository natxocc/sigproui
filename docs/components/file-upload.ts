import { FileUpload } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const uploadProps = (v: Record<string, string>): Record<string, unknown> => ({
  accept: v.accept === "images" ? "image/*" : undefined,
  multiple: v.multiple === "true",
  ...(v.disabled === "true" ? { disabled: true } : {}),
  label: "Upload your files",
  hint: v.accept === "images" ? "PNG, JPG or WebP" : "Any file type",
});

export const fileUploadPage: ComponentPage = {
  id: "file-upload",
  title: "FileUpload",
  description:
    "Drag-and-drop zone with image preview, file list and optional upload via db().",
  playground: {
    options: [
      {
        id: "accept",
        label: "Accepts",
        values: [
          { value: "images", label: "Images only" },
          { value: "any", label: "Any" },
        ],
      },
      {
        id: "multiple",
        label: "Multiple",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      },
      {
        id: "disabled",
        label: "Disabled",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
    ],
    render: (v) =>
      div({ class: "w-full max-w-104" }, [FileUpload(uploadProps(v))]),
    code: (v) => `FileUpload(${propsCode(uploadProps(v))})`,
  },
  examples: [
    {
      title: "Upload with db()",
      description:
        "With url, each file is sent as FormData using the db helper from sigpro.",
      code: `FileUpload({
  url: "/api/upload",
  name: "file",
  accept: "image/*",
  maxSize: 5 * 1024 * 1024,
  onUpload: (file, res) => console.log(file.name, res),
})`,
      element: div({ class: "max-w-104" }, [
        FileUpload({
          accept: "image/*",
          maxSize: 5 * 1024 * 1024,
          label: "Upload your images",
          hint: "PNG, JPG or WebP · max. 5 MB",
        }),
      ]),
    },
  ],
  options: [
    {
      name: "url",
      type: "string",
      description: "Upload endpoint; without it only the list is previewed.",
    },
    {
      name: "name",
      type: "string",
      default: '"file"',
      description: "FormData field for each file.",
    },
    {
      name: "accept",
      type: "string",
      description: "Allowed types (MIME, image/* or extensions).",
    },
    {
      name: "multiple",
      type: "boolean",
      default: "true",
      description: "Allows multiple files.",
    },
    {
      name: "maxSize",
      type: "number",
      description: "Maximum size per file in bytes.",
    },
    {
      name: "files",
      type: "File[]",
      description: "Initial files.",
    },
    {
      name: "onFilesChange / onUpload / onError",
      type: "callbacks",
      description: "Notify changes, successful uploads and errors.",
    },
  ],
};
