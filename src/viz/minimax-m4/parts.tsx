import type { CSSProperties, ReactNode } from "react";

/* 本课各图共用的小部件:静态图外壳、分段切换、SVG 方块与箭头 */

export const tone = (color: string) => ({ "--m4-c": color }) as CSSProperties;

export const C = {
  main: "var(--series-1)",
  index: "var(--series-2)",
  moe: "var(--series-3)",
  io: "var(--series-4)",
  vision: "var(--series-7)",
  muted: "var(--muted)",
} as const;

interface StageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** 不带播放器的图外壳,结构与 VizStage 一致 */
export function Stage({ title, subtitle, children, footer }: StageProps) {
  return (
    <figure className="viz-stage m4-viz" style={{ margin: "1.6rem 0" }}>
      <div className="viz-head">
        <span className="viz-title">{title}</span>
        {subtitle && <span className="viz-subtitle">{subtitle}</span>}
      </div>
      {children}
      {footer && <div className="viz-footer">{footer}</div>}
    </figure>
  );
}

interface SegProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Seg<T extends string | number>({ label, options, value, onChange }: SegProps<T>) {
  return (
    <div className="m4-seg" role="group" aria-label={label}>
      <span className="m4-seg-label">{label}</span>
      {options.map((option) => (
        <button
          type="button"
          className="viz-btn"
          key={String(option.value)}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface BoxProps {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  color: string;
  on?: boolean;
  dim?: boolean;
  hidden?: boolean;
  dashed?: boolean;
}

export function Box({ x, y, w, h, label, sub, color, on, dim, hidden, dashed }: BoxProps) {
  const state = `${on ? " is-on" : ""}${dim ? " is-dim" : ""}${hidden ? " is-hidden" : ""}${dashed ? " is-dashed" : ""}`;
  return (
    <g className={`m4-box${state}`} style={tone(color)}>
      <rect x={x} y={y} width={w} height={h} rx={6} />
      <text x={x + w / 2} y={y + h / 2 + (sub ? -2 : 4)} textAnchor="middle" className="m4-strong">
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" className="m4-muted">
          {sub}
        </text>
      )}
    </g>
  );
}

interface ArrowProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  className?: string;
}

export function Arrow({ x1, y1, x2, y2, className = "" }: ArrowProps) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = 7;
  const corner = (delta: number) =>
    `${(x2 - head * Math.cos(angle + delta)).toFixed(1)},${(y2 - head * Math.sin(angle + delta)).toFixed(1)}`;
  return (
    <g className={`m4-wire ${className}`}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <polygon points={`${x2},${y2} ${corner(0.42)} ${corner(-0.42)}`} />
    </g>
  );
}
