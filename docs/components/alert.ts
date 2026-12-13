import { Alert } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const alertProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  title: v.variant === "destructive" ? "Connection error" : "New version available",
  description:
    v.variant === "destructive"
      ? "Could not contact the server."
      : "SigPro 2.2 includes performance improvements.",
  ...(v.icon === "false" ? { icon: null } : {}),
});

export const alertPage: ComponentPage = {
  id: "alert",
  title: "Alert",
  description: "Inline notices, with a destructive variant.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [{ value: "default" }, { value: "destructive" }],
      },
      {
        id: "icon",
        label: "Icon",
        values: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      },
    ],
    render: (v) => div({ class: "max-w-104" }, [Alert(alertProps(v))]),
    code: (v) => `Alert(${propsCode(alertProps(v))})`,
  },
  examples: [
    {
      title: "Both variants",
      code: `Alert({ title: "New version available", description: "…" })
Alert({ variant: "destructive", title: "Connection error", description: "…" })`,
      element: [
        Alert({
          title: "New version available",
          description: "SigPro 2.2 includes performance improvements.",
        }),
        Alert({
          variant: "destructive",
          title: "Connection error",
          description:
            "Could not contact the server. Try again in a few seconds.",
        }),
      ],
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "destructive"',
      default: '"default"',
      description: "Notice tone.",
    },
    {
      name: "title / description",
      type: "Child",
      description: "Notice content.",
    },
    {
      name: "icon",
      type: "Child | null",
      description: "Replaces the default icon; null hides it.",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
