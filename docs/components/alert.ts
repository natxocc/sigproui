import { Alert } from "../../src/index.ts";
import { div } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const copy: Record<string, { title: string; description: string }> = {
  success: {
    title: "Changes saved",
    description: "Your profile was updated successfully.",
  },
  warning: {
    title: "Storage almost full",
    description: "You have used 90% of your space.",
  },
  error: {
    title: "Connection error",
    description: "Could not contact the server.",
  },
};

const alertProps = (v: Record<string, string>): Record<string, unknown> => ({
  variant: v.variant,
  ...(v.style && v.style !== "default" ? { style: v.style } : {}),
  title: copy[v.variant ?? "default"]?.title ?? "New version available",
  description:
    copy[v.variant ?? "default"]?.description ??
    "SigPro 2.2 includes performance improvements.",
  ...(v.icon === "false" ? { icon: null } : {}),
});

export const alertPage: ComponentPage = {
  id: "alert",
  title: "Alert",
  description:
    "Inline notices with status variants: info, success, warning, and error.",
  playground: {
    options: [
      {
        id: "variant",
        label: "Variant",
        values: [
          { value: "default" },
          { value: "info" },
          { value: "success" },
          { value: "warning" },
          { value: "error" },
        ],
      },
      {
        id: "style",
        label: "Style",
        values: [
          { value: "default" },
          { value: "soft" },
          { value: "outline" },
        ],
        hint: "Soft tints the background; outline only borders.",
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
      title: "Status variants",
      code: `Alert({ title: "New version available", description: "…" })
Alert({ variant: "info", title: "Scheduled maintenance", description: "…" })
Alert({ variant: "success", title: "Changes saved", description: "…" })
Alert({ variant: "warning", title: "Storage almost full", description: "…" })
Alert({ variant: "error", title: "Connection error", description: "…" })`,
      element: [
        Alert({
          title: "New version available",
          description: "SigPro 2.2 includes performance improvements.",
        }),
        Alert({
          variant: "info",
          title: "Scheduled maintenance",
          description: "The service will restart tonight at 22:00.",
        }),
        Alert({
          variant: "success",
          title: "Changes saved",
          description: "Your profile was updated successfully.",
        }),
        Alert({
          variant: "warning",
          title: "Storage almost full",
          description: "You have used 90% of your space.",
        }),
        Alert({
          variant: "error",
          title: "Connection error",
          description:
            "Could not contact the server. Try again in a few seconds.",
        }),
      ],
    },
    {
      title: "Soft style",
      description: "Light tinted background with dark text of the same color.",
      code: `Alert({ variant: "info", style: "soft", title: "12 unread messages. Tap to see." })
Alert({ variant: "success", style: "soft", title: "Your purchase has been confirmed!" })
Alert({ variant: "warning", style: "soft", title: "Warning: Invalid email address!" })
Alert({ variant: "error", style: "soft", title: "Error! Task failed." })`,
      element: [
        Alert({ variant: "info", style: "soft", title: "12 unread messages. Tap to see." }),
        Alert({ variant: "success", style: "soft", title: "Your purchase has been confirmed!" }),
        Alert({ variant: "warning", style: "soft", title: "Warning: Invalid email address!" }),
        Alert({ variant: "error", style: "soft", title: "Error! Task failed." }),
      ],
    },
    {
      title: "Outline style",
      description: "Transparent background with a colored border and text.",
      code: `Alert({ variant: "info", style: "outline", title: "12 unread messages. Tap to see." })
Alert({ variant: "success", style: "outline", title: "Your purchase has been confirmed!" })
Alert({ variant: "warning", style: "outline", title: "Warning: Invalid email address!" })
Alert({ variant: "error", style: "outline", title: "Error! Task failed." })`,
      element: [
        Alert({ variant: "info", style: "outline", title: "12 unread messages. Tap to see." }),
        Alert({ variant: "success", style: "outline", title: "Your purchase has been confirmed!" }),
        Alert({ variant: "warning", style: "outline", title: "Warning: Invalid email address!" }),
        Alert({ variant: "error", style: "outline", title: "Error! Task failed." }),
      ],
    },
  ],
  options: [
    {
      name: "variant",
      type: '"default" | "info" | "success" | "warning" | "error"',
      default: '"default"',
      description: "Notice tone.",
    },
    {
      name: "style",
      type: '"soft" | "outline"',
      default: '"default" (omitted)',
      description:
        "Soft tints the background; outline keeps it transparent with a colored border.",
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
