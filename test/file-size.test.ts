import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { FileUpload } from "../src/components/file-upload.ts";
import { FileList } from "../src/components/file-list.ts";

describe("FileUpload size", () => {
  test("omitting size keeps the standard markup (no data-size)", () => {
    const el = FileUpload({ label: "Files" }) as unknown as HTMLElement;
    expect(el.hasAttribute("data-size")).toBe(false);
  });

  test("size lands on the root as data-size", () => {
    const el = FileUpload({ size: "sm", label: "Files" }) as unknown as HTMLElement;
    expect(el.getAttribute("data-size")).toBe("sm");
    const sized = FileUpload({ size: "lg", label: "Files" }) as unknown as HTMLElement;
    expect(sized.getAttribute("data-size")).toBe("lg");
  });

  test("rows rendered by the upload list carry data-size", async () => {
    const el = FileUpload({ size: "sm", label: "Files" }) as unknown as HTMLElement;
    document.body.append(el);
    const input = el.querySelector<HTMLInputElement>(".sp-file-upload-input")!;
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    input.dispatchEvent(new Event("change"));
    await Promise.resolve();
    const rows = document.querySelectorAll(".sp-file-upload-item[data-size='sm']");
    expect(rows.length).toBe(1);
    el.remove();
    document.body.innerHTML = "";
  });
});

describe("FileList size", () => {
  test("size lands on the root and on each chip row", () => {
    const el = FileList({
      size: "sm",
      files: [
        { name: "a.pdf", size: 10 },
        { name: "b.pdf", size: 20 },
      ],
    }) as unknown as HTMLElement;
    document.body.append(el);
    expect(el.getAttribute("data-size")).toBe("sm");
    const items = el.querySelectorAll(".sp-file-upload-item[data-size='sm'], .sp-message-file[data-size='sm']");
    expect(items.length).toBe(2);
    el.remove();
    document.body.innerHTML = "";
  });

  test("omitting size keeps the standard markup", () => {
    const el = FileList({ files: [{ name: "a.pdf" }] }) as unknown as HTMLElement;
    expect(el.hasAttribute("data-size")).toBe(false);
    expect(el.querySelector("[data-size]")).toBeNull();
  });
});