import { Marker, MarkerContent, MarkerIcon, Spinner } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const markerProps = (v: Record<string, string>): Record<string, unknown> => ({
  ...(v.variant !== "default" ? { variant: v.variant } : {}),
});

export const markerPage: ComponentPage = {
  id: "marker",
  title: "Marker",
  description:
    "Inline notes, bordered rows, and labeled separators for conversations.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [
          { value: "default" },
          { value: "border" },
          { value: "separator" },
        ],
        hint: "border adds a bottom line; separator centers with lines on both sides.",
      },
    ],
    render: (v) =>
      div({ class: "w-full max-w-104" }, [
        Marker(markerProps(v), MarkerContent({}, "Today")),
      ]),
    code: (v) => `Marker(${propsCode(markerProps(v))}, MarkerContent({}, "Today"))`,
  },
  examples: [
    {
      title: "With icon and status",
      code: `Marker({}, MarkerIcon({}, "✓"), MarkerContent({}, "Explored 4 files"))

Marker({ role: "status" },
  MarkerIcon({}, Spinner({ size: "sm" })),
  MarkerContent({}, "Compacting conversation"))`,
      element: div(
        { class: "flex flex-col gap-4 w-full max-w-120" },
        [
          Marker({}, MarkerIcon({}, "✓"), MarkerContent({}, "Explored 4 files")),
          Marker(
            { role: "status" },
            MarkerIcon({}, Spinner({ size: "sm" })),
            MarkerContent({}, "Compacting conversation"),
          ),
        ],
      ),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "border" | "separator"',
      default: '"default"',
      description: "Style of the row.",
    },
    {
      name: "MarkerIcon",
      type: "slot",
      description: "Decorative icon on the left.",
    },
    {
      name: "MarkerContent",
      type: "slot",
      description: "Note text.",
    },
  ],
};
