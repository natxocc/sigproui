import { Avatar } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const avatarProps = (v: Record<string, string>): Record<string, unknown> => ({
  alt: "Ada Lovelace",
  ...(v.size !== "default" ? { size: v.size } : {}),
  ...(v.broken === "true" ? { src: "/does-not-exist.jpg" } : {}),
});

export const avatarPage: ComponentPage = {
  id: "avatar",
  title: "Avatar",
  description: "Image with automatic initials or custom text fallback.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [{ value: "default" }, { value: "sm" }, { value: "lg" }],
      },
      {
        id: "broken",
        label: "Broken image",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Simulates a failed image to show the text.",
      },
    ],
    render: (v) => Avatar(avatarProps(v)),
    code: (v) => `Avatar(${propsCode(avatarProps(v))})`,
  },
  examples: [
    {
      title: "Initials and custom text",
      code: `Avatar({ alt: "Ada Lovelace" })
Avatar({ alt: "", text: "+3" })`,
      element: div({ class: "flex items-center gap-2" }, [
        Avatar({ alt: "Ada Lovelace" }),
        Avatar({ alt: "", text: "+3" }),
      ]),
    },
  ],
  options: [
    {
      name: "src",
      type: "string",
      description: "Image URL.",
    },
    {
      name: "alt",
      type: "string",
      description: "Alt text; its initials are shown without an image.",
    },
    {
      name: "text",
      type: "string",
      description:
        "Text shown without an image (initials, +3, emoji…); defaults to initials from alt.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      description: "Avatar size.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
