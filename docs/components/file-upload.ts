import type { ComponentPage } from "../page.ts";

export const fileUploadPage: ComponentPage = {
  id: "file-upload",
  title: "FileUpload",
  description:
    "Drag-and-drop zone with image preview, file list and optional upload via request().",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `return div({ class: "w-full max-w-104" }, [
  FileUpload({
    label: "Upload your files",
    hint: "Any file type",
  }),
]);`,
    },
    {
      id: "images",
      label: "Images only",
      code: `return div({ class: "w-full max-w-104" }, [
  FileUpload({
    accept: "image/*",
    maxSize: 5 * 1024 * 1024,
    label: "Upload your images",
    hint: "PNG, JPG or WebP · max. 5 MB",
  }),
]);`,
    },
    {
      id: "single",
      label: "Single file",
      code: `return div({ class: "w-full max-w-104" }, [
  FileUpload({
    multiple: false,
    label: "Upload one file",
    hint: "Only one file can be selected.",
  }),
]);`,
    },
    {
      id: "disabled",
      label: "Disabled",
      code: `return div({ class: "w-full max-w-104" }, [
  FileUpload({
    disabled: true,
    label: "Upload disabled",
    hint: "Interaction is disabled.",
  }),
]);`,
    },
    {
      id: "upload",
      label: "Upload with request()",
      code: `// requires: mount Toaster({ position: "bottom-right" }) once in your app
return div({ class: "w-full max-w-104" }, [
  FileUpload({
    url: "/api/upload",
    name: "file",
    accept: "image/*",
    maxSize: 5 * 1024 * 1024,
    label: "Upload your images",
    hint: "PNG, JPG or WebP · max. 5 MB",
    onUpload: (file, res) => toast("Uploaded " + file.name),
    onError: (err, file) => toast({ title: "Upload failed", description: err.message, variant: "error" }),
  }),
]);`,
    },
  ],
  props: [
    { name: "url", type: "string", description: "Upload endpoint; without it only the list is previewed." },
    { name: "name", type: "string", default: '"file"', description: "FormData field for each file." },
    { name: "accept", type: "string", description: "Allowed types (MIME, image/* or extensions)." },
    { name: "multiple", type: "boolean", default: "true", description: "Allows multiple files." },
    { name: "maxSize", type: "number", description: "Maximum size per file in bytes." },
    { name: "files", type: "File[]", description: "Initial files (uncontrolled)." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables the dropzone and file actions." },
    { name: "label / hint", type: "string", description: "Dropzone label and helper text." },
  ],
  events: [
    { name: "onFilesChange", type: "(files: File[]) => void", description: "Called when the selected file list changes." },
    { name: "onUpload", type: "(file: File, response: unknown) => void", description: "Called after each successful upload." },
    { name: "onError", type: "(error: Error, file?: File) => void", description: "Called when validation or an upload fails." },
  ],
};
