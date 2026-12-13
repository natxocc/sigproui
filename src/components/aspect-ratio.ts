import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface AspectRatioProps {
  /** Width / height ratio. Default 16 / 9. */
  ratio?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** AspectRatio — keeps its content at a fixed ratio. */
export function AspectRatio(
  props: AspectRatioProps = {},
  ...children: Child[]
): Element {
  const { ratio = 16 / 9, class: cls, ...rest } = props;
  return h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-aspect-ratio", cls),
      style: `aspect-ratio: ${ratio}`,
    },
    h("div", { class: "sp-aspect-ratio-inner" }, children),
  );
}
