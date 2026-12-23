import type { ComponentPage } from "../page.ts";

export const avatarGroupPage: ComponentPage = {
  id: "avatar-group",
  title: "AvatarGroup",
  description:
    "Overlapping avatars for teams and participants, with optional text/count avatar at the end.",
  demos: [
    {
      id: "team",
      label: "Team",
      code: `// import { Avatar, AvatarGroup } from "sigproui";

return AvatarGroup({ "aria-label": "Team" },
  Avatar({ src: "https://i.pravatar.cc/80?img=12", alt: "Ada Lovelace" }),
  Avatar({ src: "https://i.pravatar.cc/80?img=32", alt: "Alan Turing" }),
  Avatar({ src: "https://i.pravatar.cc/80?img=5", alt: "Grace Hopper" }),
  Avatar({ alt: "", text: "+3" }),
);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Avatar, AvatarGroup } from "sigproui";

return div({ class: "flex flex-col gap-4 items-start" }, [
  AvatarGroup({ "aria-label": "Small team" },
    Avatar({ alt: "Ada Lovelace", size: "sm" }),
    Avatar({ alt: "Alan Turing", size: "sm" }),
    Avatar({ alt: "", text: "+3", size: "sm" }),
  ),
  AvatarGroup({ "aria-label": "Team" },
    Avatar({ alt: "Ada Lovelace" }),
    Avatar({ alt: "Alan Turing" }),
    Avatar({ alt: "", text: "+5" }),
  ),
  AvatarGroup({ "aria-label": "Large team" },
    Avatar({ alt: "Ada Lovelace", size: "lg" }),
    Avatar({ alt: "Alan Turing", size: "lg" }),
    Avatar({ alt: "", text: "+2", size: "lg" }),
  ),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Avatar components to overlap; set each avatar's size individually. Use Avatar({ text: \"+3\" }) for the count. Passed positionally after the props object.",
  },
  props: [
    { name: "aria-label", type: "string", description: "Accessible name for the group (role=\"group\" by default)." },
  ],
};
