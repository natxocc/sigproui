import type { ComponentPage } from "../page.ts";

export const inputOtpPage: ComponentPage = {
  id: "input-otp",
  title: "InputOTP",
  description:
    "One-time code input: auto-advance, Backspace and full paste. Supports numeric, alpha, or alphanumeric characters.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { InputOTP } from "sigproui";

const otp = signal("");

return div({ class: "flex flex-col gap-3 items-start" }, [
  InputOTP({
    value: otp,
    onValueChange: (v) => otp(v),
    length: 6,
    separatorAfter: 3,
  }),
  p({ class: "demo-desc" }, () => "code = " + (otp() || "—")),
]);`,
    },
    {
      id: "modes",
      label: "Modes",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { InputOTP } from "sigproui";

return div({ class: "flex flex-col gap-4 items-start" }, [
  p({ class: "demo-desc" }, "Numeric · 4 digits"),
  InputOTP({ length: 4, mode: "numeric" }),
  p({ class: "demo-desc" }, "Alpha · 6 characters"),
  InputOTP({ length: 6, mode: "alpha" }),
  p({ class: "demo-desc" }, "Alphanumeric · 6 characters"),
  InputOTP({ length: 6, mode: "alphanumeric" }),
]);`,
    },
    {
      id: "disabled",
      label: "Disabled",
      code: `// import { InputOTP } from "sigproui";

return InputOTP({ length: 6, value: "123456", disabled: true });`,
    },
  ],
  props: [
    { name: "value", type: "string | (() => string)", description: "Controlled code (getter) or initial value." },
    { name: "length", type: "number", default: "6", description: "Number of slots." },
    { name: "mode", type: '"numeric" | "alpha" | "alphanumeric"', default: '"numeric"', description: "Allowed characters." },
    { name: "separatorAfter", type: "number", description: "Inserts a separator after that slot." },
    { name: "disabled", type: "boolean | (() => boolean)", description: "Disables the input." },
  ],
  events: [
    { name: "onValueChange", type: "(value: string) => void", description: "Called when the code changes." },
  ],
};
