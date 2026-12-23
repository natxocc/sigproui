import type { ComponentPage } from "../page.ts";

export const alertPage: ComponentPage = {
  id: "alert",
  title: "Alert",
  description:
    "Inline notices with status variants, optional accent border, timestamp and custom media (icons or avatars).",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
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
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({ variant: "info", style: "soft", title: "12 unread messages. Tap to see." }),
  Alert({ variant: "success", style: "soft", title: "Your purchase has been confirmed!" }),
  Alert({ variant: "warning", style: "soft", title: "Warning: Invalid email address!" }),
  Alert({ variant: "error", style: "soft", title: "Error! Task failed." }),
]);`,
    },
    {
      id: "outline",
      label: "Outline style",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({ variant: "info", style: "outline", title: "12 unread messages. Tap to see." }),
  Alert({ variant: "success", style: "outline", title: "Your purchase has been confirmed!" }),
  Alert({ variant: "warning", style: "outline", title: "Warning: Invalid email address!" }),
  Alert({ variant: "error", style: "outline", title: "Error! Task failed." }),
]);`,
    },
    {
      id: "icons",
      label: "Icons",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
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
    {
      id: "avatar",
      label: "Avatar media",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert, Avatar } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({
    title: "Rocío mentioned you",
    description: "Take a look at the new mockups.",
    icon: Avatar({ alt: "Rocío", size: "sm" }),
  }),
  Alert({
    variant: "success",
    title: "Alex approved the PR",
    icon: Avatar({ alt: "Alex", size: "sm" }),
  }),
]);`,
    },
    {
      id: "accent",
      label: "Accent",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({ variant: "info", accent: true, title: "Accent matches the variant" }),
  Alert({ variant: "warning", accent: true, style: "soft", title: "Soft style keeps the accent" }),
  Alert({ accent: "#8b5cf6", title: "Custom accent color" }),
]);`,
    },
    {
      id: "time",
      label: "Time",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Alert } from "sigproui";

return div({ class: "flex flex-col gap-3 max-w-104" }, [
  Alert({ variant: "success", accent: true, title: "Deploy finished", time: new Date() }),
  Alert({ variant: "info", title: "Cache warming", time: "2 min ago" }),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Main notice body rendered under the optional title/description; passed positionally.",
  },
  props: [
    { name: "variant", type: '"default" | "info" | "success" | "warning" | "error"', default: '"default"', description: "Notice tone." },
    { name: "style", type: '"soft" | "outline"', default: '"default" (omitted)', description:
        "Soft tints the background; outline keeps it transparent with a colored border." },
    { name: "title / description", type: "Child", description: "Notice content." },
    { name: "time", type: "Child | Date", description:
        "Right-aligned on the title line. Dates are formatted with the active locale; anything else renders as-is." },
    { name: "accent", type: "boolean | string", description:
        "Left accent border. true uses the variant color; a string is any CSS color." },
    { name: "icon", type: "Child | null", description: "Replaces the default icon (an Avatar works too); null hides it." },
  ],
};
