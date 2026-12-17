import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface AvatarProps {
  src?: string;
  alt?: string;
  /** Custom fallback text; defaults to the alt initials. */
  fallback?: string;
  size?: PropValue<"sm" | "default" | "lg">;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const initialsOf = (text: string): string =>
  text
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

/** Avatar — image with automatic initials fallback. */
export function Avatar(props: AvatarProps = {}): Element {
  const { src, alt = "", fallback, size, class: cls, ...rest } =
    props;

  const internal = (): string => {
    const value = typeof size === "function" ? (size as () => string)() : size;
    return cn("sp-avatar", value && value !== "default" && `sp-avatar--${value}`);
  };

  const root = h(
    "span",
    {
      ...rest,
      class: mergeClass(internal, cls),
    },
    [
      src
        ? h("img", {
            class: "sp-avatar-img",
            src,
            alt,
            loading: "lazy",
            onerror: (e: Event) => {
              (e.target as HTMLImageElement).remove();
            },
          })
        : null,
      h(
        "span",
        { class: "sp-avatar-fallback", "aria-hidden": src ? "true" : undefined },
        fallback ?? initialsOf(alt) ?? "?",
      ),
    ],
  );

  return root;
}

export interface AvatarGroupProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** AvatarGroup — overlapping avatars for teams, participants, etc. */
export function AvatarGroup(props: AvatarGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AvatarGroupProps; }
  const { class: cls, ...rest } = props as AvatarGroupProps;
  return h(
    "div",
    { role: "group", ...rest, class: mergeClass("sp-avatar-group", cls) },
    children,
  );
}

export interface AvatarGroupCountProps {
  size?: PropValue<"sm" | "default" | "lg">;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** AvatarGroupCount — remaining participant count rendered as an avatar. */
export function AvatarGroupCount(props: AvatarGroupCountProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AvatarGroupCountProps; }
  const { size, class: cls, ...rest } = props as AvatarGroupCountProps;
  const internal = (): string => {
    const value = typeof size === "function" ? size() : size;
    return cn(
      "sp-avatar-group-count",
      value && `sp-avatar-group-count--${value}`,
    );
  };

  return h("span", { ...rest, class: mergeClass(internal, cls) }, children);
}
