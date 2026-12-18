import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Arrow, Seg, Stage } from "./parts";
import { AFD } from "./strings";
import "./styles.css";

/* AFD:多个 attention rank 的小 micro-batch 汇进一个 EP16 FFN group。
   expert 的平均负载按 report Eq. 20:n_e ≈ b · R_A / (12 g)。
   R_A / g = 16 时与 colocated EP16 的负载相同。
   dispatch 与 INT8 combine 轨道上用流动的数据包表达汇总流量随 ratio 的增长。 */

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
  const mult = ratio / 16;
  const packetCount = mult + 1;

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
        <svg viewBox={`0 0 ${W} 204`} role="img" aria-label={AFD.title[lang]}>
          <text className="m4-lane" x={POOL_X} y={28}>
            {AFD.attnPool[lang]} · {ratio}
          </text>
          {Array.from({ length: 64 }, (_, i) => (
            <rect
              key={i}
              className="m4-rank"
              x={POOL_X + (i % 8) * PITCH}
              y={POOL_Y + Math.floor(i / 8) * PITCH}
              width={13}
              height={13}
              rx={3}
              style={{ opacity: i < ratio ? 1 : 0.08 }}
            />
          ))}

          {/* Dispatch: Attention → FFN */}
          <Arrow x1={200} y1={74} x2={FFN_X - 16} y2={74} className="is-main" />
          <text className="m4-muted" x={(200 + FFN_X - 16) / 2} y={62} textAnchor="middle">
            {AFD.dispatch[lang]}
          </text>
          {Array.from({ length: packetCount }, (_, i) => (
            <circle key={`d-${ratio}-${i}`} className="m4-packet" r={3.5} cy={74}>
              <animate
                attributeName="cx"
                from={204}
                to={FFN_X - 24}
                dur="1.6s"
                begin={`${((i / packetCount) * 1.6).toFixed(2)}s`}
                repeatCount="indefinite"
              />
            </circle>
          ))}

          {/* Combine (INT8): FFN → Attention */}
          <Arrow x1={FFN_X - 16} y1={104} x2={200} y2={104} />
          <text className="m4-muted" x={(200 + FFN_X - 16) / 2} y={122} textAnchor="middle">
            {AFD.combine[lang]}
          </text>
          {Array.from({ length: packetCount }, (_, i) => (
            <rect key={`c-${ratio}-${i}`} className="m4-packet is-combine" width={6} height={4} rx={1.5} y={102}>
              <animate
                attributeName="x"
                from={FFN_X - 24}
                to={204}
                dur="1.6s"
                begin={`${((i / packetCount) * 1.6).toFixed(2)}s`}
                repeatCount="indefinite"
              />
            </rect>
          ))}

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
            ≈ {load.toFixed(2)} b ({mult}×)
          </text>
          {ratio === 16 && (
            <text className="m4-muted" x={FFN_X + 104} y={178}>
              {AFD.same[lang]}
            </text>
          )}
        </svg>
      </div>
    </Stage>
  );
}
