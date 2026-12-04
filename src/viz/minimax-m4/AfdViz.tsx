import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Arrow, Seg, Stage } from "./parts";
import { AFD } from "./strings";
import "./styles.css";

/* AFD:多个 attention rank 的小 micro-batch 汇进一个 EP16 FFN group。
   expert 的平均负载按 report Eq. 20:n_e ≈ b · R_A / (12 g)。
   R_A / g = 16 时与 colocated EP16 的负载相同(两条公式里 s·K/E 相同,宽度都是 16)。 */

const RATIOS = [16, 32, 48, 64] as const;
type Ratio = (typeof RATIOS)[number];

const W = 760;
const POOL_X = 40;
const POOL_Y = 44;
const PITCH = 17;
const FFN_X = 540;
const FFN_Y = 60;
const METER_W = 180;
const MAX_LOAD = 64 / 12;

export default function AfdViz({ lang = "zh" }: { lang?: Locale }) {
  const [ratio, setRatio] = useState<Ratio>(16);
  const load = ratio / 12;

  return (
    <Stage title={AFD.title[lang]} subtitle={AFD.subtitle[lang]}>
      <div className="m4-controls">
        <Seg
          label={AFD.ratioLabel[lang]}
          value={ratio}
          onChange={setRatio}
          options={RATIOS.map((value) => ({ value, label: String(value) }))}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 200`} role="img" aria-label={AFD.title[lang]}>
          <text className="m4-lane" x={POOL_X} y={28}>
            {AFD.attnPool[lang]} · {ratio}
          </text>
          {Array.from({ length: ratio }, (_, i) => (
            <rect
              key={i}
              className="m4-rank"
              x={POOL_X + (i % 8) * PITCH}
              y={POOL_Y + Math.floor(i / 8) * PITCH}
              width={13}
              height={13}
              rx={3}
            />
          ))}

          <Arrow x1={200} y1={74} x2={FFN_X - 16} y2={74} />
          <text className="m4-muted" x={(200 + FFN_X - 16) / 2} y={66} textAnchor="middle">
            {AFD.dispatch[lang]}
          </text>
          <Arrow x1={FFN_X - 16} y1={98} x2={200} y2={98} />
          <text className="m4-muted" x={(200 + FFN_X - 16) / 2} y={114} textAnchor="middle">
            {AFD.combine[lang]}
          </text>

          <text className="m4-lane" x={FFN_X} y={28}>
            {AFD.ffnGroup[lang]}
          </text>
          {Array.from({ length: 16 }, (_, i) => (
            <rect
              key={i}
              className="m4-rank is-ffn"
              x={FFN_X + (i % 8) * PITCH}
              y={FFN_Y + Math.floor(i / 8) * PITCH}
              width={13}
              height={13}
              rx={3}
            />
          ))}

          <text className="m4-muted" x={FFN_X + METER_W} y={136} textAnchor="end">
            {AFD.load[lang]}
          </text>
          <rect className="m4-meter-track" x={FFN_X} y={144} width={METER_W} height={12} rx={6} />
          <rect className="m4-meter-fill" x={FFN_X} y={144} width={(load / MAX_LOAD) * METER_W} height={12} rx={6} />
          <text className="m4-strong m4-num" x={FFN_X} y={178}>
            ≈ {load.toFixed(2)} b
          </text>
          {ratio === 16 && (
            <text className="m4-muted" x={FFN_X + 74} y={178}>
              {AFD.same[lang]}
            </text>
          )}
        </svg>
      </div>
    </Stage>
  );
}
