import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";
import { useStateValue } from "../core/state.ts";

export interface KnobProps {
  value?: PropValue<number>;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: number;
  disabled?: PropValue<boolean>;
  label?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Knob — rotary value control. */
export function Knob(props: KnobProps): Element {
  const {
    value,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    size = 72,
    disabled,
    label,
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<number>(value, min, onValueChange);
  const dragging = signal(false);

  const cur = () => clamp(Number(state.read() ?? min), min, max);
  const pct = () => (max === min ? 0 : (cur() - min) / (max - min));

  const setFromPointer = (e: PointerEvent, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI; // -180..180, 0 right
    // map angle where -135 is min, +135 is max
    let deg = a + 90; // make top = 0
    if (deg > 180) deg -= 360;
    deg = clamp(deg, -135, 135);
    const p = (deg + 135) / 270;
    let next = min + p * (max - min);
    next = Math.round(next / step) * step;
    state.write(clamp(next, min, max));
  };

  const onPointerDown = (e: PointerEvent) => {
    if (typeof disabled === "function" ? disabled() : disabled) return;
    const el = e.currentTarget as HTMLElement;
    e.preventDefault();
    dragging(true);
    setFromPointer(e, el);
    const move = (ev: PointerEvent) => setFromPointer(ev, el);
    const up = () => { dragging(false); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const arc = circ * 0.75; // 270 degrees
  const dashOffset = () => arc * (1 - pct());

  return h("div", { ...rest, class: mergeClass("sp-knob", cls) }, [
    h("div", {
      class: () => "sp-knob-control" + (dragging() ? " is-dragging" : ""),
      style: `width:${size}px;height:${size}px;`,
      role: "slider",
      tabindex: () => (typeof disabled === "function" ? disabled() : disabled) ? "-1" : "0",
      "aria-label": () => label ?? t("sp.knob")(),
      "aria-valuemin": String(min),
      "aria-valuemax": String(max),
      "aria-valuenow": () => String(cur()),
      "aria-disabled": () => (typeof disabled === "function" ? disabled() : disabled) ? "true" : undefined,
      onpointerdown: onPointerDown,
      onkeydown: (e: KeyboardEvent) => {
        if (typeof disabled === "function" ? disabled() : disabled) return;
        let next = cur();
        if (e.key === "ArrowRight" || e.key === "ArrowUp") next += step;
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next -= step;
        else if (e.key === "Home") next = min;
        else if (e.key === "End") next = max;
        else return;
        e.preventDefault();
        state.write(clamp(next, min, max));
      },
    }, [
      h("svg", { viewBox: "0 0 64 64", width: String(size), height: String(size), class: "sp-knob-svg", "aria-hidden": "true" }, [
        h("circle", { cx: "32", cy: "32", r: String(radius), class: "sp-knob-track", "stroke-dasharray": `${arc} ${circ}` }),
        h("circle", { cx: "32", cy: "32", r: String(radius), class: "sp-knob-fill", "stroke-dasharray": `${arc} ${circ}`, "stroke-dashoffset": dashOffset }),
        h("circle", { cx: "32", cy: "32", r: "20", class: "sp-knob-face" }),
      ]),
      h("span", { class: "sp-knob-value" }, () => String(cur())),
    ]),
    label ? h("span", { class: "sp-knob-label" }, label) : null,
  ]);
}
