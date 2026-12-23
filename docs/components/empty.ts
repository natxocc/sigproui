import type { ComponentPage } from "../page.ts";

export const emptyPage: ComponentPage = {
  id: "empty",
  title: "Empty",
  description:
    "Empty-state block: media (icon, avatar…), title, description and actions. The title defaults to the i18n message.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { Button, Empty, Icon } from "sigproui";

return Empty({
  icon: Icon({ name: "folder-open", size: 32 }),
  title: "No projects yet",
  description: "You haven't created any projects yet. Get started by creating your first project.",
  action: [Button({}, "Create project"), Button({ variant: "outline" }, "Import project")],
});`,
    },
    {
      id: "outline",
      label: "Outline",
      code: `// import { Button, Empty, Icon } from "sigproui";

return Empty({
  variant: "outline",
  icon: Icon({ name: "upload", size: 32 }),
  title: "Cloud storage empty",
  description: "Upload files to your cloud storage to access them anywhere.",
  action: Button({}, "Upload files"),
});`,
    },
    {
      id: "avatar",
      label: "Avatar media",
      code: `// import { Avatar, Button, Empty } from "sigproui";

return Empty({
  icon: Avatar({ alt: "Rocío López", size: "lg" }),
  title: "User offline",
  description: "This user is currently offline. Leave a message to notify them or try again later.",
  action: Button({ variant: "secondary" }, "Leave message"),
});`,
    },
    {
      id: "default-title",
      label: "Default title",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Empty } from "sigproui";

return div({ class: "flex flex-col gap-4" }, [
  Empty(),
  Empty({ description: "The filter returned no matches.", action: Button({ variant: "link" }, "Clear filter") }),
]);`,
    },
    {
      id: "reactive",
      label: "Reactive",
      code: `// import { signal } from "sigpro";
// import { Button, Empty, Icon } from "sigproui";

const count = signal(0);
return Empty({
  icon: Icon({ name: "inbox", size: 32 }),
  title: () => count() === 0 ? "Inbox is empty" : \`\${count()} unread messages\`,
  description: () => count() === 0 ? "New messages will appear here." : null,
  action: Button({ onclick: () => count(count() + 1) }, "Simulate incoming"),
});`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Extra content rendered below the action row; passed positionally.",
  },
  props: [
    { name: "icon", type: "Child | null", description:
        "Media above the title: an Icon, an Avatar, an emoji… Any element works; null hides the media slot." },
    { name: "title", type: "Child | null", default: "i18n message", description:
        "Main line. Defaults to the active locale's empty message; null hides it." },
    { name: "description", type: "Child", description: "Supporting text below the title." },
    { name: "action", type: "Child", description: "Action row: buttons, links, any content." },
    { name: "variant", type: '"default" | "outline"', default: '"default"', description:
        "Outline draws a dashed border around the whole block." },
  ],
};