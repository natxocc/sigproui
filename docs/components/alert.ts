import type { ComponentPage } from "../page.ts";

export const alertPage: ComponentPage = {
  id: "alert",
  title: "Alert",
  description:
    "Inline notices with status variants: info, success, warning, and error.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `return div({ class: "flex flex-col gap-3 max-w-104" }, [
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
    description: "Could not contact the server. Try again in a few seconds.",
  }),
]);`,
    },
    {
      id: "soft",
      label: "Soft style",
      code: `return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({ variant: "info", style: "soft", title: "12 unread messages. Tap to see." }),
  Alert({ variant: "success", style: "soft", title: "Your purchase has been confirmed!" }),
  Alert({ variant: "warning", style: "soft", title: "Warning: Invalid email address!" }),
  Alert({ variant: "error", style: "soft", title: "Error! Task failed." }),
]);`,
    },
    {
      id: "outline",
      label: "Outline style",
      code: `return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({ variant: "info", style: "outline", title: "12 unread messages. Tap to see." }),
  Alert({ variant: "success", style: "outline", title: "Your purchase has been confirmed!" }),
  Alert({ variant: "warning", style: "outline", title: "Warning: Invalid email address!" }),
  Alert({ variant: "error", style: "outline", title: "Error! Task failed." }),
]);`,
    },
    {
      id: "icons",
      label: "Icons",
      code: `return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({
    variant: "info",
    icon: null,
    title: "No icon",
    description: "Pass icon: null to hide the default icon.",
  }),
  Alert({
    variant: "success",
    icon: span("✓"),
    title: "Custom icon",
    description: "Any element can replace the icon.",
  }),
]);`,
    },
  ],
  props: [
    { name: "variant", type: '"default" | "info" | "success" | "warning" | "error"', default: '"default"', description: "Notice tone." },
    { name: "style", type: '"soft" | "outline"', default: '"default" (omitted)', description:
        "Soft tints the background; outline keeps it transparent with a colored border." },
    { name: "title / description", type: "Child", description: "Notice content." },
    { name: "icon", type: "Child | null", description: "Replaces the default icon; null hides it." },
  ],
};
