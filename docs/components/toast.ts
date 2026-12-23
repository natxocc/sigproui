import { signal } from "sigpro";
import type { ToasterPosition } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

/** Shared with the app-root Toaster (docs/main.ts) so the playground can move it. */
export const toastPosition = signal<ToasterPosition>("bottom-right");

export const toastPage: ComponentPage = {
  id: "toast",
  title: "Toast",
  description:
    "Stacked vertically in the corner. With a duration they show a progress bar; persistent keeps them pinned until closed. Mount `Toaster({ position, style, class })` once at the app root.",
  demos: [
    {
      id: "variants",
      label: "Variants",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({ variant: "outline", onclick: () => toast("Link copied") }, "Simple"),
  Button({
    variant: "success",
    onclick: () => toast({
      title: "Changes saved",
      description: "Your profile was updated successfully.",
      variant: "success",
    }),
  }, "Success"),
  Button({
    variant: "info",
    onclick: () => toast({
      title: "Scheduled maintenance",
      description: "The service will restart tonight at 22:00.",
      variant: "info",
    }),
  }, "Info"),
  Button({
    variant: "warning",
    onclick: () => toast({
      title: "Storage almost full",
      description: "You have used 90% of your space.",
      variant: "warning",
    }),
  }, "Warning"),
  Button({
    variant: "error",
    onclick: () => toast({
      title: "Error saving",
      description: "Check your connection and try again.",
      variant: "error",
    }),
  }, "Error"),
]);`,
    },
    {
      id: "options",
      label: "Options",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
const eventToast = () => toast({
  title: "Event created",
  description: "Sunday, December 3 at 9:00",
  action: { label: "Undo", onClick: () => toast("Event undone") },
});

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({ variant: "outline", onclick: eventToast }, "With action"),
  Button({
    variant: "outline",
    onclick: () => { eventToast(); eventToast(); eventToast(); },
  }, "3 in a row"),
  Button({
    variant: "outline",
    onclick: () => toast({
      title: "Closes in 8s",
      description: "Extended reading time.",
      duration: 8000,
    }),
  }, "8 seconds"),
  Button({
    variant: "outline",
    onclick: () => toast({
      title: "Pinned",
      description: "Until you close it manually.",
      persistent: true,
    }),
  }, "Pinned"),
]);`,
    },
    {
      id: "outline",
      label: "Outline style",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, toast } from "sigproui";

// requires: mount Toaster({ position: "bottom-right" }) once in your app
return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({
    variant: "success",
    onclick: () => toast({
      title: "Changes saved",
      description: "Your profile was updated successfully.",
      variant: "success",
      style: "outline",
      persistent: true,
    }),
  }, "Outline success"),
  Button({
    variant: "error",
    onclick: () => toast({
      title: "Error saving",
      description: "Check your connection and try again.",
      variant: "error",
      style: "outline",
      persistent: true,
    }),
  }, "Outline error"),
  Button({
    variant: "info",
    onclick: () => toast({
      title: "Scheduled maintenance",
      description: "The service will restart tonight at 22:00.",
      variant: "info",
      style: "outline",
      persistent: true,
    }),
  }, "Outline info"),
  Button({
    variant: "warning",
    onclick: () => toast({
      title: "Storage almost full",
      description: "You have used 90% of your space.",
      variant: "warning",
      style: "outline",
      persistent: true,
    }),
  }, "Outline warning"),
]);`,
    },
    {
      id: "toaster",
      label: "Toaster setup",
      code: `// import { Button, toast } from "sigproui";

// requires: mount Toaster({ position: "top-left", style: "outline" }) once in your app
return Button({
  variant: "outline",
  onclick: () => toast({
    title: "Link copied",
    description: "The link is on your clipboard.",
    persistent: true,
  }),
}, "Show toast");`,
    },
  ],
  usage: "toast({ PROPS, EVENTS }) · Toaster({ PROPS })",
  props: [
    { name: "title / description", type: "string | Child", description: "Main and secondary content of the toast." },
    { name: "variant", type: '"default" | "info" | "success" | "warning" | "error"', default: '"default"', description: "Visual tone. Colored variants paint a light Alert-like tinted background." },
    { name: "style", type: '"outline"', default: '"default" (omitted)', description:
        "Outline keeps the popover background with a full-color border. Toaster({ style }) sets the default. (No \"soft\": it looked almost identical to the default tinted background.)" },
    { name: "duration", type: "number", default: "4000", description: "Ms before closing; 0 keeps it pinned." },
    { name: "persistent", type: "boolean", default: "false", description: "Does not close automatically." },
    { name: "action", type: "{ label: string; onClick: () => void }", description: "Extra button (e.g. Undo); runs and closes." },
  ],
  events: [
    { name: "action.onClick", type: "() => void", description: "Runs before the toast is dismissed." },
  ],
};
