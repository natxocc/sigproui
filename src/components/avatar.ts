import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { isChildArg, flattenChildren } from "../core/args.ts";

export type AvatarPresence = "online" | "busy" | "away" | "offline" | (string & {});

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
    return cn("ig-avatar", value && value !== "default" && `ig-avatar--${value}`);
  };

  const fallbackEl = h(
    "span",
    {
      class: "ig-avatar-fallback",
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
            class: "ig-avatar-img",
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

  return h("span", { class: mergeClass("ig-avatar-wrap", cls) }, [
    avatar,
    h("span", {
      class: () => {
        const p = readProp(presence);
        return p ? cn("ig-presence-dot", `ig-presence-dot--${p}`) : "ig-presence-dot";
      },
      hidden: () => !readProp(presence),
      "aria-hidden": "true",
    }),
  ]);
}

export interface AvatarGroupProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** AvatarGroup — overlapping avatars for teams, participants, etc. */
export function AvatarGroup(props: AvatarGroupProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AvatarGroupProps; }
  const { class: cls, ...rest } = props as AvatarGroupProps;
  const body = flattenChildren(children);
  return h(
    "div",
    { role: "group", ...rest, class: mergeClass("ig-avatar-group", cls) },
    body,
  );
}
