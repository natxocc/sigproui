import { h } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { formatFileSize } from "../core/format.ts";
import { t } from "../lang/index.ts";
import { Icon } from "./icon.ts";

export type FileStatus = "pending" | "uploading" | "done" | "error";

/** Control-size scale shared with Input/Button (`sm | default | lg`). */
export type FileSize = "sm" | "default" | "lg";

/** Shared metadata for attachment chips (Message) and upload rows (FileUpload). */
export interface FileItem {
  name: string;
  /** Byte count, shown humanized (KB/MB/…). */
  size?: number;
  mime?: string;
  /** When present a chip renders as a download link. */
  href?: string;
  /** Upload state (row variant). */
  status?: FileStatus;
  error?: string;
  /** Upload progress percentage (row variant, optional). */
  progress?: number;
}

export interface FileChipProps {
  file: FileItem;
  /** `chip` renders an inline attachment chip; `row` an upload row. */
  variant?: "chip" | "row";
  /** Control size (matches Input/Button). Omit for the standard look. */
  size?: FileSize;
  /** Preview thumbnail URL (row variant). */
  preview?: string;
  /** Remove button handler (row variant). */
  onRemove?: () => void;
  class?: string;
}

/**
 * Internal presentation for files: Message's inline attachment chip and
 * FileUpload's upload row. State, validation and upload remain in FileUpload.
 */
export function FileChip(props: FileChipProps): Element {
  const { file, variant = "chip", size, preview, onRemove, class: cls } = props;

  if (variant === "chip") {
    const tag = file.href != null ? "a" : "span";
    return h(
      tag,
      {
        class: mergeClass("ig-message-file", cls),
        "data-size": size,
        href: file.href,
        download: file.href != null ? "" : undefined,
      },
      [
        h("span", { class: "ig-message-file-name" }, file.name),
        ...(file.size != null
          ? [
              h(
                "span",
                { class: "ig-message-file-size" },
                formatFileSize(file.size),
              ),
            ]
          : []),
      ],
    );
  }

  const status = file.status;
  return h(
    "div",
    {
      class: mergeClass("ig-file-upload-item", cls),
      "data-status": status,
      "data-size": size,
    },
    [
      h(
        "span",
        { class: "ig-file-upload-thumb" },
        preview ? h("img", { src: preview, alt: "" }) : Icon({ name: "file", size: 24 }),
      ),
      h("span", { class: "ig-file-upload-meta" }, [
        h(
          "span",
          { class: "ig-file-upload-name", title: file.name },
          file.name,
        ),
        h(
          "span",
          { class: "ig-file-upload-size" },
          formatFileSize(file.size ?? 0),
        ),
        status === "error" && file.error
          ? h("span", { class: "ig-file-upload-error" }, file.error)
          : null,
      ]),
      status === "uploading"
        ? h("span", {
            class: "ig-file-upload-spinner",
            role: "status",
            "aria-label": t("ig.uploading"),
          })
        : status === "done"
          ? h(
              "span",
              {
                class: "ig-file-upload-status is-done",
                "aria-label": t("ig.uploaded"),
              },
              Icon({ name: "circle-check", size: 24 }),
            )
          : status === "error"
            ? h(
                "span",
                {
                  class: "ig-file-upload-status is-error",
                  "aria-label": t("ig.uploadError"),
                },
                Icon({ name: "circle-alert", size: 24 }),
              )
            : null,
      onRemove
        ? h(
            "button",
            {
              type: "button",
              class: "ig-file-upload-remove",
              "aria-label": t("ig.removeFile", { name: file.name }),
              onclick: onRemove,
            },
            Icon({ name: "x", size: 24 }),
          )
        : null,
    ],
  );
}
