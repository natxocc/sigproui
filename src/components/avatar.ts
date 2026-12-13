import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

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
  const { src, alt = "", fallback, size = "default", class: cls, ...rest } =
    props;

  const root = h(
    "span",
    {
      ...rest,
      class: mergeClass(
        cn("sp-avatar", size !== "default" && `sp-avatar--${size}`),
        cls,
      ),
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
