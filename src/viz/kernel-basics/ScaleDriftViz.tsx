import { useState } from "react";
import Legend from "../../components/core/Legend";
import type { Locale } from "../../lib/i18n";
import { DRIFT } from "./strings";
import "./styles.css";

/* 教学模型:每个块收到的输入的 RMS。
   没有归一化时,每层把向量放大同一个倍数,第 l 层的输入是 factor^l;
   有 RMSNorm 时,每个块的输入先被缩放到 RMS = 1。纵轴是 log10。 */
const LAYERS = 32;
const FP16_MAX = 65504;
const FP16_MIN_NORMAL = 2 ** -14;
const DECADES = 8;
const PLOT = { left: 64, right: 600, top: 18, bottom: 238 };
const MID = (PLOT.top + PLOT.bottom) / 2;
const PX_PER_DECADE = (PLOT.bottom - PLOT.top) / (2 * DECADES);
const WITHOUT = "var(--series-2)";
const WITH = "var(--series-3)";

const n = (value: number) => Math.round(value * 100) / 100;
const sx = (layer: number) => n(PLOT.left + (layer * (PLOT.right - PLOT.left)) / LAYERS);
const sy = (value: number) => n(MID - Math.max(-DECADES, Math.min(DECADES, Math.log10(value))) * PX_PER_DECADE);

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const power = (exponent: number) =>
  `10${exponent < 0 ? "⁻" : ""}${String(Math.abs(exponent)).split("").map((digit) => SUPERSCRIPT[Number(digit)]).join("")}`;

function formatSize(value: number): string {
  if (value >= 1e5 || value < 1e-3) {
    let exponent = Math.floor(Math.log10(value));
    let mantissa = Number((value / 10 ** exponent).toFixed(1));
    if (mantissa >= 10) { mantissa = 1; exponent += 1; }
    return `${mantissa.toFixed(1)} × ${power(exponent)}`;
  }
  if (value >= 100) return String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, ",");
  return String(Number(value.toPrecision(2)));
}

export default function ScaleDriftViz({ lang = "zh" }: { lang?: Locale }) {
  const [tenths, setTenths] = useState(15);
  const factor = tenths / 10;
  const sizes = Array.from({ length: LAYERS + 1 }, (_, layer) => factor ** layer);
  const crossing = sizes.findIndex((size) => size > FP16_MAX || size < FP16_MIN_NORMAL);
  const last = crossing === -1 ? LAYERS : crossing;
  const overflow = crossing !== -1 && sizes[crossing] > FP16_MAX;
  const line = sizes.slice(0, last + 1).map((size, layer) => `${sx(layer)},${sy(size)}`).join(" ");

  return (
    <figure className="viz-stage kb-viz" aria-label={DRIFT.title[lang]}>
      <div className="viz-head">
        <span className="viz-title">{DRIFT.title[lang]}</span>
        <span className="viz-subtitle">{DRIFT.note[lang]}</span>
      </div>

      <label className="kb-slider">
        <span>{DRIFT.factor[lang]} <output>× {factor.toFixed(1)}</output></span>
        <input type="range" min={6} max={16} step={1} value={tenths} onChange={(event) => setTenths(Number(event.target.value))} />
      </label>

      <div className="kb-scroll">
        <svg className="kb-chart" viewBox="0 0 640 282" role="img" aria-label={DRIFT.title[lang]}>
          {[8, 4, 0, -4, -8].map((exponent) => (
            <g key={exponent}>
              <line x1={PLOT.left} x2={PLOT.right} y1={sy(10 ** exponent)} y2={sy(10 ** exponent)} className="kb-chart-grid" />
              <text x={PLOT.left - 8} y={sy(10 ** exponent) + 4} textAnchor="end">{exponent === 0 ? "1" : power(exponent)}</text>
            </g>
          ))}
          {[0, 8, 16, 24, 32].map((layer) => (
            <text key={layer} x={sx(layer)} y={PLOT.bottom + 16} textAnchor="middle">{layer}</text>
          ))}
          <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.bottom + 36} textAnchor="middle">{DRIFT.layer[lang]}</text>

          {[{ value: FP16_MAX, label: DRIFT.max[lang], dy: -5 }, { value: FP16_MIN_NORMAL, label: DRIFT.min[lang], dy: 14 }].map((limit) => (
            <g key={limit.label}>
              <line x1={PLOT.left} x2={PLOT.right} y1={sy(limit.value)} y2={sy(limit.value)} className="kb-chart-limit" />
              <text x={PLOT.left + 6} y={sy(limit.value) + limit.dy} className="kb-chart-limit-label">{limit.label}</text>
            </g>
          ))}

          <polyline points={`${sx(0)},${sy(1)} ${sx(LAYERS)},${sy(1)}`} className="kb-chart-line" style={{ stroke: WITH }} />
          <polyline points={line} className="kb-chart-line" style={{ stroke: WITHOUT }} />
          {crossing !== -1 && (
            <g>
              <circle cx={sx(last)} cy={sy(sizes[last])} r={4.5} style={{ fill: WITHOUT }} />
              <text x={sx(last) + (last > 20 ? -9 : 9)} y={sy(sizes[last]) + (overflow ? -9 : 17)}
                textAnchor={last > 20 ? "end" : "start"} className="kb-chart-mark">
                {(overflow ? DRIFT.overflow : DRIFT.tiny)[lang]}
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="viz-footer">
        <Legend items={[
          { label: DRIFT.without[lang], swatch: { background: WITHOUT } },
          { label: DRIFT.withNorm[lang], swatch: { background: WITH } },
        ]} />
        <div className="viz-stats">
          <span className="viz-stat">{DRIFT.atEnd[lang]} <b>{formatSize(sizes[LAYERS])}</b></span>
          <span className="viz-stat">{DRIFT.cross[lang]} <b>{crossing === -1 ? "—" : crossing}</b></span>
        </div>
      </div>
    </figure>
  );
}
