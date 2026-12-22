import { describe, expect, test } from "bun:test";
import { signal } from "sigpro";
import { Empty } from "../src/components/empty.ts";
import { locale } from "../src/lang/index.ts";

const root = (el: Element): HTMLElement => el as unknown as HTMLElement;
const titleOf = (el: Element): string | null =>
  el.querySelector(".sp-empty-title")?.textContent ?? null;

describe("Empty", () => {
  test("renders the root block with the internal class", () => {
    const e = root(Empty());
    expect(e.tagName).toBe("DIV");
    expect(e.className).toContain("sp-empty");
  });

  test("title defaults to the i18n message and can be hidden", () => {
    locale("en");
    expect(titleOf(Empty())).toBe("No data.");
    locale("es");
    expect(titleOf(Empty())).toBe("Sin datos.");
    expect(titleOf(Empty({ title: null }))).toBeNull();
    locale("en");
  });

  test("renders title, description and action", () => {
    const e = root(
      Empty({ title: "No projects", description: "Create one", action: "Create" }),
    );
    expect(titleOf(e)).toBe("No projects");
    expect(e.querySelector(".sp-empty-description")!.textContent).toBe("Create one");
    expect(e.querySelector(".sp-empty-action")!.textContent).toBe("Create");
  });

  test("icon wraps the media slot; null hides it", () => {
    expect(root(Empty({ icon: "★" })).querySelector(".sp-empty-media")!.textContent).toBe("★");
    expect(root(Empty({ icon: null })).querySelector(".sp-empty-media")).toBeNull();
  });

  test("variant outline adds the modifier class", () => {
    expect(root(Empty({ variant: "outline" })).className).toContain("sp-empty--outline");
    expect(root(Empty()).className).not.toContain("sp-empty--outline");
  });

  test("class merges with the internal class", () => {
    const e = root(Empty({ class: "my-empty" }));
    expect(e.className).toContain("sp-empty");
    expect(e.className).toContain("my-empty");
  });

  test("dual mode accepts content as the first argument", () => {
    const e = root(Empty("Nothing here"));
    expect(e.textContent).toContain("Nothing here");
  });

  test("props accept reactive getters", () => {
    const title = signal("Empty");
    const e = root(Empty({ title }));
    expect(titleOf(e)).toBe("Empty");
    title("Full");
    expect(titleOf(e)).toBe("Full");
  });

  test("rest attributes pass through to the root", () => {
    const e = root(Empty({ id: "empty-1", "data-x": "y" }));
    expect(e.id).toBe("empty-1");
    expect(e.getAttribute("data-x")).toBe("y");
  });
});