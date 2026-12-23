import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { Avatar } from "./avatar.ts";
import type { AvatarProps } from "./avatar.ts";
import { Tag } from "./tag.ts";
import type { TagVariant } from "./tag.ts";

export interface ListTag {
  label: Child;
  variant?: PropValue<TagVariant>;
}

export type ListTagInput = string | ListTag;

/** Visual row fields shared by `Item` and `List` rows. */
export interface ItemContentProps {
  /** Primary line (title, name…). */
  title?: Child;
  /** Secondary line (subject, status…). */
  subtitle?: Child;
  /** Muted preview text. */
  description?: Child;
  /** Small labels rendered as `Tag`s. */
  tags?: ListTagInput[];
  /** Icons/content at the end of the subtitle line. */
  icons?: Child;
  /** Trailing slot for actions or extra content. */
  trailing?: Child;
  /** Extra content under the preview. */
  children?: Child;
  /** Emphasizes the row with a leading accent bar and stronger title/subtitle. */
  unread?: PropValue<boolean>;
  /** Disables interaction. */
  disabled?: boolean;
}

/** One row/content model used by Item and List. Every visual field accepts normal Child content. */
export interface ItemProps extends ItemContentProps {
  /** Avatar data (`AvatarProps`) or a custom node shown at the start. */
  leading?: AvatarProps | Child;
  /** Meta content at the end of the title line (time, date…). */
  meta?: Child;
  /** Marks the row as selected. */
  selected?: PropValue<boolean>;
  /** Adds interactive hover/cursor affordance. */
  interactive?: PropValue<boolean>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export const renderListTag = (tag: ListTagInput): Element =>
  typeof tag === "string" ? Tag({}, tag) : Tag({ variant: tag.variant }, tag.label);

/**
 * Item — composable row primitive: leading media, title/subtitle/description,
 * meta/icons, tags, trailing actions and extra content.
 *
 * Used by `List` internally and useful on its own for notifications, inbox rows,
 * activity feeds, file rows and search results.
 *
 *   Item({
 *     leading: { text: "AN", alt: "Ana" },
 *     title: "Ana López",
 *     subtitle: "Deploy finished",
 *     description: "The build is green and ready to ship.",
 *     meta: "10:24",
 *     unread: true,
 *   })
 */
export function Item(props: ItemProps = {}): Element {
  const {
    leading,
    title,
    subtitle,
    description,
    tags,
    meta,
    icons,
    trailing,
    children,
    unread,
    selected,
    disabled,
    interactive,
    class: cls,
    ...rest
  } = props;

  const leadingNode =
    leading != null && leading !== false
      ? h(
          "div",
          { class: "ig-list-avatar ig-item-leading" },
          isChildArg(leading) ? (leading as Child) : Avatar(leading as AvatarProps),
        )
      : null;

  const content: Child[] = [];
  const hasHeader = (title != null && title !== false) || (meta != null && meta !== false);
  if (hasHeader) {
    content.push(
      h("div", { class: "ig-list-header ig-item-header" }, [
        h("span", { class: "ig-list-title ig-item-title" }, title ?? ""),
        meta != null && meta !== false
          ? h("span", { class: "ig-list-time ig-item-meta" }, meta)
          : null,
      ]),
    );
  }

  const hasSubheader = (subtitle != null && subtitle !== false) || (icons != null && icons !== false);
  if (hasSubheader) {
    content.push(
      h("div", { class: "ig-list-subheader ig-item-subheader" }, [
        subtitle != null && subtitle !== false
          ? h("span", { class: "ig-list-subtitle ig-item-subtitle" }, subtitle)
          : null,
        icons != null && icons !== false
          ? h("span", { class: "ig-list-icons ig-item-icons" }, icons)
          : null,
      ]),
    );
  }

  if (description != null && description !== false) {
    content.push(h("div", { class: "ig-list-description ig-item-description" }, description));
  }
  if (tags && tags.length > 0) {
    content.push(h("div", { class: "ig-list-tags ig-item-tags" }, tags.map(renderListTag)));
  }
  if (children != null && children !== false) {
    content.push(h("div", { class: "ig-list-extra ig-item-extra" }, children));
  }

  const trailingNode =
    trailing != null && trailing !== false
      ? h("div", { class: "ig-list-actions ig-item-trailing" }, trailing)
      : null;

  const isInteractive = (): boolean => Boolean(readProp(interactive));
  const isUnread = (): boolean => Boolean(readProp(unread));
  const isSelected = (): boolean => Boolean(readProp(selected));

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        () => cn("ig-list-item ig-item", isInteractive() && "ig-item--interactive"),
        cls,
      ),
      "data-interactive": () => String(isInteractive()),
      "data-unread": () => String(isUnread()),
      "data-selected": () => String(isSelected()),
      "aria-disabled": disabled ? "true" : (rest["aria-disabled"] as string | undefined),
    },
    [leadingNode, h("div", { class: "ig-list-content ig-item-content" }, content), trailingNode].filter(Boolean),
  );
}
