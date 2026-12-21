import { h, signal } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { fold } from "../core/text.ts";
import { uid } from "../primitives/dom.ts";
import { Dialog } from "./dialog.ts";
import { Icon } from "./icon.ts";
import { highlightText } from "./_highlight.ts";
import { t } from "../lang/index.ts";

export interface CommandItem {
  value: string;
  label: string;
  group?: string;
  icon?: Child;
  shortcut?: string;
  disabled?: boolean;
  /** Marks the row as selected (check indicator); used by Combobox multiple. */
  checked?: boolean;
  /** Synthetic row rendered by the `onCreate` option. */
  create?: boolean;
  onSelect?: (value: string) => void;
}

export interface CommandProps {
  items: PropValue<CommandItem[]>;
  placeholder?: string;
  empty?: PropValue<string>;
  onSelect?: (value: string) => void;
  /** Adds a row for the typed value when no item matches it. */
  onCreate?: (value: string) => void;
  /** Label for that row. Defaults to `Crear «value»`. */
  createLabel?: (value: string) => string;
  /** Notified of every query change (raw text, before any debounce). */
  onQueryChange?: (query: string) => void;
  /** Set false when filtering is done externally (e.g. remote search). */
  filter?: boolean;
  /** Defaults true: selecting an item clears the query (and notifies "").
   * Set false to keep the typed text across selections (multiple mode). */
  clearQueryOnSelect?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const SEARCH_SVG = (): Element =>
  Icon({ name: "search", size: 16, class: "sp-command-search-icon" });

const PLUS_SVG = (): Element => Icon({ name: "plus", size: 14 });

const CHECK_SVG = (): Element => Icon({ name: "check", size: 16 });

/**
 * Command — searchable command palette. Plain inline component; wrap it with
 * CommandDialog for a modal palette.
 */
export function Command(props: CommandProps): Element {
  const {
    items,
    placeholder,
    empty,
    onSelect,
    onCreate,
    createLabel,
    onQueryChange,
    filter = true,
    clearQueryOnSelect = true,
    class: cls,
    ...rest
  } = props;

  const query = signal("");
  const active = signal(0);
  const listId = uid("sp-command");

  // `items` may be a getter (remote search replaces the list on every query).
  const currentItems = (): CommandItem[] =>
    readProp(items);

  const filtered = (): CommandItem[] => {
    const all = currentItems();
    const raw = query().trim();
    const q = fold(raw);
    // Accent- and case-insensitive match on label and value: typing "garcia"
    // finds "García" and vice versa. Skipped when filtering is external.
    const list =
      filter && q
        ? all.filter(
            (item) =>
              fold(item.label).includes(q) || fold(item.value).includes(q),
          )
        : all;

    if (!onCreate || !raw) return list;
    const exists = all.some(
      (item) => fold(item.label) === q || fold(item.value) === q,
    );
    if (exists) return list;

    return [
      ...list,
      {
        value: raw,
        label: createLabel ? createLabel(raw) : `Crear «${raw}»`,
        create: true,
        onSelect: onCreate,
      },
    ];
  };

  const choose = (item: CommandItem | undefined): void => {
    if (!item || item.disabled) return;
    item.onSelect?.(item.value);
    onSelect?.(item.value);
    if (clearQueryOnSelect && query()) {
      query("");
      active(0);
      onQueryChange?.("");
    }
  };

  const scrollActive = (): void => {
    requestAnimationFrame(() => {
      document
        .querySelector(`#${listId} .sp-command-item.is-active`)
        ?.scrollIntoView({ block: "nearest" });
    });
  };

  const move = (dir: 1 | -1): void => {
    const list = filtered();
    if (list.length === 0) return;
    let i = active();
    for (let step = 0; step < list.length; step++) {
      i = (i + dir + list.length) % list.length;
      if (!list[i]?.disabled) {
        active(i);
        scrollActive();
        return;
      }
    }
  };

  const edge = (from: "start" | "end"): void => {
    const list = filtered();
    const index =
      from === "start"
        ? list.findIndex((i) => !i.disabled)
        : list.map((i) => !i.disabled).lastIndexOf(true);
    if (index >= 0) {
      active(index);
      scrollActive();
    }
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      edge("start");
    } else if (e.key === "End") {
      e.preventDefault();
      edge("end");
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(filtered()[active()]);
    }
  };

  const renderList = (): Element => {
    const visible = filtered();
    if (visible.length === 0) {
      const msg = readProp(empty);
      return h("div", { class: "sp-command-empty" }, msg ?? t("sp.noResults"));
    }

    const nodes: Element[] = [];
    const rawQuery = query().trim();
    let lastGroup: string | undefined;
    visible.forEach((item, index) => {
      if (item.group && item.group !== lastGroup) {
        nodes.push(h("div", { class: "sp-command-heading" }, item.group));
        lastGroup = item.group;
      }
      nodes.push(
        h(
          "div",
          {
            role: "option",
            class: () =>
              cn(
                "sp-command-item",
                item.create && "is-create",
                active() === index && "is-active",
              ),
            "data-command-item": item.value,
            "data-disabled": item.disabled ? "" : undefined,
            "data-checked": item.checked ? "" : undefined,
            "aria-selected": () => (active() === index ? "true" : "false"),
            "aria-disabled": item.disabled ? "true" : undefined,
            onmousemove: () => {
              if (!item.disabled) active(index);
            },
            onclick: () => choose(item),
          },
          [
            item.create
              ? h("span", { class: "sp-command-icon" }, PLUS_SVG())
              : item.icon
                ? h("span", { class: "sp-command-icon" }, item.icon)
                : null,
            h(
              "span",
              { class: "sp-command-label" },
              highlightText(item.label, rawQuery, "sp-command-highlight") as Child,
            ),
            item.checked
              ? h("span", { class: "sp-command-check" }, CHECK_SVG())
              : null,
            item.shortcut
              ? h("span", { class: "sp-command-shortcut" }, item.shortcut)
              : null,
          ],
        ),
      );
    });

    return h(
      "div",
      { class: "sp-command-list", role: "listbox", id: listId },
      nodes,
    );
  };

  const input = h("input", {
    class: "sp-command-input",
    type: "search",
    placeholder,
    value: () => query(),
    "aria-controls": listId,
    "aria-autocomplete": "list",
    "data-autofocus": "",
    oninput: (e: Event) => {
      const raw = (e.target as HTMLInputElement).value;
      query(raw);
      active(0);
      onQueryChange?.(raw);
    },
    onkeydown: onKeyDown,
  });

  return h("div", { ...rest, class: mergeClass("sp-command", cls) }, [
    h("div", { class: "sp-command-input-wrap" }, [SEARCH_SVG(), input]),
    h("div", { class: "sp-command-content" }, () => renderList()),
  ]);
}

export interface CommandDialogProps extends CommandProps {
  open: import("@natxocc/sigpro").PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
}

/** CommandDialog — Command inside a Dialog; selecting an item closes it. */
export function CommandDialog(props: CommandDialogProps): Element {
  const { open, onOpenChange, onSelect, ...command } = props;
  return Dialog(
    {
      open,
      onOpenChange,
      showClose: false,
      class: "sp-command-dialog",
    },
    Command({
      ...command,
      onSelect: (value) => {
        onSelect?.(value);
        onOpenChange?.(false);
      },
    }),
  );
}
