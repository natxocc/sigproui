import { h, onMount, signal } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import { Icon } from "./icon.ts";
import { t } from "../lang/index.ts";
import { request } from "../helpers/request.ts";
import type { PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { formatFileSize } from "../core/format.ts";
import { FileChip } from "./_file-chip.ts";
import type { FileStatus } from "./_file-chip.ts";

export type FileUploadStatus = FileStatus;

interface UploadEntry {
  id: number;
  file: File;
  preview?: string;
  status: FileUploadStatus;
  error?: string;
}

export interface FileUploadProps {
  /** Upload endpoint. When omitted, files stay local (preview/list only). */
  url?: string;
  /** FormData field name used for each file. */
  name?: string;
  accept?: string;
  multiple?: boolean;
  /** Maximum file size in bytes. */
  maxSize?: number;
  disabled?: PropValue<boolean>;
  /** Initial files (uncontrolled). */
  files?: File[];
  label?: string;
  hint?: string;
  onFilesChange?: (files: File[]) => void;
  onUpload?: (file: File, response: unknown) => void;
  onError?: (error: Error, file?: File) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

let counter = 0;

const matchesAccept = (file: File, accept?: string): boolean => {
  if (!accept) return true;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return accept.split(",").some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (!rule) return false;
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
};

const UPLOAD_ICON = (): Element =>
  h("span", { class: "sp-file-upload-icon" }, Icon({ name: "upload", size: 20 }));

/**
 * FileUpload — dropzone with local preview and file list. Pass `url` to upload
 * each file as FormData through `request()`.
 */
export function FileUpload(props: FileUploadProps = {}): Element {
  const {
    url,
    name = "file",
    accept,
    multiple = true,
    maxSize,
    disabled,
    files,
    label,
    hint,
    onFilesChange,
    onUpload,
    onError,
    class: cls,
    ...rest
  } = props;

  const entries = signal<UploadEntry[]>([]);
  const dragOver = signal(false);
  const isDisabled = (): boolean =>
    Boolean(readProp(disabled));

  const revoke = (entry: UploadEntry): void => {
    if (entry.preview) URL.revokeObjectURL(entry.preview);
  };

  const patch = (id: number, changes: Partial<UploadEntry>): void => {
    entries(
      entries().map((entry) =>
        entry.id === id ? { ...entry, ...changes } : entry,
      ),
    );
  };

  const emitFiles = (): void => {
    onFilesChange?.(entries().map((entry) => entry.file));
  };

  const uploadEntry = async (entry: UploadEntry): Promise<void> => {
    if (!url) return;
    patch(entry.id, { status: "uploading" });
    try {
      const form = new FormData();
      form.append(name, entry.file, entry.file.name);
      const response = await request<unknown>(url, form);
      patch(entry.id, { status: "done" });
      onUpload?.(entry.file, response);
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      patch(entry.id, { status: "error", error: error.message });
      onError?.(error, entry.file);
    }
  };

  const addFiles = (picked: FileList | File[] | null): void => {
    if (!picked || isDisabled()) return;
    const incoming = Array.from(picked);
    if (incoming.length === 0) return;

    const accepted: UploadEntry[] = [];
    for (const file of incoming) {
      if (maxSize !== undefined && file.size > maxSize) {
        const error = new Error(
          t("sp.fileTooLarge", { name: file.name, max: formatFileSize(maxSize) })(),
        );
        onError?.(error, file);
        continue;
      }
      if (!matchesAccept(file, accept)) {
        const error = new Error(
          t("sp.fileInvalidType", { name: file.name })(),
        );
        onError?.(error, file);
        continue;
      }
      accepted.push({
        id: ++counter,
        file,
        preview: file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined,
        status: "pending",
      });
    }
    if (accepted.length === 0) return;

    const current = entries();
    if (!multiple) current.forEach(revoke);
    entries(multiple ? [...current, ...accepted] : accepted.slice(-1));
    emitFiles();
    accepted.forEach((entry) => void uploadEntry(entry));
  };

  const remove = (id: number): void => {
    const target = entries().find((entry) => entry.id === id);
    if (target) revoke(target);
    entries(entries().filter((entry) => entry.id !== id));
    emitFiles();
  };

  onMount(() => () => {
    entries().forEach(revoke);
  });

  if (files && files.length > 0) addFiles(files);

  const input = h("input", {
    type: "file",
    class: "sp-file-upload-input",
    accept,
    multiple,
    tabindex: "-1",
    "aria-hidden": "true",
    onchange: () => {
      addFiles(input.files);
      input.value = "";
    },
  }) as HTMLInputElement;

  const dropzone = h(
    "button",
    {
      type: "button",
      class: () => cn("sp-file-upload-dropzone", dragOver() && "is-dragover"),
      disabled: isDisabled,
      onclick: () => {
        if (!isDisabled()) input.click();
      },
      ondragover: (e: DragEvent) => {
        e.preventDefault();
        if (!isDisabled()) dragOver(true);
      },
      ondragleave: () => dragOver(false),
      ondrop: (e: DragEvent) => {
        e.preventDefault();
        dragOver(false);
        if (!isDisabled()) addFiles(e.dataTransfer?.files ?? null);
      },
    },
    [
      UPLOAD_ICON(),
      label || hint
        ? h("span", { class: "sp-file-upload-copy" }, [
            label ? h("span", { class: "sp-file-upload-label" }, label) : null,
            hint ? h("span", { class: "sp-file-upload-hint" }, hint) : null,
          ])
        : null,
    ],
  );

  const renderEntry = (entry: UploadEntry): Element =>
    FileChip({
      variant: "row",
      file: {
        name: entry.file.name,
        size: entry.file.size,
        mime: entry.file.type,
        status: entry.status,
        error: entry.error,
      },
      preview: entry.preview,
      onRemove: () => remove(entry.id),
    });

  const list = h("div", { class: "sp-file-upload-list" }, () =>
    entries().map((entry) => renderEntry(entry)),
  );

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-file-upload", cls),
      "data-disabled": () => (isDisabled() ? "" : undefined),
    },
    [input, dropzone, list],
  );
}
