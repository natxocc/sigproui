import { h, signal } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { readProp } from "../core/props.ts";
import { fold } from "../core/text.ts";
import { t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import { createPopup } from "./_popup.ts";
import { createSelection } from "./_selection.ts";
import { Command, type CommandItem } from "./command.ts";
import { Icon } from "./icon.ts";

export type ComboboxSize = "sm" | "default" | "lg";

export interface ComboboxItem {
  value: string;
  label: string;
  disabled?: boolean;
}

interface ComboboxSharedProps {
  /** Options list; accepts a getter to swap the list reactively (remote search). */
  items: PropValue<ComboboxItem[]>;
  placeholder?: string;
  searchPlaceholder?: string;
  empty?: string;
  size?: PropValue<ComboboxSize>;
  class?: PropValue<string>;
  /** Lets the user add values that are not in `items`. */
  creatable?: boolean;
  /** Called with the new value after the user creates it. */
  onCreate?: (value: string) => void;
  /** Label of the create row. Defaults to `Crear «value»`. */
  createLabel?: (value: string) => string;
  /** Notified on every query change with the raw text (not debounced). */
  onQueryChange?: (query: string) => void;
  /** Remote search: called with the query text (debounced ~250 ms). When set,
   * local filtering is disabled — the panel shows exactly what `items` holds. */
  onSearch?: (query: string) => void;
  /** Shows a loading message instead of the empty one while fetching. */
  loading?: PropValue<boolean>;
  [key: string]: unknown;
}

export interface ComboboxSingleProps extends ComboboxSharedProps {
  multiple?: false;
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
}

export interface ComboboxMultipleProps extends ComboboxSharedProps {
  multiple: true;
  value?: PropValue<string[] | null>;
  onValueChange?: (value: string[]) => void;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

const comboboxStyles = cva("sp-combobox-trigger", {
  variants: {
    size: {
      sm: "sp-combobox--sm",
      lg: "sp-combobox--lg",
    },
  },
});

const CHEVRON = (): Element => Icon({ name: "chevron-down", size: 16 });

/** Combobox — searchable Select built on Command. */
/** Debounce applied to `onSearch` before it reaches the app (ms). */
const SEARCH_DEBOUNCE_MS = 250;

export function Combobox(props: ComboboxProps): Element {
  const {
    items,
    value,
    onValueChange,
    multiple = false,
    creatable = false,
    onCreate,
    createLabel,
    placeholder,
    searchPlaceholder,
    empty,
    size,
    onQueryChange,
    onSearch,
    loading,
    class: cls,
    ...rest
  } = props;

  const { state, currentArray, isSelected, hasValue, toggle } = createSelection({
    value: value as PropValue<string | string[] | null> | undefined,
    multiple,
    onValueChange: onValueChange as ((value: string | string[]) => void) | undefined,
  });

  // Values created by the user stay in the list across openings and remote swaps.
  const created = signal<CommandItem[]>([]);
  let popup!: ReturnType<typeof createPopup>;

  /** Row click: single selects and closes; multiple toggles, panel stays open. */
  const pick = (val: string): void => {
    if (!multiple) {
      state.write(val);
      popup.setOpen(false);
      return;
    }
    toggle(val);
  };

  /** Command rows: prop items (reactive getter) + user-created values. */
  const commandItems = (): CommandItem[] => {
    const base: CommandItem[] = readProp(items).map((item) => ({
      value: item.value,
      label: item.label,
      disabled: item.disabled,
      checked: multiple && isSelected(item.value),
      onSelect: pick,
    }));
    for (const c of created()) {
      const dup = base.some(
        (i) => fold(i.value) === fold(c.value) || fold(i.label) === fold(c.label),
      );
      if (!dup) base.push({ ...c, onSelect: pick });
    }
    return base;
  };

  const createItem = (raw: string): void => {
    const value = raw.trim();
    if (!value) return;

    const existing = commandItems().find(
      (item) =>
        fold(item.value) === fold(value) || fold(item.label) === fold(value),
    );
    if (existing) {
      pick(existing.value);
      return;
    }

    created([...created(), { value, label: value }]);
    if (multiple) {
      const cur = currentArray();
      state.write(cur.includes(value) ? cur : [...cur, value]);
    } else {
      pick(value);
    }
    onCreate?.(value);
  };

  // value → label, so selected labels survive when remote results replace items.
  const labelCache = new Map<string, string>();

  const labelOf = (val: string): string => {
    const found = commandItems().find((i) => i.value === val);
    if (found) {
      labelCache.set(val, found.label);
      return found.label;
    }
    return labelCache.get(val) ?? val;
  };

  /** Trigger text: single → one label; multiple → labels joined by ", ". */
  const label = (): string => {
    if (multiple) {
      const vals = currentArray();
      if (!vals.length) return placeholder ?? "";
      return vals.map(labelOf).join(", ");
    }
    const current = state.read();
    if (current == null) return placeholder ?? "";
    return labelOf(current as string);
  };

  // Debounced remote search; the timer is cleaned up on unmount.
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  const handleQueryChange = (raw: string): void => {
    onQueryChange?.(raw);
    if (!onSearch) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => onSearch(raw.trim()), SEARCH_DEBOUNCE_MS);
  };

  const isLoading = (): boolean => Boolean(readProp(loading));

  /** Empty-list message: the i18n "Loading…" while fetching. */
  const emptyMsg = (): string => {
    if (isLoading()) return t("sp.loading")();
    return empty ?? t("sp.noResults")();
  };

  const panel = h(
    "div",
    { class: "sp-combobox-panel" },
    Command({
      items: commandItems,
      placeholder: searchPlaceholder,
      empty: emptyMsg,
      filter: !onSearch,
      onQueryChange: handleQueryChange,
      clearQueryOnSelect: !multiple,
      onCreate: creatable ? createItem : undefined,
      createLabel,
    }),
  ) as HTMLElement;

  popup = createPopup({
    trigger: (api) =>
      h(
        "button",
        {
          type: "button",
          ...rest,
          class: mergeClass(comboboxStyles({ size }), cls),
          role: "combobox",
          "aria-haspopup": "listbox",
          "aria-expanded": () => (api.open() ? "true" : "false"),
          onkeydown: (e: KeyboardEvent) => {
            if ((e.key === "ArrowDown" || e.key === "Enter") && !api.open()) {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                api.setOpen(true);
              }
            }
          },
        },
        [
          h("span", {
            class: () => (hasValue() ? "sp-combobox-value" : "sp-combobox-placeholder"),
          }, label),
          CHEVRON(),
        ],
      ) as HTMLButtonElement,
    content: panel,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    matchWidth: true,
    focusOnOpen: true,
    toggleOnClick: true,
  });

  onCleanup(popup.root, () => clearTimeout(searchTimer));
  return popup.root;
}
