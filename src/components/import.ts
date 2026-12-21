import { h, signal } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { parseCsv } from "../core/csv.ts";
import { MissingSheetError, parseXlsx } from "../core/xlsx.ts";
import type { ImportData, ImportOptions } from "../core/tabular.ts";
import { t } from "../lang/index.ts";
import { FileUpload } from "./file-upload.ts";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export interface ImportProps {
  /** Upload endpoint forwarded to FileUpload; omit to parse locally. */
  url?: string;
  /** FormData field name forwarded to FileUpload. */
  name?: string;
  /** Accepted file types. Defaults to `.csv,.xlsx,text/csv` plus the XLSX MIME. */
  accept?: string;
  multiple?: boolean;
  /** Maximum file size in bytes, forwarded to FileUpload. */
  maxSize?: number;
  disabled?: PropValue<boolean>;
  /** Initial files (uncontrolled). */
  files?: File[];
  label?: string;
  hint?: string;
  /** CSV delimiter. Auto-detected when omitted. */
  delimiter?: string;
  /** Treat the first row as headers (default true). */
  header?: boolean;
  /** Trim whitespace around cells (default true). */
  trim?: boolean;
  /** Excel sheet name or 0-based index. Defaults to the first visible non-empty sheet. */
  sheet?: string | number;
  onImport?: (result: ImportData, file: File) => void;
  onFilesChange?: (files: File[]) => void;
  onUpload?: (file: File, response: unknown) => void;
  onError?: (error: Error, file?: File) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Parse an uploaded File into `{ headers, data }`. Supports CSV and XLSX. */
export async function parseImportFile(
  file: File,
  options: ImportOptions = {},
): Promise<ImportData> {
  const name = file.name.toLowerCase();
  if (
    name.endsWith(".xlsx") ||
    name.endsWith(".xlsm") ||
    file.type === XLSX_MIME
  ) {
    try {
      return await parseXlsx(await file.arrayBuffer(), options);
    } catch (cause) {
      if (cause instanceof MissingSheetError) {
        throw new Error(
          t("sp.importSheetNotFound", {
            sheet: String(cause.sheet),
            name: file.name,
          })(),
        );
      }
      throw new Error(t("sp.importInvalidXlsx", { name: file.name })());
    }
  }
  if (
    name.endsWith(".csv") ||
    file.type === "text/csv" ||
    file.type === "application/csv"
  ) {
    return parseCsv(await file.text(), options);
  }
  throw new Error(t("sp.importUnsupported", { name: file.name })());
}

/**
 * Import — FileUpload wrapper that parses a CSV or XLSX file into
 * `{ headers, data }` JSON and reports it through `onImport`.
 */
export function Import(props: ImportProps = {}): Element {
  const {
    url,
    name = "file",
    accept = `.csv,.xlsx,text/csv,${XLSX_MIME}`,
    multiple = false,
    maxSize,
    disabled,
    files,
    label,
    hint,
    delimiter,
    header = true,
    trim = true,
    sheet,
    onImport,
    onFilesChange,
    onUpload,
    onError,
    class: cls,
    ...rest
  } = props;

  const parseError = signal("");
  const seen = new WeakSet<File>();

  const fail = (cause: unknown, file?: File): void => {
    const error = cause instanceof Error ? cause : new Error(String(cause));
    parseError(error.message);
    onError?.(error, file);
  };

  const processFile = async (file: File): Promise<void> => {
    let result: ImportData;
    try {
      result = await parseImportFile(file, {
        delimiter,
        header,
        trim,
        sheet,
      });
    } catch (cause) {
      fail(cause, file);
      return;
    }
    parseError("");
    onImport?.(result, file);
  };

  const upload = FileUpload({
    url,
    name,
    accept,
    multiple,
    maxSize,
    disabled,
    files,
    label: label ?? t("sp.importLabel")(),
    hint: hint ?? t("sp.importHint")(),
    onFilesChange: (next) => {
      if (next.length > 0) parseError("");
      onFilesChange?.(next);
      for (const file of next) {
        if (seen.has(file)) continue;
        seen.add(file);
        void processFile(file);
      }
    },
    onUpload,
    onError: (error, file) => fail(error, file),
  });

  return h(
    "div",
    { ...rest, class: mergeClass("sp-import", cls) },
    [
      upload,
      () =>
        parseError()
          ? h("div", { class: "sp-import-error", role: "alert" }, parseError())
          : null,
    ],
  );
}
