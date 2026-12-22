import { describe, expect, test } from "bun:test";
import { signal } from "sigpro";
import { Field, FieldGroup } from "../src/components/field.ts";
import { Input } from "../src/components/input.ts";

describe("FieldGroup", () => {
  test("without legend renders a plain layout div", () => {
    const g = FieldGroup({ columns: 2 }, "a", "b") as unknown as HTMLElement;
    expect(g.tagName).toBe("DIV");
    expect(g.className).toContain("sp-field-group");
    expect(g.className).not.toContain("sp-field-group--legend");
    expect(g.getAttribute("data-columns")).toBe("2");
  });

  test("with legend renders fieldset + legend", () => {
    const g = FieldGroup({ legend: "Payment" }, "a", "b") as unknown as HTMLElement;
    expect(g.tagName).toBe("FIELDSET");
    expect(g.className).toContain("sp-field-group--legend");
    const legend = g.querySelector("legend");
    expect(legend).not.toBeNull();
    expect(legend!.textContent).toBe("Payment");
  });

  test("legend accepts a reactive getter", () => {
    const legendText = signal("Shipping");
    const g = FieldGroup({ legend: () => legendText() }) as unknown as HTMLElement;
    expect(g.tagName).toBe("FIELDSET");
    expect(g.querySelector("legend")!.textContent).toBe("Shipping");
    legendText("Billing");
    expect(g.querySelector("legend")!.textContent).toBe("Billing");
  });
});

describe("Field", () => {
  test("wires label, id and data-sp-control to the control", () => {
    const f = Field({ label: "Email" }, Input({ type: "email" })) as unknown as HTMLElement;
    const control = f.querySelector("input");
    expect(control).not.toBeNull();
    expect(control!.getAttribute("data-sp-control")).not.toBeNull();
    const label = f.querySelector("label");
    expect(label).not.toBeNull();
    expect(label!.className).toContain("sp-label");
    expect(label!.htmlFor).toBe(control!.id);
    expect(control!.id).not.toBe("");
  });

  test("static error marks the control invalid", () => {
    const f = Field({ label: "Name", error: "Required" }, Input()) as unknown as HTMLElement;
    const control = f.querySelector("input");
    expect(control!.getAttribute("aria-invalid")).toBe("true");
    expect(f.querySelector(".sp-field-error")!.textContent).toBe("Required");
  });

  test("reactive error getter toggles aria-invalid", () => {
    const err = signal<string | null>(null);
    const f = Field({ label: "Name", error: () => err() }, Input()) as unknown as HTMLElement;
    const control = f.querySelector("input");
    expect(control!.hasAttribute("aria-invalid")).toBe(false);
    err("Too short");
    expect(control!.getAttribute("aria-invalid")).toBe("true");
    err(null);
    expect(control!.hasAttribute("aria-invalid")).toBe(false);
  });

  test("float does not clobber a user placeholder", () => {
    const f = Field({ label: "Email", float: true }, Input({ placeholder: "you@email.com" })) as unknown as HTMLElement;
    const control = f.querySelector("input") as HTMLInputElement;
    expect(control.placeholder).toBe("you@email.com");
    expect(control.getAttribute("data-float")).not.toBeNull();
    // Marks the user placeholder so CSS can hide the resting floating label.
    expect(control.hasAttribute("data-user-placeholder")).toBe(true);
  });

  test("float defaults the placeholder when the user provided none", () => {
    const f = Field({ label: "Email", float: true }, Input()) as unknown as HTMLElement;
    const control = f.querySelector("input") as HTMLInputElement;
    expect(control.placeholder).toBe(" ");
    expect(control.hasAttribute("data-user-placeholder")).toBe(false);
  });

  test("required marks the control and adds the asterisk", () => {
    const f = Field({ label: "Name", required: true }, Input()) as unknown as HTMLElement;
    const control = f.querySelector("input") as HTMLInputElement;
    expect(control.required).toBe(true);
    expect(control.getAttribute("aria-required")).toBe("true");
    expect(f.querySelector(".sp-field-required")!.textContent).toBe("*");
  });
});