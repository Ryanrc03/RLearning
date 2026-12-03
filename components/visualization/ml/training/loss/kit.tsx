import type { ReactNode } from "react";
import VisualizationFrame from "@/components/visualization/VisualizationFrame";

// Shared pieces of the Loss Functions figures. Colors are CSS variables: the
// `.bah-note` tokens plus `.loss-note` additions in styles/visualization.css,
// so every figure follows the OS dark preference.
//
// Color by meaning, the same on the whole page:
//   green  = the correct class / positive pair / counted token
//   red    = wrong class / negative pair / pushed down
//   grey   = baseline curve, masked or reference parts
//   blue / orange / purple = the losses being compared (MSE / MAE or CE / Huber)
export const C = {
  ink: "var(--bah-ink)",
  sub: "var(--bah-sub)",
  surface: "var(--bah-surface)",
  grid: "var(--vline)",
  blue: "var(--bah-c1)",
  blueFill: "var(--bah-t1)",
  orange: "var(--bah-c2)",
  orangeFill: "var(--bah-t2)",
  green: "var(--bah-c3)",
  greenFill: "var(--bah-t3)",
  yellow: "var(--bah-c4)",
  yellowFill: "var(--bah-t4)",
  purple: "var(--bah-c5)",
  purpleFill: "var(--bah-t5)",
  red: "var(--loss-red)",
  redFill: "var(--loss-red-fill)",
  grey: "var(--bah-grey)",
} as const;

type FrameProps = { title: string; description?: string; footnote?: ReactNode; children: ReactNode };

export function LossFrame({ title, description, footnote, children }: FrameProps) {
  return (
    <div className="bah-note loss-note">
      <VisualizationFrame title={title} description={description} footnote={footnote}>{children}</VisualizationFrame>
    </div>
  );
}

/** Two decimals in SVG coordinates keep server and client markup identical. */
export const r2 = (v: number): number => Math.round(v * 100) / 100;

export const f2 = (v: number): string => v.toFixed(2);
export const f3 = (v: number): string => v.toFixed(3);
export const f4 = (v: number): string => v.toFixed(4);
/** Signed number with a real minus sign. */
export const signed = (v: number, digits = 2): string => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
export const pct = (v: number, digits = 1): string => `${(v * 100).toFixed(digits)}%`;
/** Small positive numbers without a row of zeros: 0.0001 stays readable. */
export function compact(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 100) return v.toFixed(0);
  if (a >= 0.01) return v.toFixed(3);
  if (a >= 0.0001) return v.toPrecision(2);
  // 1.0e-6 → 1.0×10⁻⁶
  const [m, exp] = v.toExponential(1).split("e");
  const sup = String(Number(exp)).replace(/[-0-9]/g, (ch) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(ch)]);
  return `${m}×10${sup}`;
}

export function sample(fn: (x: number) => number, from: number, to: number, n = 160): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / n;
    return [x, fn(x)] as [number, number];
  });
}

export type ChartFrame = { x: (v: number) => number; y: (v: number) => number; x0: number; x1: number; y0: number; y1: number; clip: string };

type ChartProps = {
  /** Unique on the page; names the clip path. */
  id: string;
  label: string;
  w?: number;
  h?: number;
  xDomain: [number, number];
  yDomain: [number, number];
  xTicks: number[];
  yTicks: number[];
  xLabel?: string;
  yLabel?: string;
  xFormat?: (v: number) => string;
  yFormat?: (v: number) => string;
  minWidth?: number;
  children: (f: ChartFrame) => ReactNode;
};

const tick = (v: number): string => String(Math.round(v * 1000) / 1000);

/** One cartesian panel in its own svg; curves drawn inside `clip` cannot leave the plot area. */
export function Chart({ id, label, w = 420, h = 280, xDomain, yDomain, xTicks, yTicks, xLabel, yLabel, xFormat = tick, yFormat = tick, minWidth = 280, children }: ChartProps) {
  const x0 = 46;
  const x1 = w - 12;
  const y0 = h - 38;
  const y1 = 12;
  const x = (v: number) => r2(x0 + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * (x1 - x0));
  const y = (v: number) => r2(y0 - ((v - yDomain[0]) / (yDomain[1] - yDomain[0])) * (y0 - y1));
  const clipId = `${id}-clip`;
  return (
    <div className="viz-scroll">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} style={{ minWidth }}>
        <defs>
          <clipPath id={clipId}><rect x={x0} y={y1} width={x1 - x0} height={y0 - y1} /></clipPath>
        </defs>
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={x(t)} y1={y1} x2={x(t)} y2={y0} stroke={C.grid} strokeWidth={1} />
            <text x={x(t)} y={y0 + 15} fontSize={11} textAnchor="middle" fill={C.sub}>{xFormat(t)}</text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={x0} y1={y(t)} x2={x1} y2={y(t)} stroke={C.grid} strokeWidth={1} />
            <text x={x0 - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill={C.sub}>{yFormat(t)}</text>
          </g>
        ))}
        <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={C.sub} strokeWidth={1.2} />
        <line x1={x0} y1={y0} x2={x0} y2={y1} stroke={C.sub} strokeWidth={1.2} />
        {xLabel && <text x={(x0 + x1) / 2} y={h - 6} fontSize={11.5} textAnchor="middle" fill={C.ink}>{xLabel}</text>}
        {yLabel && <text x={13} y={(y0 + y1) / 2} fontSize={11.5} textAnchor="middle" fill={C.ink} transform={`rotate(-90 13 ${(y0 + y1) / 2})`}>{yLabel}</text>}
        {children({ x, y, x0, x1, y0, y1, clip: `url(#${clipId})` })}
      </svg>
    </div>
  );
}

type LineProps = { f: ChartFrame; points: readonly (readonly [number, number])[]; color: string; width?: number; dashed?: boolean; opacity?: number };

export function Line({ f, points, color, width = 2.2, dashed, opacity = 1 }: LineProps) {
  const d = points.map(([px, py], i) => `${i === 0 ? "M" : "L"}${f.x(px)} ${f.y(py)}`).join(" ");
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dashed ? "5 4" : undefined} strokeLinejoin="round" opacity={opacity} clipPath={f.clip} />;
}

type DotProps = { f: ChartFrame; x: number; y: number; color: string; label?: string; side?: "right" | "left" | "above"; r?: number };

export function Dot({ f, x, y, color, label, side = "right", r = 5 }: DotProps) {
  const cx = f.x(x);
  const cy = Math.max(f.y1, Math.min(f.y0, f.y(y)));
  const dx = side === "right" ? 9 : side === "left" ? -9 : 0;
  const dy = side === "above" ? -10 : 4;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 2.5} fill={C.surface} opacity={0.9} />
      <circle cx={cx} cy={cy} r={r} fill={color} />
      {label && <text x={cx + dx} y={cy + dy} fontSize={11.5} fontWeight={600} textAnchor={side === "right" ? "start" : side === "left" ? "end" : "middle"} fill={color} className="mono" stroke={C.surface} strokeWidth={3} paintOrder="stroke">{label}</text>}
    </g>
  );
}

export function Stats({ items }: { items: { k: ReactNode; v: ReactNode; color?: string }[] }) {
  return (
    <div className="viz-stat">
      {items.map((it, i) => (
        <div key={i}><small>{it.k}</small><b style={it.color ? { color: it.color } : undefined}>{it.v}</b></div>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { color: string; label: string; dashed?: boolean }[] }) {
  return (
    <div className="viz-legend">
      {items.map((it) => (
        <span key={it.label}><i style={it.dashed ? { background: "transparent", border: `1.5px dashed ${it.color}` } : { background: it.color }} />{it.label}</span>
      ))}
    </div>
  );
}

export function Narr({ tone, children }: { tone?: "good" | "warn" | "bad"; children: ReactNode }) {
  return <p className={`viz-narr${tone ? ` is-${tone}` : ""}`} aria-live="polite">{children}</p>;
}

/** A 0 … max bar inside a table cell. */
export function MiniBar({ value, max = 1, color }: { value: number; max?: number; color: string }) {
  const w = max === 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return <span className="loss-bar"><span style={{ width: `${r2(w)}%`, background: color }} /></span>;
}

/** A bar that grows left of the centre for negative values and right for positive ones. */
export function SignedBar({ value, max, negColor = C.green, posColor = C.red }: { value: number; max: number; negColor?: string; posColor?: string }) {
  const w = max === 0 ? 0 : Math.min(50, (Math.abs(value) / max) * 50);
  return (
    <span className="loss-bar is-signed">
      <span style={{ width: `${r2(w)}%`, left: value < 0 ? `${r2(50 - w)}%` : "50%", background: value < 0 ? negColor : posColor }} />
    </span>
  );
}
