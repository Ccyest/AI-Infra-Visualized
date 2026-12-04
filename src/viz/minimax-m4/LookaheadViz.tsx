import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Arrow, Box, C, Seg, Stage } from "./parts";
import { LOOK } from "./strings";
import "./styles.css";

/* lookahead 把「选 block」和「取 KV」从关键路径挪到并行轨道。
   不提前:第 n 层自己选、自己取,都串在 attention 之前。
   提前 2 层:输入取自第 n − 2 层 attention 之后、MoE 之前的 residual,
   可用窗口 = 2 个 MoE block + 1 个 attention block。方块宽度是示意。 */

const W = 780;
const BOX_W = 92;
const SMALL_W = 70;
const GAP = 6;
const X0 = 112;
const TOP_Y = 40;
const SIDE_Y = 122;
const BOX_H = 42;
const STEP = BOX_W + GAP;

type Mode = "none" | "two";

export default function LookaheadViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("two");
  const layers = ["n − 2", "n − 2", "n − 1", "n − 1"];
  const selectX = mode === "none" ? X0 + 4 * STEP : X0 + STEP;
  const fetchX = selectX + SMALL_W + GAP;
  const lastX = mode === "none" ? fetchX + SMALL_W + GAP : X0 + 4 * STEP;
  const sideY = mode === "none" ? TOP_Y : SIDE_Y;

  return (
    <Stage title={LOOK.title[lang]} subtitle={LOOK.subtitle[lang]}>
      <div className="m4-controls">
        <Seg
          label={LOOK.modeLabel[lang]}
          value={mode}
          onChange={setMode}
          options={[
            { value: "none", label: LOOK.none[lang] },
            { value: "two", label: LOOK.two[lang] },
          ]}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 204`} role="img" aria-label={LOOK.title[lang]}>
          <text className="m4-lane" x={16} y={TOP_Y + BOX_H / 2 + 4}>
            {LOOK.critical[lang]}
          </text>
          {mode === "two" && (
            <text className="m4-lane" x={16} y={SIDE_Y + BOX_H / 2 + 4}>
              {LOOK.side[lang]}
            </text>
          )}
          {layers.map((layer, i) => (
            <Box
              key={i}
              x={X0 + i * STEP}
              y={TOP_Y}
              w={BOX_W}
              h={BOX_H}
              label={i % 2 === 0 ? LOOK.attn[lang] : LOOK.moe[lang]}
              sub={layer}
              color={i % 2 === 0 ? C.main : C.moe}
            />
          ))}
          <Box x={selectX} y={sideY} w={SMALL_W} h={BOX_H} label={LOOK.select[lang]} sub={LOOK.forLayer[lang]} color={C.index} on />
          <Box x={fetchX} y={sideY} w={SMALL_W} h={BOX_H} label={LOOK.fetch[lang]} sub={LOOK.forLayer[lang]} color={C.io} on />
          <Box x={lastX} y={TOP_Y} w={BOX_W} h={BOX_H} label={LOOK.attn[lang]} sub="n" color={C.main} on />
          {mode === "two" && (
            <>
              <Arrow x1={X0 + BOX_W - 8} y1={TOP_Y + BOX_H} x2={selectX + 16} y2={SIDE_Y - 2} className="is-index" />
              <Arrow x1={fetchX + SMALL_W} y1={SIDE_Y + 8} x2={lastX + 10} y2={TOP_Y + BOX_H + 2} />
              <g className="m4-wire">
                <path d={`M${X0 + STEP} 176 v6 H${X0 + 4 * STEP - GAP} v-6`} />
              </g>
              <text className="m4-muted" x={X0 + STEP + (3 * STEP - GAP) / 2} y={198} textAnchor="middle">
                {LOOK.window[lang]}
              </text>
            </>
          )}
        </svg>
      </div>
    </Stage>
  );
}
