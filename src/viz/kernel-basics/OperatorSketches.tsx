import type { ReactNode } from "react";
import type { Locale } from "../../lib/i18n";
import { MEAN, SCALED, X, fmt } from "./rmsnorm";
import { GALLERY } from "./strings";

/* 每个算子一张 260×150 的小示意图。数值全部是字面量或由字面量推出;
   算出来的坐标统一保留两位小数,避免不同 JS 引擎在末位上不一致。 */

const CELL = 16;
const STEP = CELL + 2;
const n = (value: number) => Math.round(value * 100) / 100;

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return <svg className="kb-g-svg" viewBox="0 0 260 150" role="img" aria-label={label}>{children}</svg>;
}

function Cells({ x, y, rows, cols, tone }: {
  x: number; y: number; rows: number; cols: number; tone: (row: number, col: number) => string;
}) {
  return <g>{Array.from({ length: rows * cols }, (_, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    return <rect key={index} x={x + col * STEP} y={y + row * STEP} width={CELL} height={CELL} rx={3}
      className={`kb-g-cell ${tone(row, col)}`} />;
  })}</g>;
}

function Arrow({ from, to }: { from: [number, number]; to: [number, number] }) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const corner = (delta: number) => `${n(to[0] - 6 * Math.cos(angle + delta))},${n(to[1] - 6 * Math.sin(angle + delta))}`;
  return <g className="kb-g-arrow">
    <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
    <polygon points={`${to[0]},${to[1]} ${corner(0.45)} ${corner(-0.45)}`} />
  </g>;
}

function Bars({ values, x0, base, scale, width, step, tone, labels = false, digits }: {
  values: number[]; x0: number; base: number; scale: number; width: number; step: number;
  tone: (index: number) => string; labels?: boolean; digits?: number;
}) {
  return <g>{values.map((value, index) => {
    const height = Math.max(Math.abs(value) * scale, 1);
    const top = value >= 0 ? base - height : base;
    const x = x0 + index * step;
    return <g key={index}>
      <rect x={x} y={n(top)} width={width} height={n(height)} rx={2} className={`kb-g-cell ${tone(index)}`} />
      {labels && <text x={x + width / 2} y={n(value >= 0 ? top - 4 : top + height + 11)} textAnchor="middle">{digits === undefined ? value : value.toFixed(digits)}</text>}
    </g>;
  })}</g>;
}

function MatrixProduct({ label, single }: { label: string; single: boolean }) {
  const rows = single ? 1 : 3;
  const y = single ? 58 : 40;
  const names = single ? ["x · 1×K", "W · K×N", "y · 1×N"] : ["A · M×K", "B · K×N", "C · M×N"];
  const hit = single ? 0 : 1;
  return <Frame label={label}>
    <g transform="translate(27 0)">
      <Cells x={14} y={y} rows={rows} cols={4} tone={(row) => (row === hit ? "is-in" : "")} />
      <text x={97} y={71} textAnchor="middle" className="kb-g-op">×</text>
      <Cells x={110} y={31} rows={4} cols={2} tone={(_, col) => (col === 0 ? "is-w" : "")} />
      <text x={158} y={71} textAnchor="middle" className="kb-g-op">=</text>
      <Cells x={172} y={y} rows={rows} cols={2} tone={(row, col) => (row === hit && col === 0 ? "is-out" : "")} />
      {[49, 127, 189].map((x, index) => <text key={x} x={x} y={128} textAnchor="middle">{names[index]}</text>)}
    </g>
  </Frame>;
}

function RmsNormSketch({ label }: { label: string }) {
  const rms = Math.sqrt(MEAN);
  const base = 74;
  const scale = 10;
  return <Frame label={label}>
    {[{ x0: 16, values: X, level: rms, tone: "is-in" }, { x0: 151, values: SCALED, level: 1, tone: "is-out" }].map((group) => (
      <g key={group.x0}>
        <line x1={group.x0 - 4} y1={base} x2={group.x0 + 97} y2={base} className="kb-g-axis" />
        {[-1, 1].map((sign) => <line key={sign} x1={group.x0 - 4} x2={group.x0 + 97}
          y1={n(base - sign * group.level * scale)} y2={n(base - sign * group.level * scale)} className="kb-g-dash" />)}
        <Bars values={group.values} x0={group.x0} base={base} scale={scale} width={9} step={12} tone={() => group.tone} />
        <text x={group.x0 + 46} y={22} textAnchor="middle">RMS = {fmt(group.level)}</text>
      </g>
    ))}
    <Arrow from={[119, base]} to={[143, base]} />
    <text x={131} y={base - 8} textAnchor="middle">÷ {fmt(rms)}</text>
  </Frame>;
}

function RopeSketch({ label }: { label: string }) {
  const cx = 118;
  const cy = 80;
  const radius = 50;
  const at = (degrees: number, r = radius): [number, number] => {
    const radians = (degrees * Math.PI) / 180;
    return [n(cx + r * Math.cos(radians)), n(cy - r * Math.sin(radians))];
  };
  const angles = [15, 50, 85];
  return <Frame label={label}>
    <circle cx={cx} cy={cy} r={radius} className="kb-g-dash" />
    <line x1={cx - radius - 8} y1={cy} x2={cx + radius + 8} y2={cy} className="kb-g-axis" />
    <line x1={cx} y1={cy - radius - 8} x2={cx} y2={cy + radius + 8} className="kb-g-axis" />
    {angles.slice(1).map((angle, index) => {
      const start = at(angles[index], 26);
      const end = at(angle, 26);
      const mid = at((angles[index] + angle) / 2, 36);
      return <g key={angle}>
        <path d={`M${start[0]} ${start[1]} A26 26 0 0 0 ${end[0]} ${end[1]}`} className="kb-g-arc" />
        <text x={mid[0]} y={mid[1] + 4} textAnchor="middle">θ</text>
      </g>;
    })}
    {angles.map((angle, index) => {
      const tip = at(angle);
      const name = at(angle, radius + 10);
      return <g key={angle} className={index === 0 ? "kb-g-vector is-in" : "kb-g-vector is-out"}>
        <Arrow from={[cx, cy]} to={tip} />
        <text x={name[0]} y={name[1] + 4} textAnchor={index === 2 ? "middle" : "start"}>m = {index}</text>
      </g>;
    })}
  </Frame>;
}

function AttentionSketch({ label }: { label: string }) {
  const tokens = [20, 72, 124, 176];
  const weights = [0.1, 0.6, 0.2, 0.1];
  return <Frame label={label}>
    {tokens.map((x, index) => {
      const center = x + 20;
      return <g key={x}>
        <line x1={130} y1={110} x2={center} y2={38} className="kb-g-weight" strokeWidth={n(1 + weights[index] * 7)} />
        <rect x={x} y={16} width={40} height={22} rx={5} className="kb-g-cell is-in" />
        <text x={center} y={31} textAnchor="middle" className="kb-g-ink">k{"₁₂₃₄"[index]} v{"₁₂₃₄"[index]}</text>
        <text x={n(center + (130 - center) * 0.38 + (center < 130 ? -13 : 13))} y={70} textAnchor="middle">{weights[index]}</text>
      </g>;
    })}
    <rect x={110} y={110} width={40} height={22} rx={5} className="kb-g-cell" />
    <text x={130} y={125} textAnchor="middle" className="kb-g-ink">q</text>
    <Arrow from={[153, 121]} to={[176, 121]} />
    <text x={181} y={125} className="kb-g-result">Σ wᵢ · vᵢ</text>
  </Frame>;
}

function SiluSketch({ label }: { label: string }) {
  const sx = (value: number) => n(130 + value * 20);
  const sy = (value: number) => n(100 - value * 17);
  const points = Array.from({ length: 41 }, (_, index) => {
    const x = -5 + index * 0.25;
    return `${sx(x)},${sy(x / (1 + Math.exp(-x)))}`;
  }).join(" ");
  return <Frame label={label}>
    <line x1={26} y1={100} x2={234} y2={100} className="kb-g-axis" />
    <line x1={130} y1={10} x2={130} y2={128} className="kb-g-axis" />
    {[-4, -2, 2, 4].map((tick) => <g key={tick}>
      <line x1={sx(tick)} y1={97} x2={sx(tick)} y2={103} className="kb-g-axis" />
      <text x={sx(tick)} y={116} textAnchor="middle">{tick}</text>
    </g>)}
    {[2, 4].map((tick) => <g key={tick}>
      <line x1={127} y1={sy(tick)} x2={133} y2={sy(tick)} className="kb-g-axis" />
      <text x={122} y={sy(tick) + 4} textAnchor="end">{tick}</text>
    </g>)}
    <polyline points={points} className="kb-g-curve" />
    <text x={236} y={96} textAnchor="end">x</text>
  </Frame>;
}

function MoeSketch({ label, lang }: { label: string; lang: Locale }) {
  const experts = [0, 1, 2, 3, 4, 5];
  const gates: Record<number, number> = { 1: 0.7, 4: 0.3 };
  return <Frame label={label}>
    <rect x={10} y={63} width={34} height={24} rx={5} className="kb-g-cell is-in" />
    <text x={27} y={79} textAnchor="middle" className="kb-g-ink">x</text>
    <Arrow from={[46, 75]} to={[60, 75]} />
    <rect x={62} y={63} width={50} height={24} rx={5} className="kb-g-cell" />
    <text x={87} y={79} textAnchor="middle" className="kb-g-ink">{GALLERY.router[lang]}</text>
    {experts.map((index) => {
      const y = 9 + index * 22;
      const picked = index in gates;
      return <g key={index}>
        <line x1={112} y1={75} x2={142} y2={y + 8} className={`kb-g-route ${picked ? "is-on" : "is-off"}`} />
        <rect x={142} y={y} width={42} height={16} rx={4} className={`kb-g-cell ${picked ? "is-w" : ""}`} />
        <text x={163} y={y + 12} textAnchor="middle" className={picked ? "kb-g-ink" : ""}>E{"₁₂₃₄₅₆"[index]}</text>
        {picked && <>
          <line x1={184} y1={y + 8} x2={215} y2={index < 3 ? 68 : 82} className="kb-g-route is-on" />
          <text x={203} y={index < 3 ? 46 : 108} textAnchor="middle">{gates[index]}</text>
        </>}
      </g>;
    })}
    <circle cx={225} cy={75} r={11} className="kb-g-cell is-out" />
    <text x={225} y={80} textAnchor="middle" className="kb-g-ink">+</text>
  </Frame>;
}

function SoftmaxSketch({ label }: { label: string }) {
  const logits = [2, 1, 0.1, -1];
  const exps = logits.map((value) => Math.exp(value));
  const total = exps.reduce((sum, value) => sum + value, 0);
  const probs = exps.map((value) => Math.round((value / total) * 100) / 100);
  return <Frame label={label}>
    <line x1={16} y1={78} x2={112} y2={78} className="kb-g-axis" />
    <Bars values={logits} x0={20} base={78} scale={18} width={16} step={24} tone={() => "is-in"} labels />
    <text x={64} y={130} textAnchor="middle">z</text>
    <Arrow from={[119, 78]} to={[143, 78]} />
    <line x1={148} y1={96} x2={244} y2={96} className="kb-g-axis" />
    <Bars values={probs} x0={152} base={96} scale={90} width={16} step={24} tone={() => "is-out"} labels digits={2} />
    <text x={196} y={130} textAnchor="middle">p</text>
  </Frame>;
}

function TopKSketch({ label, lang }: { label: string; lang: Locale }) {
  const probs = [0.4, 0.25, 0.15, 0.1, 0.06, 0.04];
  return <Frame label={label}>
    <line x1={27} y1={104} x2={233} y2={104} className="kb-g-axis" />
    <Bars values={probs} x0={33} base={104} scale={190} width={24} step={34} tone={(index) => (index < 3 ? "is-in" : "is-off")} labels digits={2} />
    <path d="M33 111 v5 H125 v-5" className="kb-g-axis" />
    <text x={79} y={131} textAnchor="middle">{GALLERY.kept[lang]}</text>
    <path d="M135 111 v5 H227 v-5" className="kb-g-dash" />
    <text x={181} y={131} textAnchor="middle">{GALLERY.dropped[lang]}</text>
  </Frame>;
}

export function OperatorSketch({ id, label, lang }: { id: string; label: string; lang: Locale }) {
  switch (id) {
    case "gemm": return <MatrixProduct label={label} single={false} />;
    case "gemv": return <MatrixProduct label={label} single />;
    case "rmsnorm": return <RmsNormSketch label={label} />;
    case "rope": return <RopeSketch label={label} />;
    case "attention": return <AttentionSketch label={label} />;
    case "silu": return <SiluSketch label={label} />;
    case "moe": return <MoeSketch label={label} lang={lang} />;
    case "softmax": return <SoftmaxSketch label={label} />;
    default: return <TopKSketch label={label} lang={lang} />;
  }
}
