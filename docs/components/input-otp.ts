import { signal } from "sigpro";
import { InputOTP } from "../../src/index.ts";
import type { InputOTPMode, InputOTPProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const otp = signal("");

const otpProps = (v: Record<string, string>): InputOTPProps =>
  ({
    value: otp,
    onValueChange: (next: string) => otp(next),
    length: Number(v.length),
    mode: (v.mode as InputOTPMode) ?? "numeric",
    ...(v.separator === "true" ? { separatorAfter: 3 } : {}),
  }) as InputOTPProps;

export const inputOtpPage: ComponentPage = {
  id: "input-otp",
  title: "InputOTP",
  description:
    "One-time code input: auto-advance, Backspace and full paste. Supports numeric, alpha, or alphanumeric characters.",
  playground: {
    options: [
      {
        id: "length",
        label: "Length",
        values: [{ value: "4" }, { value: "6" }],
        default: "6",
      },
      {
        id: "mode",
        label: "Mode",
        values: [
          { value: "numeric" },
          { value: "alpha" },
          { value: "alphanumeric" },
        ],
        default: "numeric",
      },
      {
        id: "separator",
        label: "Separator",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Yes" },
        ],
        hint: "Separates the code after the third character.",
      },
    ],
    render: (v) => div({ class: "grid gap-3" }, [InputOTP(otpProps(v))]),
    code: (v) =>
      `InputOTP(${propsCode({ ...otpProps(v), value: "otp", onValueChange: "(v) => otp(v)" })})`,
  },
  examples: [
    {
      title: "6-digit code",
      code: `InputOTP({ value: otp, onValueChange: (v) => otp(v), length: 6, separatorAfter: 3 })`,
      element: [
        InputOTP({
          value: otp,
          onValueChange: (v) => otp(v),
          length: 6,
          separatorAfter: 3,
        }),
        p({ class: "demo-state" }, () => `code = ${otp() || "—"}`),
      ],
    },
  ],
  options: [
    {
      name: "value / onValueChange",
      type: "string | (() => string) and callback",
      description: "Controlled code (getter) or initial value.",
    },
    {
      name: "length",
      type: "number",
      default: "6",
      description: "Number of slots.",
    },
    {
      name: "mode",
      type: '"numeric" | "alpha" | "alphanumeric"',
      default: '"numeric"',
      description: "Allowed characters.",
    },
    {
      name: "separatorAfter",
      type: "number",
      description: "Inserts a separator after that slot.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Disables the input.",
    },
  ],
};
