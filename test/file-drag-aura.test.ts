import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { FileUpload } from "../src/components/file-upload.ts";

const mount = (props: Record<string, unknown> = {}): HTMLElement => {
  const el = FileUpload({ label: "Files", ...props }) as unknown as HTMLElement;
  document.body.append(el);
  return el;
};

describe("FileUpload drag aura", () => {
  test("aura wrapper exists and is idle at rest", () => {
    const el = mount();
    const aura = el.querySelector(".ig-file-upload-aura");
    expect(aura).toBeTruthy();
    expect(aura!.classList.contains("is-idle")).toBe(true);
    expect(aura!.classList.contains("ig-aura--glow")).toBe(true);
    el.remove();
    document.body.innerHTML = "";
  });

  test("dragenter lights the aura; dragleave extinguishes it", () => {
    const el = mount();
    const aura = el.querySelector(".ig-file-upload-aura")!;
    el.dispatchEvent(new Event("dragenter", { bubbles: true }));
    expect(aura.classList.contains("is-idle")).toBe(false);
    el.dispatchEvent(new Event("dragleave", { bubbles: true }));
    expect(aura.classList.contains("is-idle")).toBe(true);
    el.remove();
    document.body.innerHTML = "";
  });

  test("depth counter: crossing children does not flicker off", () => {
    const el = mount();
    const aura = el.querySelector(".ig-file-upload-aura")!;
    const dropzone = el.querySelector(".ig-file-upload-dropzone")!;
    el.dispatchEvent(new Event("dragenter", { bubbles: true }));
    dropzone.dispatchEvent(new Event("dragenter", { bubbles: true }));
    dropzone.dispatchEvent(new Event("dragleave", { bubbles: true }));
    expect(aura.classList.contains("is-idle")).toBe(false);
    el.dispatchEvent(new Event("dragleave", { bubbles: true }));
    expect(aura.classList.contains("is-idle")).toBe(true);
    el.remove();
    document.body.innerHTML = "";
  });

  test("disabled upload ignores drag events", () => {
    const el = mount({ disabled: true });
    const aura = el.querySelector(".ig-file-upload-aura")!;
    el.dispatchEvent(new Event("dragenter", { bubbles: true }));
    expect(aura.classList.contains("is-idle")).toBe(true);
    el.remove();
    document.body.innerHTML = "";
  });

  test("drop resets the highlight", () => {
    const el = mount();
    const aura = el.querySelector(".ig-file-upload-aura")!;
    el.dispatchEvent(new Event("dragenter", { bubbles: true }));
    el.dispatchEvent(new Event("drop", { bubbles: true, cancelable: true }));
    expect(aura.classList.contains("is-idle")).toBe(true);
    el.remove();
    document.body.innerHTML = "";
  });
});