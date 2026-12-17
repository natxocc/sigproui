import { Avatar, AvatarGroup } from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

export const avatarGroupPage: ComponentPage = {
  id: "avatar-group",
  title: "AvatarGroup",
  description:
    "Overlapping avatars for teams and participants, with optional text/count avatar at the end.",
  examples: [
    {
      title: "Team",
      code: `AvatarGroup({ "aria-label": "Team" },
  Avatar({ alt: "Ada Lovelace", size: "sm" }),
  Avatar({ alt: "Alan Turing", size: "sm" }),
  Avatar({ alt: "Grace Hopper", size: "sm" }),
  Avatar({ alt: "", text: "+3", size: "sm" }),
)`,
      element: AvatarGroup(
        { "aria-label": "Team" },
        Avatar({ alt: "Ada Lovelace", size: "sm" }),
        Avatar({ alt: "Alan Turing", size: "sm" }),
        Avatar({ alt: "Grace Hopper", size: "sm" }),
        Avatar({ alt: "", text: "+3", size: "sm" }),
      ),
    },
    {
      title: "Default size",
      code: `AvatarGroup({ "aria-label": "Participants" },
  Avatar({ alt: "Ada Lovelace" }),
  Avatar({ alt: "Alan Turing" }),
  Avatar({ alt: "", text: "+5" }),
)`,
      element: AvatarGroup(
        { "aria-label": "Participants" },
        Avatar({ alt: "Ada Lovelace" }),
        Avatar({ alt: "Alan Turing" }),
        Avatar({ alt: "", text: "+5" }),
      ),
    },
  ],
  options: [
    {
      name: "children",
      type: "Child | Child[]",
      description:
        "Avatar components; set each avatar's size individually. Use Avatar({ text: \"+3\" }) for the count.",
    },
    {
      name: "aria-label",
      type: "string",
      description: "Accessible name for the group (role=\"group\" by default).",
    },
    {
      name: "class",
      type: "string | (() => string)",
      description: "Extra classes; combined with the internal ones.",
    },
  ],
};
