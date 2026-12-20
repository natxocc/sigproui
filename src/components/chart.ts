import { effect, h, signal, untrack } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import type { ChartDatum, ChartPointEvent, ChartProps, ChartRect, NormalizedSeries } from "./chart-types.ts";
import { PALETTE, arcPath, catLabel, clamp, formatNum, lerp, niceMax, normalizeSeries, pieArcs, readData, resolveColor, toNum, yTicks, yTicksRange } from "./chart-utils.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
import { Color } from "./color.ts";
import { t } from "../lang/index.ts";

type AnyProps = ChartProps<ChartDatum>;

function getSeries(props: AnyProps): NormalizedSeries[] {
  const colors = props.colors ?? PALETTE;
  const base = (props.type === "area" ? "area" : props.type === "bar" ? "bar" : props.type === "scatter" ? "scatter" : "line") as "line" | "area" | "bar" | "scatter";
  if (props.type === "pie" || props.type === "donut") {
    const k = props.value ?? "value";
    return [{ key: k, label: k, color: colors[0]!, type: base, yAxis: "left", smooth: !!props.smooth }];
  }
  const s = normalizeSeries(props.y, base, colors, !!props.smooth);
  if (s.length) return s;
  // infer numeric keys
  const rows = readData(props.data);
  const first = rows[0] ?? {};
  const x = props.x;
  const keys = Object.keys(first).filter((k) => k !== x && typeof first[k] === "number");
  return keys.map((k, i) => ({ key: k, label: k, color: colors[i % colors.length]!, type: base, yAxis: "left" as const, smooth: !!props.smooth }));
}

export function Chart<T extends ChartDatum = ChartDatum>(props: ChartProps<T>): Element {
  const p = props as unknown as AnyProps;
  const type = p.type;
  const isPie = type === "pie" || type === "donut";
  const isScatter = type === "scatter";
  const height = p.height ?? 320;
  const showTooltip = p.tooltip !== false;
  const showLegend = p.legend !== false;
  const showGrid = p.grid !== false;
  const animate = p.animate !== false;
  const zoomMode = p.zoom === true ? "select" : (p.zoom ?? false);
  const fmtY = p.formatY ?? formatNum;

  const hidden = signal<Set<string>>(new Set());
  const colorOverrides = signal<Record<string, string>>({});
  const hover = signal<number | null>(null);
  let lastDrawnHover: number | null = null;
  const tip = signal<{ x: number; y: number; show: boolean; title: string; rows: { label: string; value: string; color: string }[] }>({ x: 0, y: 0, show: false, title: "", rows: [] });
  const zoom = signal<{ start: number; end: number; yMin?: number; yMax?: number } | null>(null);
  const brush = signal<{ x1: number; y1: number; x2: number; y2: number; active: boolean } | null>(null);
  const yDomain = signal<Record<string, { min: number; max: number }>>({});
  const axisDrag = signal<{ axis: string; startY: number; min: number; max: number; mode: "pan" | "zoom" } | null>(null);

  const canvas = h("canvas", { class: "sp-chart-canvas" }) as HTMLCanvasElement;
  const baseCanvas = document.createElement("canvas");
  const baseCtx = baseCanvas.getContext("2d");
  const overlay = h("div", { class: "sp-chart-overlay" }) as HTMLDivElement;
  const wrap = h("div", { class: "sp-chart-plot", style: `height:${height}px;` }, [canvas, overlay]) as HTMLDivElement;

  // Cache computed CSS variables per draw frame (avoids ~18 getComputedStyle calls per frame).
  let _csFrame: CSSStyleDeclaration | null = null;
  const cssVar = (name: string, fallback: string) => {
    if (!_csFrame) _csFrame = getComputedStyle(wrap);
    return _csFrame.getPropertyValue(name).trim() || fallback;
  };
  // Cache resolveColor() results per draw frame too (var(--x) colors hit computed style).
  let _resolveCache = new Map<string, string>();

  const tooltipEl = h("div", {
    class: () => cn("sp-chart-tooltip", tip().show && "is-show"),
    style: () => `transform:translate(${tip().x}px,${tip().y}px);`,
  }, () => {
    const t = tip();
    return [
      h("div", { class: "sp-chart-tooltip-title" }, t.title),
      ...t.rows.map((r) => h("div", { class: "sp-chart-tooltip-row" }, [
        h("span", { class: "sp-chart-tooltip-dot", style: `background:${r.color};` }),
        h("span", { class: "sp-chart-tooltip-label" }, r.label),
        h("span", { class: "sp-chart-tooltip-value" }, r.value),
      ])),
    ];
  }) as HTMLDivElement;
  overlay.appendChild(tooltipEl);

  // brush element
  const brushEl = h("div", { class: () => cn("sp-chart-brush", brush()?.active && "is-show"), style: () => {
    const b = brush();
    if (!b) return "display:none;";
    const x = Math.min(b.x1, b.x2); const w = Math.abs(b.x1 - b.x2);
    const y = Math.min(b.y1, b.y2); const hh = Math.abs(b.y1 - b.y2);
    return `left:${x}px;top:${y}px;width:${w}px;height:${hh}px;`;
  } }) as HTMLDivElement;
  overlay.appendChild(brushEl);

  let ro: ResizeObserver | null = null;
  let raf = 0;
  let resizeRaf = 0;
  let baseReady = false;
  let lastGeom: {
    rect: ChartRect;
    axisMin: Record<string, number>;
    axisMax: Record<string, number>;
    primary: string;
    groupW: number;
    n: number;
    xMin: number;
    xMax: number;
    vrows: { row: ChartDatum; index: number }[];
    dpr: number;
  } | null = null;
  let animFrom: number[] | null = null;
  let animTo: number[] | null = null;
  let animStart = 0;
  let animDur = 420;
  let lastDrawKey = "";

  const getRows = () => readData(p.data) as ChartDatum[];
  const seriesAll = () => {
    const o = colorOverrides();
    return getSeries(p).map(s => o[s.key] ? { ...s, color: o[s.key]! } : s);
  };
  const activeSeries = () => seriesAll().filter((s) => !hidden().has(s.key));

  type AxisId = string;
  function axesUsed(series: NormalizedSeries[]): AxisId[] {
    const set = new Set<string>(series.map((s) => String(s.yAxis || "left")));
    if (!set.size) set.add("left");
    const side = (a: string) => (a.startsWith("right") ? 1 : 0);
    const num = (a: string) => { const m = a.match(/(\d+)$/); return m ? Number(m[1]) : 1; };
    return [...set].sort((a, b) => side(a) - side(b) || num(a) - num(b) || a.localeCompare(b));
  }
  function primaryAxisName(axes: AxisId[]): AxisId { return axes.find((a) => a.startsWith("left")) ?? axes[0] ?? "left"; }
  function axisMaxValue(axis: string): number {
    const rows = visibleRows();
    const series = activeSeries();
    return yMinMax(series, rows, axis).max;
  }
  function axisMinValue(axis: string): number {
    const rows = visibleRows();
    const series = activeSeries();
    return yMinMax(series, rows, axis).min;
  }
  function plotRect(series?: NormalizedSeries[]): ChartRect {
    const w = wrap.clientWidth || 300;
    const h = wrap.clientHeight || height;
    if (isPie) return { left: 10, top: 10, width: w - 20, height: h - 20 };
    const axes = axesUsed(series ?? activeSeries());
    const leftCount = axes.filter(a => a.startsWith("left")).length;
    const rightCount = axes.filter(a => a.startsWith("right")).length;
    const left = 10 + leftCount * 38;
    const right = 10 + rightCount * 38;
    const top = 14;
    const bottom = 28;
    return { left, top, width: Math.max(20, w - left - right), height: Math.max(20, h - top - bottom) };
  }

  let _vrowsCache: { rows: ChartDatum[]; z: any; out: { row: ChartDatum; index: number }[] } | null = null;
  function visibleRows() {
    const rows = getRows();
    const z = zoom();
    if (_vrowsCache && _vrowsCache.rows === rows && _vrowsCache.z === z) return _vrowsCache.out;
    let out: { row: ChartDatum; index: number }[];
    if (!z || isPie) out = rows.map((row, index) => ({ row, index }));
    else {
      const start = clamp(Math.min(z.start, z.end), 0, rows.length - 1);
      const end = clamp(Math.max(z.start, z.end), 0, rows.length - 1);
      out = [];
      for (let i = start; i <= end; i++) out.push({ row: rows[i]!, index: i });
    }
    _vrowsCache = { rows, z, out };
    return out;
  }

  function yMinMax(series: NormalizedSeries[], rows: { row: ChartDatum; index: number }[], axis: string = "all") {
    const ss = axis === "all" ? series : series.filter(s => s.yAxis === axis);
    if (!rows.length || !ss.length) return { min: 0, max: 1 };
    if (p.stacked && (type === "bar" || type === "area" || type === "line")) {
      const stackable = ss.filter(s => s.type === "bar" || s.type === "area");
      if (stackable.length > 1) {
        let m = 0;
        for (const { row } of rows) {
          let sum = 0;
          for (const s of stackable) sum += Math.max(0, toNum(row[s.key]));
          if (sum > m) m = sum;
        }
        for (const s of ss.filter(x => !stackable.includes(x))) for (const { row } of rows) m = Math.max(m, toNum(row[s.key]));
        return { min: 0, max: m || 1 };
      }
    }
    let min = Infinity, max = -Infinity;
    for (const s of ss) for (const { row } of rows) { const v = toNum(row[s.key]); if (v < min) min = v; if (v > max) max = v; }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 };
    if (min === max) { max = min + 1; min = Math.min(0, min); }
    // default baseline at 0 when values are non-negative
    if (min > 0) min = 0;
    if (max < 0) max = 0;
    return { min, max };
  }
  function yMax(series: NormalizedSeries[], rows: { row: ChartDatum; index: number }[], axis: string = "all") {
    return yMinMax(series, rows, axis).max;
  }
  function tooltipRange(
    axis: string,
    series: NormalizedSeries[],
    rows: ChartDatum[],
    start: number,
    end: number,
  ) {
    const dom = yDomain()[axis];
    if (dom) return dom;
    let min = Infinity, max = -Infinity;
    for (const s of series) {
      if (s.yAxis !== axis) continue;
      for (let i = start; i <= end; i++) {
        const v = toNum(rows[i]?.[s.key]);
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 };
    if (min === max) { max = min + 1; min = Math.min(0, min); }
    if (min > 0) min = 0;
    if (max < 0) max = 0;
    return { min, max };
  }

  function resolve(c: string) {
    let v = _resolveCache.get(c);
    if (v === undefined) { v = resolveColor(c, wrap); _resolveCache.set(c, v); }
    return v;
  }

  function draw(progress = 1) {
    _csFrame = null; // refresh cached computed style each frame
    _resolveCache = new Map();
    baseReady = false;
    const dpr = window.devicePixelRatio || 1;
    const W = wrap.clientWidth || 300;
    const H = wrap.clientHeight || height;
    const bw = Math.floor(W * dpr);
    const bh = Math.floor(H * dpr);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    if (canvas.style.width !== W + "px") canvas.style.width = W + "px";
    if (canvas.style.height !== H + "px") canvas.style.height = H + "px";
    const visibleCtx = canvas.getContext("2d");
    if (!visibleCtx) return;
    let ctx: CanvasRenderingContext2D;
    if (isPie) {
      ctx = visibleCtx;
    } else {
      if (!baseCtx) return;
      if (baseCanvas.width !== bw) baseCanvas.width = bw;
      if (baseCanvas.height !== bh) baseCanvas.height = bh;
      ctx = baseCtx;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const all = seriesAll();
    const series = activeSeries();
    const vrows = visibleRows();
    const rect = plotRect(series);

    if (isPie) {
      drawPie(ctx, rect, vrows.map(v => v.row), series, all, progress);
      lastDrawnHover = hover();
      return;
    }

    const axes = axesUsed(series);
    const axisMax: Record<string, number> = {};
    const axisMin: Record<string, number> = {};
    const axisTicks: Record<string, number[]> = {};
    const dom = yDomain();
    const z = zoom();
    const primary = primaryAxisName(axes);
    for (const a of axes) {
      let mm = yMinMax(series, vrows, a as any);
      let min = mm.min;
      let max = mm.max;
      const o = dom[a];
      if (o) { min = o.min; max = o.max; }
      if (z && (a === "left" || a === primary)) {
        if (z.yMax != null) max = z.yMax;
        if (z.yMin != null) min = z.yMin;
      }
      if (max === min) max = min + 1;
      axisMin[a] = min;
      axisMax[a] = max;
      axisTicks[a] = (min === 0 ? yTicks(max, 4) : yTicksRange(min, max, 4));
    }
    // grid + y axis
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = cssVar("--muted-foreground", "#888");
    ctx.strokeStyle = cssVar("--border", "rgba(127,127,127,.2)");
    ctx.lineWidth = 1;
    if (showGrid) {
      for (const t of (axisTicks[primary] ?? [])) {
        const min = axisMin[primary] ?? 0; const max = axisMax[primary] || 1;
        const y = rect.top + rect.height - ((t - min) / (max - min || 1)) * rect.height;
        ctx.beginPath(); ctx.moveTo(rect.left, y); ctx.lineTo(rect.left + rect.width, y); ctx.stroke();
      }
    }
    ctx.font = "11px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    const leftAxes = axes.filter(a=>a.startsWith("left"));
    const rightAxes = axes.filter(a=>a.startsWith("right"));
    const multiAxis = axes.length > 1;
    const baseAxisColor = cssVar("--muted-foreground", "#888");
    leftAxes.forEach((a, i) => {
      const sForAxis = series.find(s=>s.yAxis===a);
      ctx.fillStyle = multiAxis ? resolve(sForAxis?.color ?? baseAxisColor) : baseAxisColor;
      ctx.textAlign = "right";
      const x = rect.left - 6 - i * 38;
      for (const t of (axisTicks[a] ?? [])) {
        const min = axisMin[a] ?? 0; const max = axisMax[a] || 1;
        const y = rect.top + rect.height - ((t - min) / (max - min || 1)) * rect.height;
        ctx.fillText(fmtY(t), x, y);
      }
    });
    rightAxes.forEach((a, i) => {
      const sForAxis = series.find(s=>s.yAxis===a);
      ctx.fillStyle = multiAxis ? resolve(sForAxis?.color ?? baseAxisColor) : baseAxisColor;
      ctx.textAlign = "left";
      const x = rect.left + rect.width + 6 + i * 38;
      for (const t of (axisTicks[a] ?? [])) {
        const min = axisMin[a] ?? 0; const max = axisMax[a] || 1;
        const y = rect.top + rect.height - ((t - min) / (max - min || 1)) * rect.height;
        ctx.fillText(fmtY(t), x, y);
      }
    });

    const n = Math.max(1, vrows.length);
    const groupW = rect.width / n;
    const barSeries = series.filter(s => s.type === "bar");
    const lineSeries = series.filter(s => s.type !== "bar");
    const barW = Math.min(48, (groupW * 0.7) / Math.max(1, p.stacked ? 1 : barSeries.length));
    const barsTotalW = barW * Math.max(1, p.stacked ? 1 : barSeries.length);

    // x labels / scatter x scale
    let xMin = 0, xMax = 1;
    const xNum = (row: ChartDatum, index: number) => p.x ? toNum(row[p.x]) : index;
    if (isScatter) {
      const xs = vrows.map(v => xNum(v.row, v.index));
      xMin = xs.length ? Math.min(...xs) : 0;
      xMax = xs.length ? Math.max(...xs) : 1;
      if (xMax === xMin) xMax = xMin + 1;
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      for (let i = 0; i <= 4; i++) {
        const val = xMin + ((xMax - xMin) * i) / 4;
        const x = rect.left + ((val - xMin) / (xMax - xMin)) * rect.width;
        ctx.fillStyle = cssVar("--muted-foreground", "#888");
        ctx.fillText(p.formatX ? p.formatX(val) : formatNum(val), x, rect.top + rect.height + 6);
      }
      // vertical grid for scatter
      if (showGrid) {
        ctx.strokeStyle = cssVar("--border", "rgba(127,127,127,.2)");
        for (let i = 0; i <= 4; i++) {
          const x = rect.left + (i/4) * rect.width;
          ctx.beginPath(); ctx.moveTo(x, rect.top); ctx.lineTo(x, rect.top + rect.height); ctx.stroke();
        }
      }
    } else if (!(p.horizontal && type === "bar")) {
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      const step = Math.ceil(n / Math.max(2, Math.floor(rect.width / 70)));
      vrows.forEach(({ row, index }, i) => {
        if (i % step !== 0 && i !== n - 1) return;
        const x = rect.left + i * groupW + groupW / 2;
        ctx.fillStyle = cssVar("--muted-foreground", "#888");
        ctx.fillText(catLabel(row, p.x, index, p.formatX), x, rect.top + rect.height + 6);
      });
    }

    const horizontal = !!p.horizontal && type === "bar";
    const bands = p.band ? (Array.isArray(p.band) ? p.band : [p.band]) : [];
    if (bands.length) {
      for (const b of bands as any[]) {
        const rawAxis = (b.axis ?? "left") as string;
        const axis = rawAxis === "y" ? "left" : rawAxis;
        if (axis === "x") {
          if (isScatter) {
            const v1 = Math.min(b.from, b.to), v2 = Math.max(b.from, b.to);
            const x1 = rect.left + ((v1 - xMin) / ((xMax - xMin) || 1)) * rect.width;
            const x2 = rect.left + ((v2 - xMin) / ((xMax - xMin) || 1)) * rect.width;
            ctx.fillStyle = b.color;
            ctx.fillRect(Math.min(x1, x2), rect.top, Math.abs(x2 - x1), rect.height);
            if (b.label) { ctx.save(); ctx.fillStyle = cssVar("--muted-foreground", "#888"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(b.label, (x1 + x2) / 2, rect.top + 4); ctx.restore(); }
          } else if (horizontal) {
            const nB = Math.max(1, vrows.length);
            const rowH = rect.height / nB;
            const i1 = Math.max(0, Math.min(nB - 1, Math.floor(Math.min(b.from, b.to))));
            const i2 = Math.max(0, Math.min(nB - 1, Math.ceil(Math.max(b.from, b.to))));
            const y1 = rect.top + i1 * rowH;
            const y2 = rect.top + (i2 + 1) * rowH;
            ctx.fillStyle = b.color;
            ctx.fillRect(rect.left, y1, rect.width, Math.max(0, y2 - y1));
            if (b.label) { ctx.save(); ctx.fillStyle = cssVar("--muted-foreground", "#888"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(b.label, rect.left + 6, (y1 + y2) / 2); ctx.restore(); }
          } else {
            const nB = Math.max(1, vrows.length);
            const i1 = Math.max(0, Math.min(nB - 1, Math.floor(Math.min(b.from, b.to))));
            const i2 = Math.max(0, Math.min(nB - 1, Math.ceil(Math.max(b.from, b.to))));
            const x1 = rect.left + i1 * groupW;
            const x2 = rect.left + (i2 + 1) * groupW;
            ctx.fillStyle = b.color;
            ctx.fillRect(x1, rect.top, Math.max(0, x2 - x1), rect.height);
            if (b.label) { ctx.save(); ctx.fillStyle = cssVar("--muted-foreground", "#888"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(b.label, (x1 + x2) / 2, rect.top + 4); ctx.restore(); }
          }
          continue;
        }
        if (!(axis in axisMin)) continue; // axis not active
        const min = axisMin[axis] ?? 0; const max = axisMax[axis] ?? 1;
        const v1 = Math.min(b.from, b.to), v2 = Math.max(b.from, b.to);
        if (horizontal) {
          const x1 = rect.left + ((v1 - min) / ((max - min) || 1)) * rect.width;
          const x2 = rect.left + ((v2 - min) / ((max - min) || 1)) * rect.width;
          ctx.fillStyle = b.color;
          ctx.fillRect(Math.min(x1, x2), rect.top, Math.abs(x2 - x1), rect.height);
          if (b.label) { ctx.save(); ctx.fillStyle = cssVar("--muted-foreground", "#888"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(b.label, (x1 + x2) / 2, rect.top + rect.height - 4); ctx.restore(); }
        } else {
          const y1 = rect.top + rect.height - ((v2 - min) / ((max - min) || 1)) * rect.height;
          const y2 = rect.top + rect.height - ((v1 - min) / ((max - min) || 1)) * rect.height;
          ctx.fillStyle = b.color;
          ctx.fillRect(rect.left, Math.min(y1, y2), rect.width, Math.abs(y2 - y1));
          if (b.label) { ctx.save(); ctx.fillStyle = cssVar("--muted-foreground", "#888"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(b.label, rect.left + rect.width / 2, (y1 + y2) / 2); ctx.restore(); }
        }
      }
      ctx.globalAlpha = 1;
    }

    const lines = p.line ? (Array.isArray(p.line) ? p.line : [p.line]) : [];
    if (lines.length) {
      ctx.save();
      for (const ln of lines as any[]) {
        const rawAxis = (ln.axis ?? "left") as string;
        const axis = rawAxis === "y" ? "left" : rawAxis;
        ctx.strokeStyle = ln.color ?? (cssVar("--muted-foreground", "#888"));
        ctx.lineWidth = ln.width ?? 1;
        ctx.setLineDash(Array.isArray(ln.dash) ? ln.dash : []);
        ctx.beginPath();
        if (axis === "x") {
          let x: number;
          if (isScatter) { x = rect.left + ((ln.value - xMin) / ((xMax - xMin) || 1)) * rect.width; }
          else if (horizontal) { const nL = Math.max(1, vrows.length); const rowH = rect.height / nL; x = rect.top + (ln.value + 0.5) * rowH; ctx.moveTo(rect.left, x); ctx.lineTo(rect.left + rect.width, x); ctx.stroke(); if (ln.label) { ctx.fillStyle = ln.color ?? "#888"; ctx.setLineDash([]); ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillText(ln.label, rect.left + 4, x - 2); } continue; }
          else { x = rect.left + (ln.value + 0.5) * groupW; }
          ctx.moveTo(x, rect.top); ctx.lineTo(x, rect.top + rect.height); ctx.stroke();
          if (ln.label) { ctx.fillStyle = ln.color ?? "#888"; ctx.setLineDash([]); ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText(ln.label, x - 4, rect.top + 4); }
        } else {
          if (!(axis in axisMin)) continue;
          const min = axisMin[axis] ?? 0; const max = axisMax[axis] ?? 1;
          if (horizontal) {
            const x = rect.left + ((ln.value - min) / ((max - min) || 1)) * rect.width;
            ctx.moveTo(x, rect.top); ctx.lineTo(x, rect.top + rect.height); ctx.stroke();
            if (ln.label) { ctx.fillStyle = ln.color ?? "#888"; ctx.setLineDash([]); ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(ln.label, x, rect.top + rect.height - 2); }
          } else {
            const y = rect.top + rect.height - ((ln.value - min) / ((max - min) || 1)) * rect.height;
            ctx.moveTo(rect.left, y); ctx.lineTo(rect.left + rect.width, y); ctx.stroke();
            if (ln.label) { ctx.fillStyle = ln.color ?? "#888"; ctx.setLineDash([]); ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(ln.label, rect.left + rect.width - 4, y - 2); }
          }
        }
      }
      ctx.restore();
    }
    if (isScatter) {
      series.forEach((s) => {
        const min = axisMin[s.yAxis] ?? 0;
        const max = axisMax[s.yAxis] || axisMax[primary] || 1;
        const color = resolve(s.color);
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        for (let i = 0; i < vrows.length; i++) {
          const { row, index } = vrows[i]!;
          const xv = xNum(row, index);
          const yv = toNum(row[s.key]);
          const x = rect.left + ((xv - xMin) / (xMax - xMin)) * rect.width;
          const y = rect.top + rect.height - ((yv - min) / (max - min || 1)) * rect.height;
          ctx.moveTo(x + 3.5, y);
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    } else if (horizontal) {
      const max = axisMax[primary] || 1;
      const rowH = rect.height / n;
      const bh = Math.min(40, (rowH * 0.7) / Math.max(1, p.stacked ? 1 : barSeries.length));
      const totalH = bh * Math.max(1, p.stacked ? 1 : barSeries.length);
      // grid vertical
      if (showGrid) {
        ctx.strokeStyle = cssVar("--border", "rgba(127,127,127,.2)");
        for (const t of (axisTicks[primary] ?? [])) {
          const x = rect.left + (t / max) * rect.width;
          ctx.beginPath(); ctx.moveTo(x, rect.top); ctx.lineTo(x, rect.top + rect.height); ctx.stroke();
        }
      }
      // x axis labels (values)
      ctx.fillStyle = cssVar("--muted-foreground", "#888");
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      for (const t of (axisTicks[primary] ?? [])) {
        const x = rect.left + (t / max) * rect.width;
        ctx.fillText(fmtY(t), x, rect.top + rect.height + 6);
      }
      // y labels (categories)
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      vrows.forEach(({ row, index }, i) => {
        const y = rect.top + i * rowH + rowH / 2;
        ctx.fillStyle = cssVar("--muted-foreground", "#888");
        ctx.fillText(catLabel(row, p.x, index, p.formatX), rect.left - 6, y);
      });
      barSeries.forEach((s, si) => {
        ctx.fillStyle = resolve(s.color);
        vrows.forEach(({ row }, i) => {
          const val = toNum(row[s.key]);
          let base = 0;
          if (p.stacked) { for (let k=0;k<si;k++) base += Math.max(0, toNum(row[barSeries[k]!.key])); }
          const v = p.stacked ? base + Math.max(0,val) : val;
          const x0 = rect.left + (base / max) * rect.width;
          const x1 = rect.left + (v / max) * rect.width;
          const eased = x0 + (x1 - x0) * progress;
          const y = rect.top + i * rowH + rowH / 2 - totalH / 2 + (p.stacked ? 0 : si * bh);
          ctx.fillRect(x0 + 1, y + 1, Math.max(0, eased - x0 - 2), bh - 2);
        });
      });
    } else {
    // bars
    barSeries.forEach((s, si) => {
      const min = axisMin[s.yAxis] ?? 0;
      const max = axisMax[s.yAxis] || axisMax[primary] || 1;
      ctx.beginPath();
      ctx.fillStyle = resolve(s.color);
      const dense = barW < 3;
      vrows.forEach(({ row }, i) => {
        const val = toNum(row[s.key]);
        let base = min > 0 ? min : 0;
        if (p.stacked && s.yAxis === primary) {
          base = 0;
          for (let k = 0; k < si; k++) { const bs = barSeries[k]!; if (bs.yAxis !== primary) continue; base += Math.max(0, toNum(row[bs.key])); }
        }
        const v = p.stacked && s.yAxis === primary ? base + Math.max(0, val) : val;
        const y0 = rect.top + rect.height - ((base - min) / (max - min || 1)) * rect.height;
        const y1 = rect.top + rect.height - ((v - min) / (max - min || 1)) * rect.height;
        const eased = y0 + (y1 - y0) * progress;
        const x = rect.left + i * groupW + groupW / 2 - barsTotalW / 2 + (p.stacked ? 0 : si * barW);
        if (dense) {
          const top = Math.min(y0, eased);
          ctx.rect(x + 1, top, Math.max(0.5, Math.abs(barW - 2)), Math.abs(y0 - eased));
        } else {
          roundRect(ctx, x + 1, eased, barW - 2, y0 - eased, 4);
        }
      });
      ctx.fill();
    });

    // lines / areas
    if (!(p.horizontal && type === "bar")) lineSeries.forEach((s) => {
      const min = axisMin[s.yAxis] ?? 0;
      const max = axisMax[s.yAxis] || axisMax[primary] || 1;
      const total = vrows.length;
      if (!total) return;
      const span = max - min || 1;
      const color = resolve(s.color);
      const xAt = (i: number) => rect.left + i * groupW + groupW / 2;
      const yAt = (val: number) =>
        rect.top + rect.height - ((val - min) / span) * rect.height * progress;
      type Pt = { x: number; y: number; val: number; i: number };
      let pts: Pt[];
      const maxPts = Math.max(1200, Math.floor(rect.width) * 2);
      if (total > maxPts) {
        // Largest-Triangle-Three-Buckets decimation: one representative point
        // per pixel column keeps shape and hover performance with big series.
        const threshold = Math.max(2, Math.floor(rect.width));
        const sampled = new Array<number>(threshold);
        let a = 0;
        sampled[0] = 0;
        const bucketSize = (total - 2) / (threshold - 2);
        for (let i = 0; i < threshold - 2; i++) {
          const rangeOffs = Math.floor((i + 1) * bucketSize) + 1;
          const rangeTo = Math.min(total, Math.floor((i + 2) * bucketSize) + 1);
          let avgX = 0, avgY = 0;
          const len = Math.max(1, rangeTo - rangeOffs);
          for (let j = rangeOffs; j < rangeTo; j++) {
            avgX += j;
            avgY += toNum(vrows[j]!.row[s.key]);
          }
          avgX /= len;
          avgY /= len;
          const ax = a;
          const ay = toNum(vrows[a]!.row[s.key]);
          const from = Math.floor(i * bucketSize) + 1;
          const to = Math.min(total, Math.floor((i + 1) * bucketSize) + 1);
          let best = from;
          let maxArea = -1;
          for (let j = from; j < to; j++) {
            const y = toNum(vrows[j]!.row[s.key]);
            const area = Math.abs((ax - avgX) * (y - ay) - (ax - j) * (avgY - ay));
            if (area > maxArea) { maxArea = area; best = j; }
          }
          sampled[i + 1] = best;
          a = best;
        }
        sampled[threshold - 1] = total - 1;
        pts = new Array(threshold);
        for (let i = 0; i < threshold; i++) {
          const idx = sampled[i]!;
          const val = toNum(vrows[idx]!.row[s.key]);
          pts[i] = { x: xAt(idx), y: yAt(val), val, i: idx };
        }
      } else {
        pts = new Array(total);
        for (let i = 0; i < total; i++) {
          const val = toNum(vrows[i]!.row[s.key]);
          pts[i] = { x: xAt(i), y: yAt(val), val, i };
        }
      }
      ctx.beginPath();
      if (s.smooth && pts.length > 2) smoothPath(ctx, pts);
      else { ctx.moveTo(pts[0]!.x, pts[0]!.y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y); }
      if (s.type === "area") {
        const last = pts[pts.length - 1]!;
        const first = pts[0]!;
        ctx.lineTo(last.x, rect.top + rect.height);
        ctx.lineTo(first.x, rect.top + rect.height);
        ctx.closePath();
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
        // stroke on top
        ctx.beginPath();
        if (s.smooth && pts.length > 2) smoothPath(ctx, pts);
        else { ctx.moveTo(pts[0]!.x, pts[0]!.y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y); }
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();

      // points
      ctx.fillStyle = color;
      if (p.points) {
        ctx.beginPath();
        for (let k = 0; k < pts.length; k++) {
          const pt = pts[k]!;
          ctx.moveTo(pt.x + 2.5, pt.y);
          ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    });

    }
    lastGeom = {
      rect,
      axisMin,
      axisMax,
      primary,
      groupW,
      n,
      xMin,
      xMax,
      vrows,
      dpr,
    };
    visibleCtx.setTransform(1, 0, 0, 1, 0, 0);
    visibleCtx.clearRect(0, 0, canvas.width, canvas.height);
    visibleCtx.drawImage(baseCanvas, 0, 0);
    visibleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHoverOverlay(visibleCtx);
    baseReady = true;
    lastDrawnHover = hover();
  }

  function drawHoverOverlay(ctx: CanvasRenderingContext2D) {
    const g = lastGeom;
    if (!g) return;
    const hov = hover();
    if (hov == null || hov < 0 || hov >= g.n) return;
    if (!isScatter) {
      const x = g.rect.left + hov * g.groupW + g.groupW / 2;
      ctx.save();
      ctx.strokeStyle = cssVar("--border", "rgba(127,127,127,.35)");
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, g.rect.top);
      ctx.lineTo(x, g.rect.top + g.rect.height);
      ctx.stroke();
      ctx.restore();
    }
    const vr = g.vrows[hov];
    if (!vr) return;
    const series = activeSeries();
    if (isScatter) {
      for (const s of series) {
        const min = g.axisMin[s.yAxis] ?? 0;
        const max = g.axisMax[s.yAxis] || g.axisMax[g.primary] || 1;
        const xv = p.x ? toNum(vr.row[p.x]) : vr.index;
        const x = g.rect.left + ((xv - g.xMin) / (g.xMax - g.xMin)) * g.rect.width;
        const y = g.rect.top + g.rect.height - ((toNum(vr.row[s.key]) - min) / (max - min || 1)) * g.rect.height;
        ctx.beginPath();
        ctx.fillStyle = resolve(s.color);
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      return;
    }
    const x = g.rect.left + hov * g.groupW + g.groupW / 2;
    for (const s of series) {
      if (s.type === "bar") continue;
      const min = g.axisMin[s.yAxis] ?? 0;
      const max = g.axisMax[s.yAxis] || g.axisMax[g.primary] || 1;
      const y = g.rect.top + g.rect.height - ((toNum(vr.row[s.key]) - min) / (max - min || 1)) * g.rect.height;
      ctx.beginPath();
      ctx.fillStyle = resolve(s.color);
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawHoverOnly() {
    if (
      !baseReady ||
      isPie ||
      !lastGeom ||
      baseCanvas.width !== canvas.width ||
      baseCanvas.height !== canvas.height
    ) {
      draw(1);
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.setTransform(lastGeom.dpr, 0, 0, lastGeom.dpr, 0, 0);
    drawHoverOverlay(ctx);
    lastDrawnHover = hover();
  }

  function drawPie(ctx: CanvasRenderingContext2D, rect: ChartRect, rows: ChartDatum[], series: NormalizedSeries[], all: NormalizedSeries[], progress: number) {
    const nameKey = p.name ?? "name";
    const valKey = p.value ?? series[0]?.key ?? "value";
    const values = rows.map((r) => Math.max(0, toNum(r[valKey])));
    const o = colorOverrides();
    const colors = (p.colors ?? PALETTE).map((c, i) => resolve(o["__pie_" + i] ?? c));
    const arcs = pieArcs(values);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const r = Math.min(rect.width, rect.height) / 2 - 4;
    const r0 = type === "donut" ? r * 0.58 : 0;
    const hov = hover();
    arcs.forEach((a, i) => {
      const span = (a.a1 - a.a0) * progress;
      if (span <= 0) return;
      const aa1 = a.a0 + span;
      const pop = hov === i ? 6 : 0;
      const mid = (a.a0 + aa1) / 2;
      const ox = Math.cos(mid) * pop;
      const oy = Math.sin(mid) * pop;
      ctx.beginPath();
      const path = new Path2D(arcPath(cx + ox, cy + oy, r, r0, a.a0, aa1 - 0.01));
      ctx.fillStyle = colors[i % colors.length]!;
      ctx.globalAlpha = hov != null && hov !== i ? 0.45 : 1;
      ctx.fill(path);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = cssVar("--background", "#ffffff");
      ctx.lineWidth = 2;
      ctx.stroke(path);
    });
  }

  function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rad: number) {
    const r = Math.min(rad, Math.abs(w) / 2, Math.abs(h) / 2);
    const hh = h;
    ctx.moveTo(x, y + hh);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + hh);
    ctx.closePath();
  }

  function smoothPath(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]) {
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1]!;
      const p1 = pts[i]!;
      const mx = (p0.x + p1.x) / 2;
      ctx.quadraticCurveTo(p0.x, p0.y, mx, (p0.y + p1.y) / 2);
    }
    const last = pts[pts.length - 1]!;
    ctx.lineTo(last.x, last.y);
  }


  function animateDraw() {
    if (!animate) { draw(1); return; }
    cancelAnimationFrame(raf);
    const start = performance.now();
    const dur = 450;
    const step = (now: number) => {
      const t = clamp((now - start) / dur, 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      draw(e);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // Redraw the canvas only when the hovered index actually changes; mousemove
  // fires far more often than hover does, and tooltip DOM updates stay per-move.
  function redrawIfHoverChanged() {
    const hv = hover();
    if (hv !== lastDrawnHover) { lastDrawnHover = hv; drawHoverOnly(); }
  }

  function updateTooltip(clientX: number, clientY: number) {
    const rows = getRows();
    const series = activeSeries();
    const rect = plotRect();
    const bounds = wrap.getBoundingClientRect();
    const x = clientX - bounds.left;
    const y = clientY - bounds.top;
    if (x < rect.left || x > rect.left + rect.width || y < rect.top || y > rect.top + rect.height) {
      hover(null); tip({ ...tip(), show: false }); redrawIfHoverChanged(); return;
    }
    const z = zoom();
    let start = 0;
    let end = rows.length - 1;
    if (!isPie && z && rows.length) {
      start = clamp(Math.min(z.start, z.end), 0, rows.length - 1);
      end = clamp(Math.max(z.start, z.end), 0, rows.length - 1);
    }
    const n = Math.max(1, end - start + 1);

    if (isPie) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = x - cx; const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const r = Math.min(rect.width, rect.height) / 2 - 4;
      const r0 = type === "donut" ? r * 0.58 : 0;
      if (dist < r0 || dist > r) { hover(null); tip({ ...tip(), show: false }); redrawIfHoverChanged(); return; }
      const valKey = p.value ?? series[0]?.key ?? "value";
      const values = rows.map((row) => Math.max(0, toNum(row[valKey])));
      const arcs = pieArcs(values);
      const pa = Math.atan2(dy, dx);
      let found = 0;
      for (let i = 0; i < arcs.length; i++) {
        let a0 = arcs[i]!.a0;
        let a1 = arcs[i]!.a1;
        let ppa = pa;
        while (ppa < a0) ppa += Math.PI * 2;
        if (ppa >= a0 && ppa < a1) { found = i; break; }
        found = i;
      }
      hover(found);
      const row = rows[found] ?? {};
      const nameKey = p.name ?? "name";
      const val = toNum(row[valKey]);
      const basePie = (p.colors ?? PALETTE)[found % (p.colors ?? PALETTE).length]!;
      const pieColor = colorOverrides()["__pie_" + found] ?? basePie;
      tip({ x: clamp(x + 12, 8, bounds.width - 160), y: clamp(y - 10, 8, bounds.height - 60), show: true, title: String(row[nameKey] ?? found), rows: [{ label: String(row[nameKey] ?? valKey), value: fmtY(val), color: pieColor }] });
      redrawIfHoverChanged();
      return;
    }

    if (isScatter) {
      const xKey = p.x;
      let xMin = Infinity, xMax = -Infinity;
      for (let i = start; i <= end; i++) {
        const row = rows[i];
        if (!row) continue;
        const xv = xKey ? toNum(row[xKey]) : i;
        if (xv < xMin) xMin = xv;
        if (xv > xMax) xMax = xv;
      }
      if (!Number.isFinite(xMin) || !Number.isFinite(xMax)) { xMin = 0; xMax = 1; }
      if (xMax === xMin) xMax = xMin + 1;
      const ranges = new Map<string, { min: number; max: number }>();
      for (const s of series) {
        if (!ranges.has(s.yAxis)) ranges.set(s.yAxis, tooltipRange(s.yAxis, series, rows, start, end));
      }
      let best = -1;
      let bestD = Infinity;
      for (let i = start; i <= end; i++) {
        const row = rows[i]!;
        const xv = xKey ? toNum(row[xKey]) : i;
        const px = rect.left + ((xv - xMin) / (xMax - xMin)) * rect.width;
        for (const s of series) {
          const range = ranges.get(s.yAxis)!;
          const max = range.max || 1;
          const min = range.min ?? 0;
          const py = rect.top + rect.height - ((toNum(row[s.key]) - min) / (max - min || 1)) * rect.height;
          const d = Math.hypot(px - x, py - y);
          if (d < bestD) { bestD = d; best = i - start; }
        }
      }
      if (best < 0 || bestD > 30) { hover(null); tip({ ...tip(), show: false }); redrawIfHoverChanged(); return; }
      const index = start + best;
      const row = rows[index]!;
      hover(best);
      const title = p.x ? String(row[p.x] ?? index) : String(index);
      const rowsTip = series.map(s => ({ label: s.label, value: fmtY(toNum(row[s.key])), color: s.color }));
      tip({ x: clamp(x + 12, 8, bounds.width - 180), y: clamp(y - 10, 8, bounds.height - 80), show: true, title, rows: rowsTip });
      redrawIfHoverChanged();
      return;
    }

    const groupW = rect.width / n;
    let idx = Math.round((x - rect.left - groupW / 2) / groupW);
    idx = clamp(idx, 0, n - 1);
    hover(idx);
    const index = start + idx;
    const row = rows[index] ?? {};
    const title = catLabel(row, p.x, index, p.formatX);
    const rowsTip = series.map(s => ({ label: s.label, value: fmtY(toNum(row[s.key])), color: s.color }));
    tip({ x: clamp(rect.left + idx * groupW + groupW / 2 + 12, 8, bounds.width - 180), y: clamp(y - 10, 8, bounds.height - 80), show: true, title, rows: rowsTip });
    redrawIfHoverChanged();
  }

  const axisAt = (mx: number, my: number): string | null => {
    const rect = plotRect();
    if (my < rect.top || my > rect.top + rect.height) return null;
    const leftAxes = axesUsed(activeSeries()).filter(a=>a.startsWith("left"));
    const rightAxes = axesUsed(activeSeries()).filter(a=>a.startsWith("right"));
    if (mx < rect.left && mx >= rect.left - leftAxes.length * 38 - 6) {
      const idx = Math.min(leftAxes.length - 1, Math.floor((rect.left - mx - 1) / 38));
      return leftAxes[Math.max(0, leftAxes.length - 1 - idx)] ?? leftAxes[0] ?? null;
    }
    if (mx > rect.left + rect.width && mx <= rect.left + rect.width + rightAxes.length * 38 + 6) {
      const idx = Math.min(rightAxes.length - 1, Math.floor((mx - (rect.left + rect.width) - 1) / 38));
      return rightAxes[idx] ?? rightAxes[0] ?? null;
    }
    return null;
  };

  overlay.addEventListener("mousemove", (e) => {
    const bounds = wrap.getBoundingClientRect();
    const mx = e.clientX - bounds.left;
    const my = e.clientY - bounds.top;
    if (brush()?.active) {
      const b = brush()!; brush({ ...b, x2: mx, y2: my });
      return;
    }
    if (axisDrag()) {
      overlay.style.cursor = "ns-resize";
      const d = axisDrag()!;
      const rect = plotRect();
      const dy = d.startY - my;
      const range = d.max - d.min || 1;
      if (d.mode === "zoom") {
        // drag up => zoom in (smaller range), drag down => zoom out
        const factor = Math.exp((-dy / Math.max(40, rect.height)) * 1.2);
        const mid = (d.min + d.max) / 2;
        const half = (range / 2) * factor;
        yDomain({ ...yDomain(), [d.axis]: { min: mid - half, max: mid + half } });
      } else {
        // pan
        const delta = (dy / Math.max(30, rect.height)) * range;
        yDomain({ ...yDomain(), [d.axis]: { min: d.min + delta, max: d.max + delta } });
      }
      draw(1);
      return;
    }
    overlay.style.cursor = axisAt(mx, my) ? "ns-resize" : (zoomMode === "select" ? "crosshair" : "default");
    if (showTooltip) updateTooltip(e.clientX, e.clientY);
  });
  overlay.addEventListener("mouseleave", () => { hover(null); tip({ ...tip(), show: false }); overlay.style.cursor = "default"; if (!brush()?.active) redrawIfHoverChanged(); });
  overlay.addEventListener("contextmenu", (e) => {
    const bounds = wrap.getBoundingClientRect();
    if (axisAt(e.clientX - bounds.left, e.clientY - bounds.top)) e.preventDefault();
  });
  overlay.addEventListener("mousedown", (e) => {
    if (isPie) return;
    const bounds = wrap.getBoundingClientRect();
    const x = e.clientX - bounds.left;
    const y = e.clientY - bounds.top;
    const rect = plotRect();
    // axis drag (Y axis gutter)
    const leftAxes = axesUsed(activeSeries()).filter(a=>a.startsWith("left"));
    const rightAxes = axesUsed(activeSeries()).filter(a=>a.startsWith("right"));
    if (y >= rect.top && y <= rect.top + rect.height) {
      if (x < rect.left) {
        const idx = Math.min(leftAxes.length - 1, Math.floor((rect.left - x - 1) / 38));
        const axis = leftAxes[Math.max(0, leftAxes.length - 1 - idx)] ?? leftAxes[0];
        if (axis) { e.preventDefault(); const dom = yDomain()[axis]; axisDrag({ axis, startY: y, min: dom?.min ?? axisMinValue(axis), max: dom?.max ?? axisMaxValue(axis), mode: e.button === 2 ? "zoom" : "pan" }); return; }
      }
      if (x > rect.left + rect.width) {
        const idx = Math.min(rightAxes.length - 1, Math.floor((x - (rect.left + rect.width) - 1) / 38));
        const axis = rightAxes[idx] ?? rightAxes[0];
        if (axis) { e.preventDefault(); const dom = yDomain()[axis]; axisDrag({ axis, startY: y, min: dom?.min ?? axisMinValue(axis), max: dom?.max ?? axisMaxValue(axis), mode: e.button === 2 ? "zoom" : "pan" }); return; }
      }
    }
    if (zoomMode !== "select") return;
    e.preventDefault();
    brush({ x1: x, y1: y, x2: x, y2: y, active: true });
  });
  const onMouseUp = (e: MouseEvent) => {
    if (axisDrag()) { axisDrag(null); overlay.style.cursor = "default"; return; }
    const b = brush();
    if (!b?.active) return;
    const rect = plotRect();
    const xA = clamp(Math.min(b.x1, b.x2), rect.left, rect.left + rect.width);
    const xB = clamp(Math.max(b.x1, b.x2), rect.left, rect.left + rect.width);
    const yA = clamp(Math.min(b.y1, b.y2), rect.top, rect.top + rect.height);
    const yB = clamp(Math.max(b.y1, b.y2), rect.top, rect.top + rect.height);
    brush(null);
    const vrows = visibleRows();
    const n = Math.max(1, vrows.length);
    const groupW = rect.width / n;
    const i0 = clamp(Math.floor((xA - rect.left) / groupW), 0, n - 1);
    const i1 = clamp(Math.floor((xB - rect.left) / groupW), 0, n - 1);
    if (Math.abs(xB - xA) > 8 && Math.abs(yB - yA) > 8 && i1 >= i0) {
      const realStart = vrows[i0]!.index;
      const realEnd = vrows[i1]!.index;
      // map y selection to values (primary axis)
      const primary = primaryAxisName(axesUsed(activeSeries()));
      const dom = yDomain()[primary];
      const min = dom?.min ?? axisMinValue(primary);
      const max = dom?.max ?? axisMaxValue(primary);
      const yMaxSel = min + ((rect.top + rect.height - yA) / rect.height) * (max - min);
      const yMinSel = min + ((rect.top + rect.height - yB) / rect.height) * (max - min);
      zoom({ start: realStart, end: realEnd, yMin: yMinSel, yMax: yMaxSel });
      tip({ ...tip(), show: false });
      animateDraw();
    } else if (Math.abs(xB - xA) > 8 && i1 > i0) {
      const realStart = vrows[i0]!.index;
      const realEnd = vrows[i1]!.index;
      zoom({ start: realStart, end: realEnd });
      tip({ ...tip(), show: false });
      animateDraw();
    } else {
      draw(1);
    }
  };
  window.addEventListener("mouseup", onMouseUp);
  overlay.addEventListener("dblclick", () => { if (zoom() || Object.keys(yDomain()).length) { zoom(null); yDomain({}); animateDraw(); } });

  overlay.addEventListener("click", (e) => {
    if (!p.onSelect) return;
    const rows = getRows();
    const series = activeSeries();
    const vrows = visibleRows();
    const hov = hover();
    if (hov == null || !vrows[hov]) return;
    const { row, index } = vrows[hov]!;
    p.onSelect({
      index,
      label: catLabel(row, p.x, index, p.formatX),
      row: row as any,
      values: series.map(s => ({ key: s.key, label: s.label, value: toNum(row[s.key]), color: s.color })),
    });
  });

  const legendCleanups: (() => void)[] = [];
  const makeColorDot = (key: string, getColor: () => string) => {
    const open = signal(false);
    const guard = createDismissGuard();
    const panel = h("div", { class: "sp-color-picker-panel sp-chart-color-panel", role: "dialog", tabindex: "-1" },
      Color({ value: getColor, onValueChange: (hex: string) => { colorOverrides({ ...colorOverrides(), [key]: hex }); animateDraw(); } })
    ) as HTMLElement;
    const dot = h("button", {
      type: "button",
      class: "sp-chart-legend-dot-btn",
      "aria-label": t("sp.changeColor"),
      style: () => `background:${getColor()};`,
      onclick: (e: MouseEvent) => { e.stopPropagation(); if (guard.recent()) return; open(!open()); },
    }) as HTMLButtonElement;
    const dispose = createFloating({ open: () => open(), onClose: () => open(false), onOutside: () => { guard.mark(); open(false); }, content: panel, anchor: dot, side: "bottom", align: "start", sideOffset: 6, guard });
    legendCleanups.push(dispose);
    return dot;
  };

  // legend
  const legend = () => {
    if (!showLegend) return null;
    const all = seriesAll();
    const items = isPie
      ? getRows().map((row, i) => {
          const k = "__pie_" + i;
          const base = (p.colors ?? PALETTE)[i % (p.colors ?? PALETTE).length]!;
          return { key: k, label: catLabel(row, p.name, i, p.formatX), color: () => colorOverrides()[k] ?? base, pie: true as const };
        })
      : getSeries(p).map(s => ({ key: s.key, label: s.label, color: () => colorOverrides()[s.key] ?? s.color, pie: false as const }));
    if (!items.length) return null;
    return h("div", { class: "sp-chart-legend" }, items.map((s: any) => h("div", {
      class: () => cn("sp-chart-legend-item", !s.pie && hidden().has(s.key) && "is-off"),
    }, [
      makeColorDot(s.key, s.color),
      h("button", {
        type: "button",
        class: "sp-chart-legend-label",
        onclick: () => {
          if (s.pie) return;
          const next = new Set(hidden());
          if (next.has(s.key)) next.delete(s.key); else next.add(s.key);
          const total = getSeries(p).length;
          if (next.size >= total) return;
          hidden(next);
          animateDraw();
        },
      }, s.label),
    ])));
  };

  // initial render / observe
  requestAnimationFrame(() => {
    animateDraw();
    ro = new ResizeObserver(() => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; draw(1); });
    });
    ro.observe(wrap);
  });

  // redraw when data source is reactive (effect tracks signal reads inside p.data)
  if (typeof p.data === "function") {
    let first = true;
    const stopEffect = effect(() => {
      readData(p.data as () => ChartDatum[]); // track only signals read by the data fn
      untrack(() => {
        _vrowsCache = null;
        if (first) { first = false; return; } // initial rAF draws once mounted/measured
        animateDraw();
      });
    });
    (wrap as any)._chartCleanup = stopEffect;
  }

  const root = h("div", {
    ...Object.fromEntries(Object.entries(props).filter(([k]) => !["type","data","x","y","name","value","height","stacked","horizontal","smooth","tooltip","legend","grid","animate","zoom","colors","formatY","formatX","band","line","aria-label","class","onSelect"].includes(k))),
    class: mergeClass("sp-chart", p.class as PropValue<string>),
    role: "img",
    "aria-label": p["aria-label"] ?? t("sp.chart"),
  }, [
    h("div", { class: "sp-chart-top" }, [
      h("div", { class: "sp-chart-top-main" }, [untrack(() => legend())]),
      h("div", { class: "sp-chart-top-actions" }, [
        () => (zoom() || Object.keys(yDomain()).length)
          ? h("button", { type: "button", class: "sp-chart-reset", onclick: () => { zoom(null); yDomain({}); animateDraw(); } }, t("sp.resetZoom"))
          : null,
      ]),
    ]),
    wrap,
  ]) as Element;

  // cleanup
  const prev = (root as any)._cln;
  (root as any)._cln = Array.isArray(prev) ? prev : [];
  (root as any)._cln.push(() => { ro?.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(resizeRaf); window.removeEventListener("mouseup", onMouseUp); (wrap as any)._chartCleanup?.(); legendCleanups.forEach(fn => fn()); });

  return root;
}
