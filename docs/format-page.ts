import type { ComponentPage } from "./page.ts";

export const formatPage: ComponentPage = {
  id: "helpers-format",
  title: "Format",
  description: "Small formatting helpers for display values.",
  demos: [
    {
      id: "file-size",
      label: "formatFileSize",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { formatFileSize } from "sigproui";

const values = [0, 512, 1536, 1048576, 2147483648, -1, NaN];

return div({ class: "flex flex-col gap-1" }, values.map((n) =>
  p(() => String(n) + " → " + (formatFileSize(n) || "(empty)")),
));`,
    },
  ],
  props: [
    {
      name: "formatFileSize(bytes)",
      type: "(bytes: number) => string",
      description:
        "Human-readable byte size using B/KB/MB/GB (one decimal above 1 KB). Returns \"\" for negative or non-finite values.",
    },
  ],
};
