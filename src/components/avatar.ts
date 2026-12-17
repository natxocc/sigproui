import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface AvatarProps {
  src?: string;
  alt?: string;
  /** Text shown without an image (initials, "+3", emoji…); defaults to initials from `alt`. */
  text?: string;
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
  const { src, alt = "", text, size, class: cls, ...rest } =
    props;

  const internal = (): string => {
    const value = typeof size === "function" ? (size as () => string)() : size;
    return cn("sp-avatar", value && value !== "default" && `sp-avatar--${value}`);
  };

  const fallbackEl = h(
    "span",
    {
      class: "sp-avatar-fallback",
      "aria-hidden": src ? "true" : undefined,
    },
    text ?? (initialsOf(alt) || "?"),
  );

  return h(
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
              fallbackEl.removeAttribute("aria-hidden");
              (e.target as HTMLImageElement).remove();
            },
          })
        : null,
      fallbackEl,
    ],
  );
}

export interface AvatarGroupProps {
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** AvatarGroup — overlapping avatars for teams, participants, etc. */
export function AvatarGroup(props: AvatarGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AvatarGroupProps; }
  const { children: propChildren, class: cls, ...rest } = props as AvatarGroupProps;
  const body = children.length > 0 ? children : (propChildren ?? []);
  return h(
    "div",
    { role: "group", ...rest, class: mergeClass("sp-avatar-group", cls) },
    body,
  );
}
