import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Box, C, Seg, Stage } from "./parts";
import { POWER } from "./strings";
import "./styles.css";

/* 时钟频率是整条流水线共享的状态。两层 prefill,每层四个 kernel:QKV proj → MSA2 → O proj → MoE。
   三档的方块宽度和频率高低都是示意,只保留 report 描述的方向和量级:
   base   = projection 从第一层起就被限频,MSA2 / MoE 逐层变慢;
   energy = projection 降能耗后,后面的 kernel 频率回升(总宽 −6%,其中一半以上来自后面的 kernel);
   restrict = 限制资源使 projection 自己慢约一倍(report:60–150%),整体更慢。 */

type Mode = "base" | "energy" | "restrict";

const FREQ = { boost: 34, high: 40, mid: 50, midLow: 60, low: 72 } as const;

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
    widths: [120, 86, 120, 96, 120, 86, 120, 96],
    freq: [FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost, FREQ.boost],
  },
};

const W = 780;
const X0 = 84;
const SCALE = 0.8;
const BOX_Y = 98;
const BOX_H = 40;
const BASE_END = X0 + MODES.base.widths.reduce((sum, width) => sum + width, 0) * SCALE;

export default function PowerWallViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("base");
  const { widths, freq } = MODES[mode];
  const names = [POWER.qkv[lang], POWER.attn[lang], POWER.out[lang], POWER.moe[lang]];
  const colors = [C.muted, C.main, C.muted, C.moe];
  const starts = widths.map((_, i) => X0 + widths.slice(0, i).reduce((sum, width) => sum + width, 0) * SCALE);
  const line = widths
    .map((width, i) => `${starts[i]},${freq[i]} ${(starts[i] ?? 0) + width * SCALE},${freq[i]}`)
    .join(" ");
  const end = X0 + widths.reduce((sum, width) => sum + width, 0) * SCALE;
  const note = mode === "energy" ? POWER.noteEnergy[lang] : mode === "restrict" ? POWER.noteRestrict[lang] : "";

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
        <svg viewBox={`0 0 ${W} 198`} role="img" aria-label={POWER.title[lang]}>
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
          <line className="m4-guide" x1={BASE_END} x2={BASE_END} y1={FREQ.boost - 8} y2={BOX_Y + BOX_H + 22} />
          <polyline className="m4-freq" points={line} />
          {widths.map((width, i) => (
            <Box
              key={i}
              x={(starts[i] ?? 0) + 1}
              y={BOX_Y}
              w={width * SCALE - 2}
              h={BOX_H}
              label={names[i % 4] ?? ""}
              color={colors[i % 4] ?? C.muted}
            />
          ))}
          {[0, 1].map((layer) => {
            const from = starts[layer * 4] ?? X0;
            const to = layer === 0 ? (starts[4] ?? X0) : end;
            return (
              <text key={layer} className="m4-muted" x={(from + to) / 2} y={BOX_Y + BOX_H + 16} textAnchor="middle">
                {POWER.layer[lang]} {layer + 1} {POWER.layerTail[lang]}
              </text>
            );
          })}
          <text className="m4-strong" x={X0} y={186}>
            {note}
          </text>
        </svg>
      </div>
    </Stage>
  );
}
