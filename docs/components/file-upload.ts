import type { ComponentPage } from "../page.ts";

export const fileUploadPage: ComponentPage = {
  id: "file-upload",
  title: "FileUpload",
  description:
    "Drag-and-drop zone with image preview, file list and optional upload via Fetch(). Dragging files over the whole component lights a glow Aura around it.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload } from "sigproui";

return div({ class: "w-full max-w-104" }, [
  FileUpload({
    label: "Upload your files",
    hint: "Any file type",
  }),
]);`,
    },
    {
      id: "drag-glow",
      label: "Drag glow",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload, Button } from "sigproui";

// Dragging files anywhere over the component lights a glow Aura around the
// whole zone (dropzone + list). Use the button to simulate that state.
let dragging = false;
const upload = FileUpload({ label: "Upload your files", hint: "Drag & drop or click" });

return div({ class: "flex flex-col gap-3 w-full max-w-104" }, [
  upload,
  Button({
    onclick: (e) => {
      dragging = !dragging;
      upload.dispatchEvent(new Event(dragging ? "dragenter" : "dragleave", { bubbles: true }));
      e.currentTarget.textContent = dragging ? "Stop simulation" : "Simulate drag-over";
    },
  }, "Simulate drag-over"),
]);`,
    },
    {
      id: "images",
      label: "Images only",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload } from "sigproui";

return div({ class: "w-full max-w-104" }, [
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload } from "sigproui";

return div({ class: "w-full max-w-104" }, [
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload } from "sigproui";

return div({ class: "w-full max-w-104" }, [
  FileUpload({
    disabled: true,
    label: "Upload disabled",
    hint: "Interaction is disabled.",
  }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes (form mode)",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload, Input, Button } from "sigproui";

// With size the dropzone matches Input/Button heights — drop it into any form row.
return div({ class: "flex flex-col gap-3 w-full max-w-104" }, [
  FileUpload({ size: "sm", label: "Small", hint: "size: sm" }),
  FileUpload({ size: "default", label: "Default", hint: "size: default" }),
  FileUpload({ size: "lg", label: "Large", hint: "size: lg" }),
  div({ class: "flex gap-2" }, [
    Input({ placeholder: "Same height…" }),
    Button({}, "Same height"),
  ]),
]);`,
    },
    {
      id: "upload",
      label: "Upload with Fetch()",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { FileUpload, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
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
    { name: "size", type: '"sm" | "default" | "lg"', description: "Control size matching Input/Button: the dropzone adopts the input surface and height. Omit for the standard dashed dropzone." },
    { name: "label / hint", type: "string", description: "Dropzone label and helper text." },
    { name: "hideList", type: "boolean | (() => boolean)", description: "Hides the built-in file list and skips internal entries (picker/dropzone only)." },
  ],
  events: [
    { name: "onPick", type: "(files: File[]) => void", description: "Called with only the newly accepted files (after validation)." },
    { name: "onFilesChange", type: "(files: File[]) => void", description: "Called when the selected file list changes." },
    { name: "onUpload", type: "(file: File, response: unknown) => void", description: "Called after each successful upload." },
    { name: "onError", type: "(error: Error, file?: File) => void", description: "Called when validation or an upload fails." },
  ],
};
