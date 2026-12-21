import { h } from "sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export type AvatarPresence = "online" | "away" | "offline" | (string & {});

export interface AvatarProps {
  src?: string;
  alt?: string;
  /** Text shown without an image (initials, "+3", emoji…); defaults to initials from `alt`. */
  text?: string;
  size?: PropValue<"sm" | "default" | "lg">;
  /** Presence dot anchored to the avatar corner. */
  presence?: PropValue<AvatarPresence>;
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
  const { src, alt = "", text, size, presence, class: cls, ...rest } =
    props;

  const internal = (): string => {
    const value = readProp(size);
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

  const avatar = h(
    "span",
    {
      ...rest,
      class: mergeClass(internal, presence === undefined ? cls : undefined),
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

  if (presence === undefined) return avatar;

  return h("span", { class: mergeClass("sp-avatar-wrap", cls) }, [
    avatar,
    h("span", {
      class: () => {
        const p = readProp(presence);
        return p ? cn("sp-presence-dot", `sp-presence-dot--${p}`) : "sp-presence-dot";
      },
      hidden: () => !readProp(presence),
      "aria-hidden": "true",
    }),
  ]);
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
