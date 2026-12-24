import "./dom-setup.ts";
import { afterEach, describe, expect, test } from "bun:test";
import { signal, unmount } from "ignajs";
import { locale } from "../src/lang/index.ts";
import { Winbox } from "../src/components/winbox.ts";

locale("en");

const mounted: Element[] = [];

afterEach(() => {
  for (const placeholder of mounted.splice(0)) unmount(placeholder);
  document.body.innerHTML = "";
});

function createWindow(
  name: string,
  options: { focused: () => boolean; onFocus?: () => void },
): { placeholder: Element; root: HTMLElement } {
  const placeholder = Winbox({
    open: true,
    title: name,
    focused: options.focused,
    onFocus: options.onFocus,
    class: `winbox-test-${name}`,
  }) as Element;
  mounted.push(placeholder);
  const root = document.querySelector<HTMLElement>(`.winbox-test-${name}`);
  if (!root) throw new Error(`Winbox root not found: ${name}`);
  return { placeholder, root };
}

const zIndex = (el: HTMLElement): number => Number(el.style.zIndex);

describe("Winbox", () => {
  test("focused raises and restores a window, and pointer focus reports front changes", () => {
    const focusA = signal(false);
    const focusB = signal(false);
    const calls: string[] = [];
    const a = createWindow("a", { focused: focusA, onFocus: () => calls.push("a") });
    const b = createWindow("b", { focused: focusB, onFocus: () => calls.push("b") });

    focusA(true);
    expect(zIndex(a.root)).toBeGreaterThan(zIndex(b.root));

    // Minimizing removes the body; focusing the same window restores it.
    a.root.querySelector<HTMLButtonElement>(".ig-winbox-action--min")!.click();
    expect(a.root.dataset.state).toBe("minimized");
    focusA(false);
    focusA(true);
    expect(a.root.dataset.state).toBe("normal");
    expect(zIndex(a.root)).toBeGreaterThan(zIndex(b.root));

    // Clicking a background title bar raises it and calls onFocus once.
    const before = calls.length;
    b.root.querySelector<HTMLElement>(".ig-winbox-header")!.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
    );
    expect(calls.length).toBe(before + 1);
    expect(calls[calls.length - 1]).toBe("b");
    expect(zIndex(b.root)).toBeGreaterThan(zIndex(a.root));
  });
});
