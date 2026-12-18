import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Arrow, Seg, Stage } from "./parts";
import { AFD } from "./strings";
import "./styles.css";

/* AFD:多个 attention rank 的小 micro-batch 汇进一个 EP16 FFN group。
   expert 的平均负载按 report Eq. 20:n_e ≈ b · R_A / (12 g)。
   展示 ratio 提升如何把 MoE GEMM 从访存受限推向更高算力利用率,并用 INT8 combine 减半回传流量。 */

const RATIOS = [16, 32, 48, 64] as const;
type Ratio = (typeof RATIOS)[number];

const W = 780;
const POOL_X = 34;
const POOL_Y = 42;
const PITCH = 17;
const FFN_X = 532;
const FFN_Y = 46;
const METER_W = 210;
const MAX_LOAD = 64 / 12;

export default function AfdViz({ lang = "zh" }: { lang?: Locale }) {
  const [ratio, setRatio] = useState<Ratio>(16);
  const load = ratio / 12;
  const mult = ratio / 16;
  const packetCount = mult + 1;
  const regime =
    ratio === 16 ? AFD.regimeLow[lang] : ratio === 32 ? AFD.regimeMid[lang] : AFD.regimeHigh[lang];
  const regimeCls = ratio === 16 ? "m4-warn" : ratio === 32 ? "m4-muted" : "m4-good";

  return (
    <Stage title={AFD.title[lang]} subtitle={AFD.subtitle[lang]}>
      <div className="m4-controls">
        <Seg
          label={AFD.ratioLabel[lang]}
          value={ratio}
          onChange={setRatio}
          options={RATIOS.map((value) => ({ value, label: `${value} : 16 (${value / 16}×)` }))}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 206`} role="img" aria-label={AFD.title[lang]}>
          <text className="m4-lane" x={POOL_X} y={26}>
            {AFD.attnPool[lang]} · {ratio} ranks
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
              style={{ opacity: i < ratio ? 1 : 0.09 }}
            />
          ))}

          {/* Dispatch: Attention → FFN */}
          <Arrow x1={194} y1={72} x2={FFN_X - 18} y2={72} className="is-main" />
          <text className="m4-muted" x={(194 + FFN_X - 18) / 2} y={58} textAnchor="middle">
            {AFD.dispatch[lang]}
          </text>
          {Array.from({ length: packetCount }, (_, i) => (
            <circle key={`d-${ratio}-${i}`} className="m4-packet" r={3.8} cy={72}>
              <animate
                attributeName="cx"
                from={200}
                to={FFN_X - 26}
                dur="1.6s"
                begin={`${((i / packetCount) * 1.6).toFixed(2)}s`}
                repeatCount="indefinite"
              />
            </circle>
          ))}

          {/* Combine (INT8): FFN → Attention (更小的包代表 INT8 流量减半) */}
          <Arrow x1={FFN_X - 18} y1={108} x2={194} y2={108} />
          <text className="m4-muted" x={(194 + FFN_X - 18) / 2} y={128} textAnchor="middle">
            {AFD.combine[lang]}
          </text>
          {Array.from({ length: packetCount }, (_, i) => (
            <rect key={`c-${ratio}-${i}`} className="m4-packet is-combine" width={5.5} height={3.5} rx={1.5} y={106.2}>
              <animate
                attributeName="x"
                from={FFN_X - 26}
                to={200}
                dur="1.6s"
                begin={`${((i / packetCount) * 1.6).toFixed(2)}s`}
                repeatCount="indefinite"
              />
            </rect>
          ))}

          <text className="m4-lane" x={FFN_X} y={26}>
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

          <text className="m4-muted" x={FFN_X} y={118}>
            {AFD.load[lang]}
          </text>
          <rect className="m4-meter-track" x={FFN_X} y={126} width={METER_W} height={12} rx={6} />
          <rect className="m4-meter-fill" x={FFN_X} y={126} width={(load / MAX_LOAD) * METER_W} height={12} rx={6} />
          <text className="m4-strong m4-num" x={FFN_X} y={160}>
            nₑ ≈ {load.toFixed(2)} b ({mult}×)
          </text>
          <text className={regimeCls} x={FFN_X} y={180} style={{ fontSize: "10.5px" }}>
            {regime}
          </text>
        </svg>
      </div>
      <div className="m4-step-desc" key={ratio}>
        {ratio === 16 ? AFD.desc16[lang] : AFD.descHigh[lang]}
      </div>
    </Stage>
  );
}
