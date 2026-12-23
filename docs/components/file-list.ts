import type { ComponentPage } from "../page.ts";

export const fileListPage: ComponentPage = {
  id: "file-list",
  title: "FileList",
  description:
    "Attachment and upload list built on the shared file chip: row variant for composers/uploaders, chip variant for inline message attachments, with optional remove and download actions.",
  demos: [
    {
      id: "rows",
      label: "Upload rows",
      code: `// import { FileList } from "sigproui";

return div({ class: "w-full", style: "max-width:28rem;" }, [
  FileList({
    variant: "rows",
    removable: true,
    files: [
      { name: "propuesta.pdf", size: 482000, mime: "application/pdf", status: "done" },
      { name: "factura.xlsx", size: 18400, status: "uploading", progress: 40 },
      { name: "notas.txt", size: 120, status: "error", error: "Upload failed" },
    ],
  }),
]);`,
    },
    {
      id: "chips",
      label: "Inline attachment chips",
      code: `// import { FileList } from "sigproui";

return div({ class: "w-full", style: "max-width:28rem;" }, [
  FileList({
    variant: "chips",
    files: [
      { name: "propuesta.pdf", size: 482000, href: "https://example.com/propuesta.pdf" },
      { name: "logo.svg", size: 2400, href: "https://example.com/logo.svg" },
    ],
  }),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes (form mode)",
      code: `// import { FileList, Input } from "sigproui";

// size matches Input/Button controls — mix lists with form fields in one row.
return div({ class: "flex flex-col gap-3 w-full", style: "max-width:28rem;" }, [
  FileList({ size: "sm", removable: true, files: [{ name: "sm-row.pdf", size: 1200, status: "done" }] }),
  FileList({ size: "default", removable: true, files: [{ name: "default-row.pdf", size: 48000, status: "done" }] }),
  FileList({ size: "lg", removable: true, files: [{ name: "lg-row.pdf", size: 1200000, status: "done" }] }),
  Input({ placeholder: "Same height…" }),
]);`,
    },
  ],
  props: [
    { name: "files", type: "FileItem[] | (() => FileItem[])", description: "Items to render: `{ name, size?, mime?, href?, status?, error?, progress? }`." },
    { name: "variant", type: "rows | chips | (() => ...)", default: '"rows"', description: "`rows` renders upload rows; `chips` renders inline attachment links." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Control size matching Input/Button: compact padding, thumb and font per size. Omit for the standard look." },
    { name: "removable", type: "boolean | (() => boolean)", default: "false", description: "Show a remove action on each item." },
    { name: "onRemove", type: "(file: FileItem, index: number) => void", description: "Called when the remove action is pressed." },
    { name: "onDownload", type: "(file: FileItem, index: number) => void", description: "Called for row items without `href` when the download button is pressed." },
    { name: "class", type: "string", description: "Extra classes on the root `.sp-file-list`." },
  ],
};
