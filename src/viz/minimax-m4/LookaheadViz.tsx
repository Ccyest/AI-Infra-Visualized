import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Box, C, Seg, Stage } from "./parts";
import { LOOK } from "./strings";
import "./styles.css";

/* lookahead 把「选 block」和「取 KV」从关键路径挪到并行轨道。
   使用 CSS transform 平滑滑移:切换「不提前 / 提前 2 层」时,读者能直接看到
   Select 与 Fetch KV 滑下并行轨道,Attention n 左移填补空位,右侧虚线框标出省下的延迟。
   依赖箭头采用正交折线走中间通道,绝不穿字或斜切方块。 */

const W = 790;
const BOX_W = 92;
const SMALL_W = 72;
const GAP = 6;
const X0 = 112;
const TOP_Y = 34;
const SIDE_Y = 128;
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
        <svg viewBox={`0 0 ${W} 214`} role="img" aria-label={LOOK.title[lang]}>
          <text className="m4-lane" x={14} y={TOP_Y + BOX_H / 2 + 4}>
            {LOOK.critical[lang]}
          </text>
          <text className={`m4-lane m4-fade${isTwo ? "" : " is-hidden"}`} x={14} y={SIDE_Y + BOX_H / 2 + 4}>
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

          {/* 正交折线依赖箭头与数据标签(严格走 TOP_Y+BOX_H 与 SIDE_Y 之间的专用通道) */}
          <g className={`m4-fade${isTwo ? "" : " is-hidden"}`}>
            {/* Attn n-2 → Select */}
            <path
              d={`M${X0 + BOX_W - 14} ${TOP_Y + BOX_H + 1} V102 H${twoSelectX + 22} V${SIDE_Y - 4}`}
              fill="none"
              stroke="var(--series-2)"
              strokeWidth={1.6}
            />
            <polygon
              points={`${twoSelectX + 22},${SIDE_Y - 1} ${twoSelectX + 18},${SIDE_Y - 7} ${twoSelectX + 26},${SIDE_Y - 7}`}
              fill="var(--series-2)"
            />
            <text className="m4-muted" x={X0 + BOX_W - 10} y={96} style={{ fontSize: "9.5px", fill: "var(--series-2)" }}>
              {LOOK.trigger[lang]}
            </text>

            {/* Fetch KV → Attn n */}
            <path
              d={`M${twoFetchX + SMALL_W} ${SIDE_Y + BOX_H / 2} H${twoLastX + 26} V${TOP_Y + BOX_H + 4}`}
              fill="none"
              stroke="var(--series-4)"
              strokeWidth={1.6}
            />
            <polygon
              points={`${twoLastX + 26},${TOP_Y + BOX_H + 1} ${twoLastX + 22},${TOP_Y + BOX_H + 7} ${twoLastX + 30},${TOP_Y + BOX_H + 7}`}
              fill="var(--series-4)"
            />
            <text className="m4-good" x={(twoFetchX + SMALL_W + twoLastX + 26) / 2} y={SIDE_Y + BOX_H / 2 - 7} textAnchor="middle" style={{ fontSize: "9.5px" }}>
              ✓ {LOOK.kvReady[lang]}
            </text>

            {/* 可用并行窗口括号 */}
            <g className="m4-wire">
              <path d={`M${X0 + STEP} 184 v6 H${X0 + 4 * STEP - GAP} v-6`} />
            </g>
            <text className="m4-muted" x={X0 + STEP + (3 * STEP - GAP) / 2} y={206} textAnchor="middle">
              {LOOK.window[lang]}
            </text>
          </g>
        </svg>
      </div>
      <div className="m4-step-desc" key={mode}>
        {isTwo ? LOOK.descTwo[lang] : LOOK.descNone[lang]}
      </div>
    </Stage>
  );
}
