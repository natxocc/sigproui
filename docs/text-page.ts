import type { ComponentPage } from "./page.ts";

export const textPage: ComponentPage = {
  id: "helpers-text",
  title: "Text & math",
  description: "Small UI helpers for accent-insensitive matching and numeric clamping.",
  demos: [
    {
      id: "fold",
      label: "fold & clamp",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { clamp, fold, Input } from "ignaui";

const text = signal("García");
const value = signal(15);

return div({ class: "flex flex-col gap-3 items-start" }, [
  Input({ value: () => text(), oninput: (e) => text(e.target.value) }),
  Input({ type: "number", value, oninput: (e) => value(Number(e.target.value)) }),
  p(() => "fold: " + fold(text())),
  p(() => "clamp(0, 10): " + clamp(value(), 0, 10)),
]);`,
    },
  ],
  props: [
    {
      name: "fold(text)",
      type: "(text: string) => string",
      description:
        "Case- and accent-insensitive matching key: strips diacritics (NFD) and lowercases, so \"García\" and \"garcia\" compare equal. Note: ñ folds to n.",
    },
    {
      name: "clamp(n, min, max)",
      type: "(n: number, min: number, max: number) => number",
      description: "Clamps n to the inclusive range [min, max].",
    },
  ],
};
