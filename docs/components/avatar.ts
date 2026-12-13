import { Avatar, AvatarGroup, AvatarGroupCount } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const avatarProps = (v: Record<string, string>): Record<string, unknown> => ({
  alt: "Ada Lovelace",
  size: v.size,
  ...(v.fallback === "true" ? { src: "/does-not-exist.jpg" } : {}),
});

export const avatarPage: ComponentPage = {
  id: "avatar",
  title: "Avatar",
  description: "Image with initials fallback and overlapping groups.",
  playground: {
    options: [
      {
        id: "size",
        label: "Size",
        values: [{ value: "sm" }, { value: "default" }, { value: "lg" }],
        default: "default",
      },
      {
        id: "fallback",
        label: "Force fallback",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Uses a broken image to show the initials.",
      },
    ],
    render: (v) => Avatar(avatarProps(v)),
    code: (v) => `Avatar(${propsCode(avatarProps(v))})`,
  },
  examples: [
    {
      title: "Avatar group",
      code: `AvatarGroup({ "aria-label": "Team" },
  Avatar({ alt: "Ada Lovelace", size: "sm" }),
  Avatar({ alt: "Alan Turing", size: "sm" }),
  Avatar({ alt: "Grace Hopper", size: "sm" }),
  AvatarGroupCount({ size: "sm" }, "+3"))`,
      element: AvatarGroup(
        { "aria-label": "Team" },
        Avatar({ alt: "Ada Lovelace", size: "sm" }),
        Avatar({ alt: "Alan Turing", size: "sm" }),
        Avatar({ alt: "Grace Hopper", size: "sm" }),
        AvatarGroupCount({ size: "sm" }, "+3"),
      ),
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
      description: "Alt text; its initials are the fallback.",
    },
    {
      name: "fallback",
      type: "string",
      description: "Custom fallback text.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Avatar size.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
