import type { ComponentPage } from "./page.ts";

export const colorHelperPage: ComponentPage = {
  id: "helpers-color",
  title: "Color",
  description:
    "Hex color helpers shared by Color and ColorPicker. normalizeHex accepts #rgb, rgb, #rrggbb and rrggbb, returning uppercase #RRGGBB or null when invalid.",
  demos: [
    {
      id: "normalize",
      label: "normalizeHex",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DEFAULT_COLOR, Input, normalizeHex } from "ignaui";

const raw = signal("#abc");

return div({ class: "flex flex-col gap-3 items-start" }, [
  Input({
    value: () => raw(),
    oninput: (e) => raw(e.target.value),
    placeholder: "#7C3AED",
  }),
  p(() => "normalizeHex: " + (normalizeHex(raw()) ?? "null (invalid)")),
  p({ class: "demo-desc" }, () => "DEFAULT_COLOR = " + DEFAULT_COLOR),
]);`,
    },
  ],
  props: [
    {
      name: "normalizeHex(value)",
      type: "(value: string) => string | null",
      description:
        "Normalizes a hex color to uppercase #RRGGBB. Adds a missing #, expands #rgb shorthand and returns null for anything else.",
    },
    {
      name: "DEFAULT_COLOR",
      type: "string",
      description: "Default seed color shared by Color and ColorPicker (#7C3AED).",
    },
  ],
};
