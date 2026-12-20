import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { DEFAULT_COLOR, normalizeHex } from "../core/color.ts";
import { useStateValue } from "../core/state.ts";
import { t } from "../lang/index.ts";

export interface ColorProps {
  value?: PropValue<string>;
  onValueChange?: (hex: string) => void;
  presets?: string[];
  /** "full" (default): SV square + hue slider + hex input + eyedropper + swatches. "palette": swatch grid only. */
  mode?: "full" | "palette";
  size?: PropValue<"sm" | "default" | "lg">;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const PRESETS = [
  "#000000","#FFFFFF","#F44336","#E91E63","#9C27B0","#673AB7",
  "#3F51B5","#2196F3","#03A9F4","#00BCD4","#009688","#4CAF50",
  "#8BC34A","#CDDC39","#FFEB3B","#FFC107","#FF9800","#FF5722",
];

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

const hexToRgb = (hex: string) => {
  const n = normalizeHex(hex); if(!n) return {r:0,g:0,b:0};
  const v = parseInt(n.slice(1),16);
  return { r:(v>>16)&255, g:(v>>8)&255, b:v&255 };
};
const rgbToHex = (r:number,g:number,b:number) =>
  "#" + [r,g,b].map(x=>clamp(Math.round(x),0,255).toString(16).padStart(2,"0")).join("").toUpperCase();

const rgbToHsv = (r:number,g:number,b:number) => {
  r/=255; g/=255; b/=255;
  const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
  let h=0;
  if (d) {
    if (max===r) h=((g-b)/d)%6;
    else if (max===g) h=(b-r)/d+2;
    else h=(r-g)/d+4;
    h*=60; if(h<0) h+=360;
  }
  const s=max===0?0:d/max;
  return { h, s:s*100, v:max*100 };
};
const hsvToRgb = (h:number,s:number,v:number) => {
  s/=100; v/=100;
  const c=v*s, x=c*(1-Math.abs(((h/60)%2)-1)), m=v-c;
  let r=0,g=0,b=0;
  if (h<60){r=c;g=x;} else if(h<120){r=x;g=c;} else if(h<180){g=c;b=x;}
  else if(h<240){g=x;b=c;} else if(h<300){r=x;b=c;} else {r=c;b=x;}
  return { r:(r+m)*255, g:(g+m)*255, b:(b+m)*255 };
};
const hsvToHex = (h:number,s:number,v:number) => { const {r,g,b}=hsvToRgb(h,s,v); return rgbToHex(r,g,b); };

/** Color — SV square + hue slider + hex input + eyedropper + presets.
 *  mode: "palette" renders only the preset swatch grid. */
export function Color(props: ColorProps): Element {
  const { value, onValueChange, presets = PRESETS, mode = "full", size, class: cls, ...rest } = props;
  const state = useStateValue<string>(value, DEFAULT_COLOR, onValueChange);
  const hexDraft = signal<string | null>(null);

  const currentHex = () => normalizeHex(state.read()) ?? "#000000";
  const sizeMod = (): string => {
    const s = typeof size === "function" ? (size as () => unknown)() : size;
    return s === "sm" ? "sp-color--sm" : s === "lg" ? "sp-color--lg" : "";
  };

  const swatchGrid = h("div", { class: "sp-color-swatches" },
    presets.map((c) => h("button", {
      type: "button",
      class: () => "sp-color-swatch" + (normalizeHex(c) === currentHex() ? " is-active" : ""),
      style: `background:${c};`,
      title: c,
      "aria-label": c,
      onclick: () => { state.write(normalizeHex(c) ?? c); hexDraft(null); },
    })),
  );

  if (mode === "palette") {
    return h("div", { ...rest, class: mergeClass(() => cn("sp-color sp-color--palette", sizeMod()), cls) }, swatchGrid);
  }

  const hsv = () => { const {r,g,b}=hexToRgb(currentHex()); return rgbToHsv(r,g,b); };

  const setHsv = (h:number,s:number,v:number) => {
    state.write(hsvToHex(clamp(h,0,360), clamp(s,0,100), clamp(v,0,100)));
    hexDraft(null);
  };

  const pickEyedropper = async () => {
    const ED = (window as any).EyeDropper;
    if (!ED) return;
    try {
      const res = await new ED().open();
      const n = normalizeHex(res?.sRGBHex);
      if (n) { state.write(n); hexDraft(null); }
    } catch {}
  };

  const svRef = { el: null as HTMLElement | null };
  const hueRef = { el: null as HTMLElement | null };

  const handleSV = (e: PointerEvent) => {
    const el = svRef.el; if(!el) return;
    const r = el.getBoundingClientRect();
    const s = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
    const v = clamp((1 - (e.clientY - r.top) / r.height) * 100, 0, 100);
    setHsv(hsv().h, s, v);
  };
  const handleHue = (e: PointerEvent) => {
    const el = hueRef.el; if(!el) return;
    const r = el.getBoundingClientRect();
    const h = clamp(((e.clientX - r.left) / r.width) * 360, 0, 360);
    const cur = hsv();
    setHsv(h, cur.s, cur.v);
  };

  const bindDrag = (el: HTMLElement, onMove: (e: PointerEvent) => void) => {
    el.addEventListener("pointerdown", (e: PointerEvent) => {
      e.preventDefault();
      onMove(e);
      const move = (ev: PointerEvent) => onMove(ev);
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
  };

  const sv = h("div", {
    class: "sp-color-sv",
    style: () => `background-color:hsl(${hsv().h} 100% 50%);`,
  }, [
    h("div", { class: "sp-color-sv-white" }),
    h("div", { class: "sp-color-sv-black" }),
    h("div", {
      class: "sp-color-sv-thumb",
      style: () => `left:${hsv().s}%;top:${100 - hsv().v}%;`,
    }),
  ]) as HTMLElement;
  svRef.el = sv;
  bindDrag(sv, handleSV);

  const hue = h("div", { class: "sp-color-hue" }, [
    h("div", { class: "sp-color-hue-thumb", style: () => `left:${(hsv().h / 360) * 100}%;` }),
  ]) as HTMLElement;
  hueRef.el = hue;
  bindDrag(hue, handleHue);

  return h("div", { ...rest, class: mergeClass(() => cn("sp-color", sizeMod()), cls) }, [
    sv,
    hue,
    h("div", { class: "sp-color-row" }, [
      h("div", { class: "sp-color-preview", style: () => `background:${currentHex()};` }),
      h("input", {
        class: "sp-input sp-color-hex",
        value: () => hexDraft() ?? currentHex(),
        oninput: (e: Event) => {
          const v = (e.target as HTMLInputElement).value;
          hexDraft(v);
          const n = normalizeHex(v);
          if (n) { state.write(n); }
        },
        onblur: () => { hexDraft(null); },
        "aria-label": t("sp.hexColor"),
      }),
      h("button", {
        type: "button",
        class: "sp-color-eyedropper",
        title: t("sp.pickColorFromScreen"),
        "aria-label": t("sp.pickColorFromScreen"),
        onclick: pickEyedropper,
      }, h("svg", { viewBox:"0 0 24 24", width:"16", height:"16", fill:"none", stroke:"currentColor", "stroke-width":"2", "stroke-linecap":"round", "stroke-linejoin":"round", "aria-hidden":"true" }, [
        h("path", { d:"m2 22 1-1h3l9-9" }),
        h("path", { d:"M3 21v-3l9-9" }),
        h("path", { d:"m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a1 1 0 1 1-3 3L9 6a1 1 0 1 1 3-3L15 6Z" }),
      ])),
    ]),
    swatchGrid,
  ]);
}
