import { Button } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const variants = [
  "default",
  "secondary",
  "info",
  "success",
  "warning",
  "error",
  "outline",
  "ghost",
  "link",
] as const;
const sizes = ["sm", "lg", "icon"] as const;

const buttonProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  ...(v.size ? { size: v.size } : {}),
  ...(v.size === "icon" ? { "aria-label": "Favorite" } : {}),
  ...(v.disabled === "true" ? { disabled: true } : {}),
});

const buttonLabel = (v: Record<string, string>): string =>
  v.size === "icon" ? "★" : "Button";

export const buttonPage: ComponentPage = {
  id: "button",
  title: "Button",
  description:
    "Self-styled button with nine variants and five sizes. Consumers don't write classes.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: variants.map((value) => ({ value })),
        hint: "Visual style: background color, border, and text.",
      },
      {
        id: "size",
        label: "Size",
        values: [
          { value: "", label: "standard" },
          ...sizes.map((value) => ({ value })),
        ],
        default: "",
        hint: "Button height, padding, and typography.",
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
    render: (v) => Button(buttonProps(v), buttonLabel(v)),
    code: (v) =>
      `Button(${propsCode(buttonProps(v))}, ${JSON.stringify(buttonLabel(v))})`,
  },
  examples: [
    {
      title: "All variants",
      code: `Button({ variant: "default" }, "Default")
Button({ variant: "secondary" }, "Secondary")
Button({ variant: "info" }, "Info")
Button({ variant: "success" }, "Success")
Button({ variant: "warning" }, "Warning")
Button({ variant: "error" }, "Error")
Button({ variant: "outline" }, "Outline")
Button({ variant: "ghost" }, "Ghost")
Button({ variant: "link" }, "Link")`,
      element: div(
        { class: "flex flex-wrap items-center gap-2" },
        variants.map((variant) => Button({ variant }, variant)),
      ),
    },
    {
      title: "Sizes",
      code: `Button({ size: "sm" }, "Small")
Button({}, "Default")
Button({ size: "lg" }, "Large")
Button({ size: "icon", "aria-label": "Favorite" }, "★")
Button({ disabled: true }, "Disabled")`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Button({ size: "sm" }, "Small"),
        Button({}, "Default"),
        Button({ size: "lg" }, "Large"),
        Button({ size: "icon", "aria-label": "Favorite" }, "★"),
        Button({ disabled: true }, "Disabled"),
      ]),
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "secondary" | "info" | "success" | "warning" | "error" | "outline" | "ghost" | "link"',
      default: '"default"',
      description: "Visual style of the button.",
    },
    {
      name: "size",
      type: '"sm" | "default" | "lg" | "icon"',
      description: "Height, padding, and typography. Omit for the standard size.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables interaction and reduces opacity.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
    {
      name: "onclick, onpointerdown…",
      type: "Event handlers",
      description: "Any DOM listener is forwarded to the button.",
    },
  ],
};
