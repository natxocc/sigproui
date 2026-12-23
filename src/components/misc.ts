import { h } from "ignajs";
import type { PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";

export interface SkeletonProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Skeleton — loading placeholder with a pulse animation. */
export function Skeleton(props: SkeletonProps = {}): Element {
  const { class: cls, ...rest } = props;
  return h("div", { ...rest, class: mergeClass("ig-skeleton", cls) });
}
