import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { readProp } from "../core/props.ts";
import { t } from "../lang/index.ts";

export type EmptyVariant = "default" | "outline";

export interface EmptyProps {
  /** Media above the title: an icon, an Avatar, an emoji… `null` hides the media slot. */
  icon?: Child | null;
  /** Main line. Defaults to the i18n `ig.empty` message; `null` hides it. */
  title?: Child | null;
  /** Supporting text below the title. */
  description?: Child;
  /** Action row: buttons, links, any content. */
  action?: Child;
  /** `outline` draws a border around the whole block. */
  variant?: PropValue<EmptyVariant>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Empty — empty-state block: media, title, description and actions. */
export function Empty(props: EmptyProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as EmptyProps; }
  const { icon, title, description, action, variant, class: cls, ...rest } = props as EmptyProps;

  const internalClass = (): string =>
    cn("ig-empty", readProp(variant) === "outline" && "ig-empty--outline");

  const mediaNode = (): Child =>
    icon === null || icon === undefined
      ? null
      : h("div", { class: "ig-empty-media" }, icon);

  const titleNode = (): Child => {
    if (title === null || title === false) return null;
    return h("div", { class: "ig-empty-title" }, title ?? t("ig.empty"));
  };

  const descriptionNode = (): Child =>
    description == null || description === false
      ? null
      : h("div", { class: "ig-empty-description" }, description);

  const actionNode = (): Child =>
    action == null || action === false
      ? null
      : h("div", { class: "ig-empty-action" }, action);

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(internalClass, cls),
    },
    [mediaNode, titleNode, descriptionNode, actionNode, ...children],
  );
}