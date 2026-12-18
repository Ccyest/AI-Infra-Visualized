import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Arrow, Box, C, Seg, Stage } from "./parts";
import { LOOK } from "./strings";
import "./styles.css";

/* lookahead 把「选 block」和「取 KV」从关键路径挪到并行轨道。
   使用 CSS transform 平滑滑移:切换「不提前 / 提前 2 层」时,读者能直接看到
   Select 与 Fetch KV 滑下并行轨道,Attention n 左移填补空位,右侧虚线框标出省下的延迟。 */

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
  const isTwo = mode === "two";
  const layers = ["n − 2", "n − 2", "n − 1", "n − 1"];

  /* 基准位置 = 不提前(mode === "none") */
  const baseSelectX = X0 + 4 * STEP;
  const baseFetchX = baseSelectX + SMALL_W + GAP;
  const baseLastX = baseFetchX + SMALL_W + GAP;

  /* 提前 2 层时的目标位置与位移量 */
  const twoSelectX = X0 + STEP;
  const twoFetchX = twoSelectX + SMALL_W + GAP;
  const twoLastX = X0 + 4 * STEP;

  const selectDx = isTwo ? twoSelectX - baseSelectX : 0;
  const selectDy = isTwo ? SIDE_Y - TOP_Y : 0;
  const fetchDx = isTwo ? twoFetchX - baseFetchX : 0;
  const fetchDy = isTwo ? SIDE_Y - TOP_Y : 0;
  const lastDx = isTwo ? twoLastX - baseLastX : 0;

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
        <svg viewBox={`0 0 ${W} 206`} role="img" aria-label={LOOK.title[lang]}>
          <text className="m4-lane" x={16} y={TOP_Y + BOX_H / 2 + 4}>
            {LOOK.critical[lang]}
          </text>
          <text className={`m4-lane m4-fade${isTwo ? "" : " is-hidden"}`} x={16} y={SIDE_Y + BOX_H / 2 + 4}>
            {LOOK.side[lang]}
          </text>

          {/* 省下的关键路径延迟虚线占位框 */}
          <g className={`m4-ghost m4-fade${isTwo ? "" : " is-hidden"}`}>
            <rect
              x={twoLastX + BOX_W + GAP}
              y={TOP_Y}
              width={baseLastX + BOX_W - (twoLastX + BOX_W + GAP)}
              height={BOX_H}
              rx={6}
            />
            <text
              className="m4-good"
              x={(twoLastX + BOX_W + GAP + baseLastX + BOX_W) / 2}
              y={TOP_Y + BOX_H / 2 + 4}
              textAnchor="middle"
            >
              {LOOK.saved[lang]}
            </text>
          </g>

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

          {/* 平滑滑移的 3 个关键方块 */}
          <g className="m4-move" style={{ transform: `translate(${selectDx}px, ${selectDy}px)` }}>
            <Box x={baseSelectX} y={TOP_Y} w={SMALL_W} h={BOX_H} label={LOOK.select[lang]} sub={LOOK.forLayer[lang]} color={C.index} on />
          </g>
          <g className="m4-move" style={{ transform: `translate(${fetchDx}px, ${fetchDy}px)` }}>
            <Box x={baseFetchX} y={TOP_Y} w={SMALL_W} h={BOX_H} label={LOOK.fetch[lang]} sub={LOOK.forLayer[lang]} color={C.io} on />
          </g>
          <g className="m4-move" style={{ transform: `translate(${lastDx}px, 0px)` }}>
            <Box x={baseLastX} y={TOP_Y} w={BOX_W} h={BOX_H} label={LOOK.attn[lang]} sub="n" color={C.main} on />
          </g>

          {/* Lookahead 依赖箭头与可用窗口标注 */}
          <g className={`m4-fade${isTwo ? "" : " is-hidden"}`}>
            <Arrow x1={X0 + BOX_W - 8} y1={TOP_Y + BOX_H} x2={twoSelectX + 16} y2={SIDE_Y - 2} className="is-index" />
            <Arrow x1={twoFetchX + SMALL_W} y1={SIDE_Y + 8} x2={twoLastX + 10} y2={TOP_Y + BOX_H + 2} className="is-io" />
            <g className="m4-wire">
              <path d={`M${X0 + STEP} 178 v6 H${X0 + 4 * STEP - GAP} v-6`} />
            </g>
            <text className="m4-muted" x={X0 + STEP + (3 * STEP - GAP) / 2} y={200} textAnchor="middle">
              {LOOK.window[lang]}
            </text>
          </g>
        </svg>
      </div>
    </Stage>
  );
}
