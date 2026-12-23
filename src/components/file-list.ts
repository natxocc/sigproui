import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { readProp } from "../core/props.ts";
import { mergeClass } from "../core/cn.ts";
import { FileChip } from "./_file-chip.ts";
import type { FileItem, FileSize } from "./_file-chip.ts";
import { Button } from "./button.ts";
import { Icon } from "./icon.ts";
import { t } from "../lang/index.ts";

export type { FileItem };
export type { FileSize };

export interface FileListProps {
  /** Files/attachments to render. */
  files: PropValue<FileItem[]>;
  /** `rows` for compose/upload lists, `chips` for inline attachments. Default `rows`. */
  variant?: PropValue<"rows" | "chips">;
  /** Control size matching Input/Button; rows/chips adopt the control font/padding. Omit for the standard look. */
  size?: PropValue<FileSize>;
  /** Show a remove action per item. */
  removable?: PropValue<boolean>;
  onRemove?: (file: FileItem, index: number) => void;
  /** Download handler when the item has no `href`. */
  onDownload?: (file: FileItem, index: number) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * FileList — attachment/upload list built on the shared file chip.
 * Reused by Mail (composer and reading pane) and Chat/Message.
 */
export function FileList(props: FileListProps): Element {
  const {
    files,
    variant = "rows",
    size,
    removable = false,
    onRemove,
    onDownload,
    class: cls,
    ...rest
  } = props;

  const list = (): FileItem[] => {
    const value = readProp(files);
    return Array.isArray(value) ? value : [];
  };
  const isRemovable = (): boolean => Boolean(readProp(removable));

  const row = (file: FileItem, index: number, mode: "rows" | "chips"): Element => {
    const chip = FileChip({
      file,
      variant: mode === "chips" ? "chip" : "row",
      size: readProp(size),
      onRemove: mode === "rows" && (isRemovable() || onRemove)
        ? () => onRemove?.(file, index)
        : undefined,
    });
    const actions: Element[] = [];
    if (mode === "chips") {
      if (isRemovable() || onRemove) {
        actions.push(
          Button({
            variant: "ghost",
            size: "icon",
            class: "sp-file-list-remove",
            "aria-label": t("sp.removeFile", { name: file.name }),
            onclick: (e: MouseEvent) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove?.(file, index);
            },
          }, Icon({ name: "x", size: 12 })),
        );
      }
    } else if (file.href == null && onDownload && file.status !== "uploading") {
      actions.push(
        Button({
          variant: "ghost",
          size: "icon",
          class: "sp-file-list-download",
          "aria-label": t("sp.download"),
          onclick: () => onDownload(file, index),
        }, Icon({ name: "download", size: 14 })),
      );
    }
    return h(
      "div",
      { class: "sp-file-list-item", "data-variant": mode },
      actions.length ? [chip, ...actions] : chip,
    );
  };

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-file-list", cls),
      role: "list",
      "data-variant": () => readProp(variant, "rows") ?? "rows",
      "data-size": () => readProp(size),
    },
    () => {
      const mode = readProp(variant, "rows") ?? "rows";
      return list().map((file, index) => row(file, index, mode));
    },
  );
}
