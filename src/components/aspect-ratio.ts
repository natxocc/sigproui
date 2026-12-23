import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface AspectRatioProps {
  /** Width / height ratio. Default 16 / 9. */
  ratio?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** AspectRatio — keeps its content at a fixed ratio. */
export function AspectRatio(props: AspectRatioProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AspectRatioProps; }
  const { ratio = 16 / 9, class: cls, ...rest } = props as AspectRatioProps;
  return h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-aspect-ratio", cls),
      style: `aspect-ratio: ${ratio}`,
    },
    h("div", { class: "ig-aspect-ratio-inner" }, children),
  );
}
