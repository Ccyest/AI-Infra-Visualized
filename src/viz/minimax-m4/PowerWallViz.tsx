import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { C, Seg, Stage, tone } from "./parts";
import { POWER } from "./strings";
import "./styles.css";

/* 时钟频率是整条流水线共享的状态。两层 prefill,每层四个 kernel:QKV proj → MSA2 → O proj → MoE。
   切换模式时,每个 kernel 方块的位移/宽度与顶部红线时钟频率平滑过渡,并用阴影区间标出相对基线的耗时变化。
   三种模式均配备清晰的因果说明:base 展示降频如何传染后续 kernel;energy 展示回频收益;restrict 展示限流代价。 */

type Mode = "base" | "energy" | "restrict";

const FREQ = { boost: 36, high: 42, mid: 52, midLow: 62, low: 74 } as const;

const MODES: Record<Mode, { widths: number[]; freq: number[] }> = {
  base: {
    widths: [60, 90, 60, 100, 60, 100, 60, 110],
    freq: [FREQ.low, FREQ.boost, FREQ.low, FREQ.mid, FREQ.low, FREQ.mid, FREQ.low, FREQ.midLow],
  },
  energy: {
    widths: [56, 88, 56, 97, 56, 92, 56, 101],
    freq: [FREQ.midLow, FREQ.boost, FREQ.midLow, FREQ.boost, FREQ.midLow, FREQ.high, FREQ.midLow, FREQ.high],
  },
  restrict: {
    widths: [110, 84, 110, 94, 110, 84, 110, 94],
    freq: [FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost],
  },
};

const W = 780;
const X0 = 84;
const SCALE = 0.8;
const BOX_Y = 104;
const BOX_H = 40;
const BASE_END = X0 + MODES.base.widths.reduce((sum, width) => sum + width, 0) * SCALE;

export default function PowerWallViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("base");
  const { widths, freq } = MODES[mode];
  const names = [POWER.qkv[lang], POWER.attn[lang], POWER.out[lang], POWER.moe[lang]];
  const colors = [C.muted, C.main, C.muted, C.moe];
  const starts = widths.map((_, i) => X0 + widths.slice(0, i).reduce((sum, width) => sum + width, 0) * SCALE);
  const pathD = widths
    .map((width, i) => {
      const sx = starts[i] ?? X0;
      const ex = sx + width * SCALE;
      const fy = freq[i] ?? FREQ.boost;
      return `${i === 0 ? "M" : "L"}${sx.toFixed(1)} ${fy} L${ex.toFixed(1)} ${fy}`;
    })
    .join(" ");
  const end = X0 + widths.reduce((sum, width) => sum + width, 0) * SCALE;
  const note =
    mode === "energy"
      ? POWER.noteEnergy[lang]
      : mode === "restrict"
        ? POWER.noteRestrict[lang]
        : POWER.noteBase[lang];
  const deltaX = Math.min(end, BASE_END);
  const deltaW = Math.abs(end - BASE_END);

  return (
    <Stage title={POWER.title[lang]} subtitle={POWER.subtitle[lang]}>
      <div className="m4-controls">
        <Seg
          label={POWER.modeLabel[lang]}
          value={mode}
          onChange={setMode}
          options={[
            { value: "base", label: POWER.base[lang] },
            { value: "energy", label: POWER.energy[lang] },
            { value: "restrict", label: POWER.restrict[lang] },
          ]}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 182`} role="img" aria-label={POWER.title[lang]}>
          <text className="m4-lane" x={12} y={20}>
            {POWER.freq[lang]}
          </text>
          <text className="m4-muted" x={X0 - 8} y={FREQ.boost + 4} textAnchor="end">
            {POWER.boost[lang]}
          </text>
          <text className="m4-muted" x={X0 - 8} y={FREQ.low + 4} textAnchor="end">
            {POWER.low[lang]}
          </text>
          <line className="m4-guide" x1={X0} x2={W - 12} y1={FREQ.boost} y2={FREQ.boost} />

          {/* 基线耗时竖线与差值高亮带 */}
          <line className="m4-guide" x1={BASE_END} x2={BASE_END} y1={FREQ.boost - 12} y2={BOX_Y + BOX_H + 20} />
          <text className="m4-muted" x={BASE_END} y={FREQ.boost - 16} textAnchor="middle">
            {POWER.baseline[lang]}
          </text>
          {mode !== "base" && deltaW > 1 && (
            <g>
              <rect
                className={`m4-delta-band ${mode === "energy" ? "is-good" : "is-bad"}`}
                x={deltaX}
                y={BOX_Y}
                width={deltaW}
                height={BOX_H}
                rx={5}
              />
              <text
                className={mode === "energy" ? "m4-good" : "m4-warn"}
                x={deltaX + deltaW / 2}
                y={BOX_Y - 7}
                textAnchor="middle"
                style={{ fontSize: "9.5px" }}
              >
                {mode === "energy" ? "−6%" : "+60–150%"}
              </text>
            </g>
          )}

          {/* 平滑形变的时钟频率曲线 */}
          <path className="m4-freq" d={pathD} />

          {/* base 模式下,在 QKV/O 位置标注降频提示箭头 */}
          {mode === "base" &&
            [0, 2, 4, 6].map((idx) => {
              const cx = (starts[idx] ?? X0) + ((widths[idx] ?? 60) * SCALE) / 2;
              return (
                <text key={idx} className="m4-warn" x={cx} y={FREQ.low + 14} textAnchor="middle" style={{ fontSize: "9px" }}>
                  ↓ TDP
                </text>
              );
            })}

          {/* 平滑位移与缩放的 8 个 kernel 方块 */}
          {widths.map((width, i) => {
            const boxW = width * SCALE - 2;
            const sx = (starts[i] ?? X0) + 1;
            const isProj = i % 2 === 0;
            return (
              <g
                key={i}
                className={`m4-box m4-move${mode !== "base" && isProj ? " is-on" : ""}`}
                style={{ ...tone(colors[i % 4] ?? C.muted), transform: `translateX(${sx}px)` }}
              >
                <rect x={0} y={BOX_Y} width={boxW} height={BOX_H} rx={6} />
                <text x={boxW / 2} y={BOX_Y + BOX_H / 2 + 4} textAnchor="middle" className="m4-strong">
                  {names[i % 4] ?? ""}
                </text>
              </g>
            );
          })}

          {[0, 1].map((layer) => {
            const from = starts[layer * 4] ?? X0;
            const to = layer === 0 ? (starts[4] ?? X0) : end;
            return (
              <text key={layer} className="m4-muted" x={(from + to) / 2} y={BOX_Y + BOX_H + 18} textAnchor="middle">
                {`${POWER.layer[lang]} ${layer + 1}${POWER.layerTail[lang] ? ` ${POWER.layerTail[lang]}` : ""}`}
              </text>
            );
          })}
        </svg>
      </div>
      <div className="m4-step-desc" key={mode}>
        {note}
      </div>
    </Stage>
  );
}
