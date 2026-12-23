import type { ComponentPage } from "../page.ts";

export const avatarPage: ComponentPage = {
  id: "avatar",
  title: "Avatar",
  description: "Image with automatic initials or custom text fallback.",
  demos: [
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar } from "sigproui";

return div({ class: "flex items-center gap-3" }, [
  Avatar({ src: "https://i.pravatar.cc/80?img=12", alt: "User", size: "sm" }),
  Avatar({ src: "https://i.pravatar.cc/80?img=12", alt: "User" }),
  Avatar({ src: "https://i.pravatar.cc/80?img=12", alt: "User", size: "lg" }),
]);`,
    },
    {
      id: "fallback",
      label: "Fallback",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar } from "sigproui";

return div({ class: "flex items-center gap-3" }, [
  Avatar({ alt: "Ada Lovelace" }),
  Avatar({ alt: "", text: "+3" }),
  Avatar({ src: "/does-not-exist.jpg", alt: "Broken image" }),
]);`,
    },
  ],
  props: [
    { name: "src", type: "string", description: "Image URL." },
    { name: "alt", type: "string", description: "Alt text; its initials are shown without an image." },
    { name: "text", type: "string", description:
        "Text shown without an image (initials, +3, emoji…); defaults to initials from alt." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Avatar size." },
  ],
};
