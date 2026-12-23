import type { ComponentPage } from "../page.ts";

export const importPage: ComponentPage = {
  id: "import",
  title: "Import",
  description:
    "FileUpload wrapper that parses CSV and XLSX files into JSON with headers and data rows.",
  demos: [
    {
      id: "basic",
      label: "CSV / XLSX to JSON",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Import } from "sigproui";

const result = signal(null);
const error = signal("");

return div({ class: "flex flex-col gap-3 w-full max-w-104" }, [
  Import({
    onImport: (data, file) => {
      error("");
      result({ file: file.name, ...data });
    },
    onError: (err) => {
      error(err.message);
      result(null);
    },
  }),
  pre(
    { class: "demo-code", style: "margin:0; max-height:260px; overflow:auto;" },
    () => error() || (result()
      ? JSON.stringify(result(), null, 2)
      : "Upload a CSV or XLSX file to see the parsed JSON."),
  ),
]);`,
    },
    {
      id: "sheet",
      label: "Pick an Excel sheet",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Import } from "sigproui";

const result = signal(null);

return div({ class: "flex flex-col gap-3 w-full max-w-104" }, [
  Import({
    label: "Import the \\"Contacts\\" sheet",
    hint: "XLSX or CSV · first sheet by default",
    sheet: "Contacts",
    maxSize: 5 * 1024 * 1024,
    onImport: (data) => result(data),
  }),
  pre(
    { class: "demo-code", style: "margin:0; max-height:260px; overflow:auto;" },
    () => result() ? JSON.stringify(result(), null, 2) : "Waiting for a file…",
  ),
]);`,
    },
  ],
  props: [
    { name: "accept", type: "string", default: '".csv,.xlsx,text/csv,…sheetml.sheet"', description: "Accepted file types forwarded to FileUpload." },
    { name: "multiple", type: "boolean", default: "false", description: "Allows several files; onImport runs once per file." },
    { name: "sheet", type: "string | number", description: "Excel sheet name or 0-based index. Defaults to the first visible non-empty sheet." },
    { name: "delimiter", type: "string", description: "CSV delimiter. Auto-detected from the header row when omitted (comma, semicolon, tab or pipe)." },
    { name: "header", type: "boolean", default: "true", description: "Treat the first row as headers. Otherwise columns are named column1, column2…" },
    { name: "trim", type: "boolean", default: "true", description: "Trim whitespace around cells." },
    { name: "label / hint", type: "string", description: "Dropzone text forwarded to FileUpload." },
    { name: "url / name / maxSize / disabled / files", type: "FileUploadProps", description: "Forwarded to FileUpload." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the root element." },
  ],
  events: [
    { name: "onImport", type: "(result: { headers: string[]; data: Record<string, string | number | boolean>[]; sheet?: string; sheets?: string[] }, file: File) => void", description: "Called with the parsed headers and row objects. Excel errors and unrecognized cells are omitted." },
    { name: "onFilesChange", type: "(files: File[]) => void", description: "Called when the selected file list changes." },
    { name: "onError", type: "(error: Error, file?: File) => void", description: "Called on validation, upload or parsing errors." },
    { name: "onUpload", type: "(file: File, response: unknown) => void", description: "Forwarded to FileUpload when url is set." },
  ],
};
