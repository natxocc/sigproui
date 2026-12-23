import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { h, mount } from "ignajs";
import "@happy-dom/global-registrator";
import { Viewer } from "../src/components/viewer.ts";

describe("Viewer", () => {
  test("mounts hidden, opens on open signal, navigates and closes", () => {
    const open = signal(false);
    const images = ["a.jpg", { src: "b.jpg", alt: "B", caption: "Caption B" }, "c.jpg"];

    const root = h("div") as HTMLElement;
    mount(Viewer({ images, open, onOpenChange: (v) => open(v) }), root);

    expect(document.querySelector(".ig-viewer")).toBeNull();

    open(true);
    const panel = document.querySelector(".ig-viewer") as HTMLElement;
    expect(panel).toBeTruthy();
    expect(document.body.contains(panel)).toBe(true);

    const counter = panel.querySelector(".ig-viewer-counter")!;
    expect(counter.textContent).toBe("1 / 3");
    const dots = panel.querySelectorAll(".ig-pager-dot.ig-viewer-dot");
    expect(dots.length).toBe(3);
    expect(dots[0]!.className).toContain("is-active");
    const img = panel.querySelector(".ig-viewer-img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("a.jpg");

    // Arrow navigation
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(counter.textContent).toBe("2 / 3");
    expect(img.getAttribute("src")).toBe("b.jpg");
    const caption = panel.querySelector(".ig-viewer-caption")!;
    expect(caption.textContent).toBe("Caption B");

    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(counter.textContent).toBe("1 / 3");

    // Zoom keys
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true }));
    expect((img as HTMLElement).style.transform).toContain("scale");
    expect(img.className).toContain("is-zoomed");
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "0", bubbles: true }));
    expect(img.className).not.toContain("is-zoomed");

    // Escape closes
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(open()).toBe(false);
  });
});