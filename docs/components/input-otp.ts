import { signal } from "sigpro";
import { InputOTP } from "../../src/index.ts";
import type { InputOTPProps } from "../../src/index.ts";
import { div, p } from "../dom.ts";
import { propsCode } from "../playground.ts";
import type { ComponentPage } from "../page.ts";

const otp = signal("");

const otpProps = (v: Record<string, string>): InputOTPProps =>
  ({
    value: otp,
    onValueChange: (next: string) => otp(next),
    length: Number(v.length),
    ...(v.separator === "true" ? { separatorAfter: 3 } : {}),
  }) as InputOTPProps;

export const inputOtpPage: ComponentPage = {
  id: "input-otp",
  title: "InputOTP",
  description:
    "Código de un solo uso: auto-avance, Backspace y pegado completo.",
  playground: {
    options: [
      {
        id: "length",
        label: "Dígitos",
        values: [{ value: "4" }, { value: "6" }],
      },
      {
        id: "separator",
        label: "Separador",
        values: [
          { value: "false", label: "No" },
          { value: "true", label: "Sí" },
        ],
        hint: "Separa el código después del tercer dígito.",
      },
    ],
    render: (v) => div({ style: "display:grid;gap:.75rem" }, [InputOTP(otpProps(v))]),
    code: (v) =>
      `InputOTP(${propsCode({ ...otpProps(v), value: "otp", onValueChange: "(v) => otp(v)" })})`,
  },
  examples: [
    {
      title: "Código de 6 dígitos",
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
      type: "string | (() => string) y callback",
      description: "Código controlado (getter) o inicial.",
    },
    {
      name: "length",
      type: "number",
      default: "6",
      description: "Número de casillas.",
    },
    {
      name: "separatorAfter",
      type: "number",
      description: "Inserta un separador tras esa casilla.",
    },
    {
      name: "disabled",
      type: "boolean | (() => boolean)",
      description: "Desactiva la entrada.",
    },
  ],
};
