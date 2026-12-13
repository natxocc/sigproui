import { Toggle } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const toggleProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  size: v.size,
  ...(v.pressed === "true" ? { pressed: true } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

export const togglePage: ComponentPage = {
  id: "toggle",
  title: "Toggle",
  description: "Two-state button (aria-pressed).",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [{ value: "default" }, { value: "outline" }],
      },
      {
        id: "size",
        label: "Size",
        values: [{ value: "sm" }, { value: "default" }, { value: "lg" }],
        default: "default",
      },
      {
        id: "pressed",
        label: "Pressed",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
      {
        id: "disabled",
        label: "Disabled",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
      },
    ],
    render: (v) => Toggle(toggleProps(v), "★ Favorite"),
    code: (v) => `Toggle(${propsCode(toggleProps(v))}, "★ Favorite")`,
  },
  options: [
    {
      name: "pressed",
      type: "boolean | (() => boolean)",
      description: "Controlled (reactive getter) or initial state.",
    },
    {
      name: "onPressedChange",
      type: "(pressed: boolean) => void",
      description: "Called when the state changes.",
    },
    {
      name: "variant",
      type: '"default" | "outline"',
      default: '"default"',
      description: "Visual style.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg"',
      default: '"default"',
      description: "Button size.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables interaction.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; merged with the internal ones.",
    },
  ],
};
