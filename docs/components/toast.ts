import { signal } from "sigpro";
import { Button, toast } from "../../src/index.ts";
import type { ToasterPosition, ToastStyle, ToastVariant } from "../../src/index.ts";
import { div } from "../dom.ts";
import type { ComponentPage } from "../page.ts";

const copy: Record<string, { title: string; description: string }> = {
  info: {
    title: "Scheduled maintenance",
    description: "The service will restart tonight at 22:00.",
  },
  success: {
    title: "Changes saved",
    description: "Your profile was updated successfully.",
  },
  warning: {
    title: "Storage almost full",
    description: "You have used 90% of your space.",
  },
  error: {
    title: "Error saving",
    description: "Check your connection and try again.",
  },
};

/** Shared with the app-root Toaster (docs/main.ts) so the playground can move it. */
export const toastPosition = signal<ToasterPosition>("bottom-right");

const showToast = (v: Record<string, string>): void => {
  toastPosition(v.position as ToasterPosition);
  const c = copy[v.variant ?? "default"] ?? {
    title: "Link copied",
    description: "The link is on your clipboard.",
  };
  toast({
    title: c.title,
    description: c.description,
    ...(v.variant !== "default"
      ? { variant: v.variant as ToastVariant }
      : {}),
    ...(v.style && v.style !== "default"
      ? { style: v.style as ToastStyle }
      : {}),
    ...(v.duration === "pinned"
      ? { persistent: true }
      : { duration: Number(v.duration) * 1000 }),
    ...(v.action === "true"
      ? { action: { label: "Undo", onClick: () => toast("Undone") } }
      : {}),
  });
};

const toastSnippet = (v: Record<string, string>): string => {
  const c = copy[v.variant ?? "default"] ?? {
    title: "Link copied",
    description: "The link is on your clipboard.",
  };
  const lines = [
    `title: ${JSON.stringify(c.title)}`,
    `description: ${JSON.stringify(c.description)}`,
    ...(v.variant !== "default" ? [`variant: ${JSON.stringify(v.variant)}`] : []),
    ...(v.style && v.style !== "default"
      ? [`style: ${JSON.stringify(v.style)}`]
      : []),
    ...(v.duration === "pinned"
      ? ["persistent: true"]
      : v.duration !== "4"
        ? [`duration: ${Number(v.duration) * 1000}`]
        : []),
    ...(v.action === "true"
      ? ['action: { label: "Undo", onClick: () => toast("Undone") }']
      : []),
  ];
  const btnVariant = v.variant === "default" ? "outline" : v.variant;
  const body = lines.map((l) => `        ${l}`).join(",\n");
  return `Toaster({ position: ${JSON.stringify(v.position ?? "bottom-right")} })

Button(
  {
    variant: ${JSON.stringify(btnVariant)},
    onclick: () =>
      toast({
${body},
      }),
  },
  "Show toast",
)`;
};

const eventToast = (): number =>
  toast({
    title: "Event created",
    description: "Sunday, December 3 at 9:00",
    action: {
      label: "Undo",
      onClick: () => toast("Event undone"),
    },
  });

export const toastPage: ComponentPage = {
  id: "toast",
  title: "Toast",
  description:
    "Stacked vertically in the corner. With a duration they show a progress bar; persistent keeps them pinned until closed.",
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
        hint: "Visual tone of the toast.",
      },
      {
        id: "style",
        label: "Style",
        values: [{ value: "default" }, { value: "outline" }],
        hint: "Default paints the Alert-like tinted background; outline keeps the popover background with a full-color border.",
      },
      {
        id: "duration",
        label: "Duration",
        values: [
          { value: "4", label: "4s" },
          { value: "8", label: "8s" },
          { value: "pinned", label: "Pinned" },
        ],
        hint: "Auto-dismiss delay, or persistent until closed.",
      },
      {
        id: "action",
        label: "Action",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Adds an Undo button that runs and closes.",
      },
      {
        id: "position",
        label: "Position",
        values: [
          { value: "bottom-right" },
          { value: "bottom-left" },
          { value: "top-right" },
          { value: "top-left" },
        ],
        hint: "Corner of the stack, set once on Toaster().",
      },
    ],
    render: (v) =>
      Button(
        {
          variant: (v.variant === "default" ? "outline" : v.variant) as
            | "outline"
            | "info"
            | "success"
            | "warning"
            | "error",
          onclick: () => showToast(v),
        },
        "Show toast",
      ),
    code: (v) => toastSnippet(v),
  },
  examples: [
    {
      title: "Variants",
      code: `// Mount once, at your app root:
Toaster({ position: "bottom-right" })

Button({ variant: "outline", onclick: () => toast("Link copied") }, "Simple toast")

Button({
  variant: "outline",
  onclick: () =>
    toast({
      title: "Event created",
      description: "Sunday, December 3 at 9:00",
      action: { label: "Undo", onClick: () => toast("Event undone") },
    }),
}, "With action")

Button({
  variant: "outline",
  onclick: () => {
    eventToast();
    eventToast();
    eventToast();
  },
}, "3 in a row")

Button({
  variant: "outline",
  onclick: () =>
    toast({
      title: "Closes in 8s",
      description: "Extended reading time.",
      duration: 8000,
    }),
}, "8 seconds")

Button({
  variant: "outline",
  onclick: () =>
    toast({
      title: "Pinned",
      description: "Until you close it manually.",
      persistent: true,
    }),
}, "Pinned")

Button({
  variant: "success",
  onclick: () =>
    toast({
      title: "Changes saved",
      description: "Your profile was updated successfully.",
      variant: "success",
    }),
}, "Success")

Button({
  variant: "info",
  onclick: () =>
    toast({
      title: "Scheduled maintenance",
      description: "The service will restart tonight at 22:00.",
      variant: "info",
    }),
}, "Info")

Button({
  variant: "warning",
  onclick: () =>
    toast({
      title: "Storage almost full",
      description: "You have used 90% of your space.",
      variant: "warning",
    }),
}, "Warning")

Button({
  variant: "error",
  onclick: () =>
    toast({
      title: "Error saving",
      description: "Check your connection and try again.",
      variant: "error",
    }),
}, "Error")`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Button(
          { variant: "outline", onclick: () => toast("Link copied") },
          "Simple toast",
        ),
        Button(
          { variant: "outline", onclick: eventToast },
          "With action",
        ),
        Button(
          {
            variant: "outline",
            onclick: () => {
              eventToast();
              eventToast();
              eventToast();
            },
          },
          "3 in a row",
        ),
        Button(
          {
            variant: "outline",
            onclick: () =>
              toast({
                title: "Closes in 8s",
                description: "Extended reading time.",
                duration: 8000,
              }),
          },
          "8 seconds",
        ),
        Button(
          {
            variant: "outline",
            onclick: () =>
              toast({
                title: "Pinned",
                description: "Until you close it manually.",
                persistent: true,
              }),
          },
          "Pinned",
        ),
        Button(
          {
            variant: "success",
            onclick: () =>
              toast({
                title: "Changes saved",
                description: "Your profile was updated successfully.",
                variant: "success",
              }),
          },
          "Success",
        ),
        Button(
          {
            variant: "info",
            onclick: () =>
              toast({
                title: "Scheduled maintenance",
                description: "The service will restart tonight at 22:00.",
                variant: "info",
              }),
          },
          "Info",
        ),
        Button(
          {
            variant: "warning",
            onclick: () =>
              toast({
                title: "Storage almost full",
                description: "You have used 90% of your space.",
                variant: "warning",
              }),
          },
          "Warning",
        ),
        Button(
          {
            variant: "error",
            onclick: () =>
              toast({
                title: "Error saving",
                description: "Check your connection and try again.",
                variant: "error",
              }),
          },
          "Error",
        ),
      ]),
    },
    {
      title: "Outline backgrounds",
      description:
        "Without style, colored variants already paint the light Alert-like tinted background (see Variants). With style: \"outline\" they keep the popover background and a full-color border; Toaster({ style }) sets it for every toast.",
      code: `Button({
  variant: "success",
  onclick: () =>
    toast({
      title: "Changes saved",
      description: "Your profile was updated successfully.",
      variant: "success",
      style: "outline",
      persistent: true,
    }),
}, "Outline success")

Button({
  variant: "error",
  onclick: () =>
    toast({
      title: "Error saving",
      description: "Check your connection and try again.",
      variant: "error",
      style: "outline",
      persistent: true,
    }),
}, "Outline error")

Button({
  variant: "info",
  onclick: () =>
    toast({
      title: "Scheduled maintenance",
      description: "The service will restart tonight at 22:00.",
      variant: "info",
      style: "outline",
      persistent: true,
    }),
}, "Outline info")

Button({
  variant: "warning",
  onclick: () =>
    toast({
      title: "Storage almost full",
      description: "You have used 90% of your space.",
      variant: "warning",
      style: "outline",
      persistent: true,
    }),
}, "Outline warning")

// Or set it once for the whole stack:
Toaster({ position: "bottom-right", style: "outline" })`,
      element: div({ class: "flex flex-wrap items-center gap-2" }, [
        Button(
          {
            variant: "success",
            onclick: () =>
              toast({
                title: "Changes saved",
                description: "Your profile was updated successfully.",
                variant: "success",
                style: "outline",
                persistent: true,
              }),
          },
          "Outline success",
        ),
        Button(
          {
            variant: "error",
            onclick: () =>
              toast({
                title: "Error saving",
                description: "Check your connection and try again.",
                variant: "error",
                style: "outline",
                persistent: true,
              }),
          },
          "Outline error",
        ),
        Button(
          {
            variant: "info",
            onclick: () =>
              toast({
                title: "Scheduled maintenance",
                description: "The service will restart tonight at 22:00.",
                variant: "info",
                style: "outline",
                persistent: true,
              }),
          },
          "Outline info",
        ),
        Button(
          {
            variant: "warning",
            onclick: () =>
              toast({
                title: "Storage almost full",
                description: "You have used 90% of your space.",
                variant: "warning",
                style: "outline",
                persistent: true,
              }),
          },
          "Outline warning",
        ),
      ]),
    },
  ],
  options: [
    {
      name: "title / description",
      type: "string | Child",
      description: "Main and secondary content of the toast.",
    },
    {
      name: "variant",
      type: '"default" | "info" | "success" | "warning" | "error"',
      default: '"default"',
      description: "Visual tone. Colored variants paint a light Alert-like tinted background.",
    },
    {
      name: "style",
      type: '"outline"',
      default: '"default" (omitted)',
      description:
        "Outline keeps the popover background with a full-color border. Toaster({ style }) sets the default. (No \"soft\": it looked almost identical to the default tinted background.)",
    },
    {
      name: "duration",
      type: "number",
      default: "4000",
      description: "Ms before closing; 0 keeps it pinned.",
    },
    {
      name: "persistent",
      type: "boolean",
      default: "false",
      description: "Does not close automatically.",
    },
    {
      name: "action",
      type: "{ label: string; onClick: () => void }",
      description: "Extra button (e.g. Undo); runs and closes.",
    },
    {
      name: "Toaster()",
      type: "Element",
      description: "Mounts the toast stack once, at the app root.",
    },
    {
      name: "Toaster() position",
      type: '"top-left" | "top-right" | "bottom-left" | "bottom-right"',
      default: '"bottom-right"',
      description: "Corner where the whole toast stack is pinned (set once).",
    },
  ],
};
