import { useState } from "react";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Box, C, Seg } from "./parts";
import { MEGA, MEGA_SERIAL_STEPS, MEGA_STEPS } from "./strings";
import "./styles.css";

/* Fast MegaEngine(report Figure 13):TP8,Rank 0 专跑 Index Branch,比 Rank 1-7 早一层。
   支持「Lookahead（双分支重叠）」与「串行（无 Lookahead）」对比:
   - 串行模式下,Rank 1-7 在第 n+1 层 Attention 前必须空转等待 Index + TopK(阴影气泡);
   - Lookahead 模式下,4 个阶段连续推进,数据通过中间专用通道传递,零线穿字、零气泡、零 CPU 同步。 */

type Mode = "lookahead" | "serial";

const W = 820;
const H = 264;
const RANK0_Y = 58;
const RANKS_Y = 178;
const KERNEL_H = 44;

/* Lookahead 模式:4 个等宽阶段,第 n 层与第 n+1 层之间留出分隔间隙 */
const L_W = 148;
const L_X = [174, 336, 504, 666];
const LAYER_DIV_X = 494;

/* Serial 模式:第 n 层后插入 Index+TopK 气泡,把第 n+1 层整体向右推迟 */
const S_X = [174, 298, 422, 568, 692];
const S_W = [114, 114, 136, 114, 114];

function ChainTick({ x1, x2, y, color }: { x1: number; x2: number; y: number; color: string }) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2 - 4} y2={y} stroke={color} strokeWidth={1.6} opacity={0.55} />
      <polygon points={`${x2},${y} ${x2 - 5},${y - 3} ${x2 - 5},${y + 3}`} fill={color} opacity={0.65} />
    </g>
  );
}

function MegaSim({ lang, mode, onMode }: { lang: Locale; mode: Mode; onMode: (m: Mode) => void }) {
  const steps = mode === "lookahead" ? MEGA_STEPS : MEGA_SERIAL_STEPS;
  const player = useSimPlayer(steps.length - 1, 0.55);
  const { t } = player;
  const isLook = mode === "lookahead";

  /* 当前高亮列的背景框坐标(不画竖直虚线穿字) */
  const hlX = isLook ? (L_X[t] ?? L_X[0]!) - 5 : (S_X[t] ?? S_X[0]!) - 5;
  const hlW = isLook ? L_W + 10 : (S_W[t] ?? 114) + 10;

  /* Lookahead 模式:TopK IDs 飞块沿中间专用通道从 col 1 底部飞向 col 2 顶部 */
  const idPacketX = t >= 2 ? L_X[2]! + 36 : L_X[1]! + L_W / 2;
  const idPacketY = t >= 2 ? RANKS_Y - 14 : 138;

  /* Serial 模式:IDs 在气泡结束(t>=3)后才抵达 Attention n+1 */
  const sPacketX = t >= 3 ? S_X[3]! + 24 : S_X[2]! + S_W[2]! / 2;
  const sPacketY = t >= 3 ? RANKS_Y - 14 : 138;

  return (
    <VizStage
      title={MEGA.title[lang]}
      subtitle={MEGA.subtitle[lang]}
      player={player}
      lang={lang}
      className="m4-viz"
      headExtra={
        <Seg
          label={MEGA.modeLabel[lang]}
          value={mode}
          onChange={onMode}
          options={[
            { value: "serial", label: MEGA.modeSerial[lang] },
            { value: "lookahead", label: MEGA.modeLookahead[lang] },
          ]}
        />
      }
    >
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={MEGA.title[lang]}>
          {/* 当前活跃阶段柔和背景框(位于方块下方,绝不穿过文字) */}
          <rect
            className="m4-col-glow"
            x={hlX}
            y={30}
            width={hlW}
            height={200}
            rx={10}
          />

          {/* 左侧双行泳道标签(留足 164px 宽度,绝不裁切) */}
          <text className="m4-lane" x={12} y={RANK0_Y + 18}>
            {MEGA.rank0Short[lang]}
          </text>
          <text className="m4-muted" x={12} y={RANK0_Y + 33}>
            Index Branch
          </text>
          <text className="m4-lane" x={12} y={RANKS_Y + 18}>
            {MEGA.ranksShort[lang]}
          </text>
          <text className="m4-muted" x={12} y={RANKS_Y + 33}>
            Main Branch
          </text>

          {/* 中间专用数据通道标注 */}
          <text className="m4-muted" x={12} y={142} style={{ fontSize: "9.5px" }}>
            {MEGA.handoffLane[lang]}
          </text>

          {isLook ? (
            <>
              {/* 顶部层标题与分隔线 */}
              <text className="m4-strong" x={L_X[0]! + L_W + 7} y={18} textAnchor="middle">
                {MEGA.layerN[lang]}
              </text>
              <text className="m4-strong" x={L_X[2]! + L_W + 7} y={18} textAnchor="middle">
                {MEGA.layerN1[lang]}
              </text>
              <line className="m4-guide" x1={LAYER_DIV_X} x2={LAYER_DIV_X} y1={8} y2={232} />

              {/* 阶段副标题 */}
              {[MEGA.attnSide[lang], MEGA.moeSide[lang], MEGA.attnSide[lang], MEGA.moeSide[lang]].map((lbl, i) => (
                <text
                  key={i}
                  className={t === i ? "m4-strong" : "m4-muted"}
                  x={L_X[i]! + L_W / 2}
                  y={44}
                  textAnchor="middle"
                  style={{ fontSize: "10.5px" }}
                >
                  {lbl}
                </text>
              ))}

              {/* 仅在方块间隙绘制短连接箭头 — 绝不穿透任何方块 */}
              <ChainTick x1={L_X[0]! + L_W + 2} x2={L_X[1]! - 2} y={RANK0_Y + KERNEL_H / 2} color="var(--series-2)" />
              <ChainTick x1={L_X[1]! + L_W + 2} x2={L_X[2]! - 2} y={RANK0_Y + KERNEL_H / 2} color="var(--series-2)" />
              <ChainTick x1={L_X[2]! + L_W + 2} x2={L_X[3]! - 2} y={RANK0_Y + KERNEL_H / 2} color="var(--series-2)" />

              <ChainTick x1={L_X[0]! + L_W + 2} x2={L_X[1]! - 2} y={RANKS_Y + KERNEL_H / 2} color="var(--series-1)" />
              <ChainTick x1={L_X[1]! + L_W + 2} x2={L_X[2]! - 2} y={RANKS_Y + KERNEL_H / 2} color="var(--series-1)" />
              <ChainTick x1={L_X[2]! + L_W + 2} x2={L_X[3]! - 2} y={RANKS_Y + KERNEL_H / 2} color="var(--series-1)" />

              {/* Rank 0 (Index Branch) 4 个 persistent kernel */}
              <Box x={L_X[0]!} y={RANK0_Y} w={L_W} h={KERNEL_H} label={MEGA.idxKeys[lang]} sub="n + 1" color={C.index} on={t === 0} dim={t > 0 && false} />
              <Box x={L_X[1]!} y={RANK0_Y} w={L_W} h={KERNEL_H} label={MEGA.topk[lang]} sub="n · n + 1" color={C.index} on={t === 1} dim={t < 1} />
              <Box x={L_X[2]!} y={RANK0_Y} w={L_W} h={KERNEL_H} label={MEGA.idxKeys[lang]} sub="n + 2" color={C.index} on={t === 2} dim={t < 2} />
              <Box x={L_X[3]!} y={RANK0_Y} w={L_W} h={KERNEL_H} label={MEGA.topk[lang]} sub="n + 1 · n + 2" color={C.index} on={t === 3} dim={t < 3} />

              {/* Rank 1–7 (Main Branch) 4 个 persistent kernel */}
              <Box x={L_X[0]!} y={RANKS_Y} w={L_W} h={KERNEL_H} label={MEGA.attn[lang]} sub="n" color={C.main} on={t === 0} />
              <Box x={L_X[1]!} y={RANKS_Y} w={L_W} h={KERNEL_H} label={MEGA.experts[lang]} sub="n" color={C.moe} on={t === 1} dim={t < 1} />
              <Box
                x={L_X[2]!}
                y={RANKS_Y}
                w={L_W}
                h={KERNEL_H}
                label={MEGA.attn[lang]}
                sub={`n + 1 · ${MEGA.prefetch[lang]}`}
                color={C.main}
                on={t === 2}
                dim={t < 2}
              />
              <Box x={L_X[3]!} y={RANKS_Y} w={L_W} h={KERNEL_H} label={MEGA.experts[lang]} sub="n + 1" color={C.moe} on={t === 3} dim={t < 3} />

              {/* 中间通道 1: index key (n+1) 产出并喂给同层 MoE 侧 TopK */}
              <g className={`m4-fade${t < 0 ? " is-hidden" : ""}`}>
                <path
                  d={`M${L_X[0]! + L_W / 2} ${RANK0_Y + KERNEL_H + 2} V122 H${L_X[1]! + 28} V${RANK0_Y + KERNEL_H + 4}`}
                  fill="none"
                  stroke="var(--series-2)"
                  strokeWidth={1.3}
                  strokeDasharray="3 2"
                  opacity={t <= 1 ? 0.85 : 0.35}
                />
                <polygon
                  points={`${L_X[1]! + 28},${RANK0_Y + KERNEL_H + 2} ${L_X[1]! + 24.5},${RANK0_Y + KERNEL_H + 8} ${L_X[1]! + 31.5},${RANK0_Y + KERNEL_H + 8}`}
                  fill="var(--series-2)"
                  opacity={t <= 1 ? 0.9 : 0.35}
                />
                <rect
                  x={L_X[0]! + L_W / 2 + 12}
                  y={113}
                  width={106}
                  height={17}
                  rx={8.5}
                  fill="color-mix(in srgb, var(--series-2) 14%, var(--surface))"
                  stroke="var(--series-2)"
                  strokeWidth={1}
                />
                <text x={L_X[0]! + L_W / 2 + 65} y={124.5} textAnchor="middle" style={{ fontSize: "9.5px", fontWeight: 600, fill: "var(--series-2)" }}>
                  index key (n+1)
                </text>
              </g>

              {/* 中间通道 2: TopK block IDs (n+1) 沿折线通道从 Rank 0 推送到 Rank 1–7 Attention (n+1) */}
              <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
                <path
                  d={`M${L_X[1]! + L_W / 2} ${RANK0_Y + KERNEL_H + 2} V138 H${L_X[2]! + 36} V${RANKS_Y - 4}`}
                  fill="none"
                  stroke="var(--series-2)"
                  strokeWidth={1.8}
                  className={t === 1 ? "m4-flow-line" : ""}
                />
                <polygon
                  points={`${L_X[2]! + 36},${RANKS_Y - 1} ${L_X[2]! + 32},${RANKS_Y - 8} ${L_X[2]! + 40},${RANKS_Y - 8}`}
                  fill="var(--series-2)"
                />
                {/* 飞行中的 TopK IDs 包 */}
                <g className="m4-move" style={{ transform: `translate(${idPacketX}px, ${idPacketY}px)` }}>
                  <rect
                    x={-44}
                    y={-9}
                    width={88}
                    height={18}
                    rx={9}
                    fill="var(--series-2)"
                  />
                  <text x={0} y={3.5} textAnchor="middle" style={{ fontSize: "9.5px", fontWeight: 700, fill: "var(--surface)" }}>
                    TopK IDs (n+1)
                  </text>
                </g>
              </g>

              {/* t >= 2: 零等待解锁提示(放在通道上方空白处,绝不与下方 IDs 胶囊重叠) */}
              <g className={`m4-fade${t < 2 ? " is-hidden" : ""}`}>
                <text className="m4-good" x={L_X[2]! + L_W - 2} y={126} textAnchor="end" style={{ fontSize: "10px" }}>
                  ✓ {MEGA.zeroStall[lang]}
                </text>
              </g>

              {/* t === 3: 下一轮 (n+2) 也在通道中发出,展示稳态流水线 */}
              <g className={`m4-fade${t < 3 ? " is-hidden" : ""}`}>
                <path
                  d={`M${L_X[3]! + L_W / 2} ${RANK0_Y + KERNEL_H + 2} V138 H${W - 18}`}
                  fill="none"
                  stroke="var(--series-2)"
                  strokeWidth={1.5}
                  className="m4-flow-line"
                />
                <rect
                  x={L_X[3]! + L_W / 2 - 42}
                  y={129}
                  width={84}
                  height={18}
                  rx={9}
                  fill="color-mix(in srgb, var(--series-2) 18%, var(--surface))"
                  stroke="var(--series-2)"
                  strokeWidth={1.1}
                />
                <text x={L_X[3]! + L_W / 2} y={141.5} textAnchor="middle" style={{ fontSize: "9.5px", fontWeight: 650, fill: "var(--series-2)" }}>
                  TopK IDs (n+2) →
                </text>
              </g>

              <text className="m4-good" x={W - 12} y={252} textAnchor="end" style={{ fontSize: "10.5px" }}>
                {MEGA.chain[lang]}
              </text>
            </>
          ) : (
            <>
              {/* 串行模式(无 Lookahead):展示清晰的等待气泡 */}
              <text className="m4-strong" x={(S_X[0]! + S_X[1]! + S_W[1]!) / 2} y={18} textAnchor="middle">
                {MEGA.layerN[lang]}
              </text>
              <text className="m4-warn" x={S_X[2]! + S_W[2]! / 2} y={18} textAnchor="middle">
                {MEGA.stallHead[lang]}
              </text>
              <text className="m4-strong" x={(S_X[3]! + S_X[4]! + S_W[4]!) / 2} y={18} textAnchor="middle">
                {MEGA.layerN1[lang]}
              </text>
              <line className="m4-guide" x1={417} x2={417} y1={8} y2={232} />
              <line className="m4-guide" x1={563} x2={563} y1={8} y2={232} />

              {/* Rank 0 在串行模式下:前两拍空闲/只跑 Expert,第 2 拍才临时算 Index+TopK */}
              <g className="m4-stall-box" style={{ opacity: t === 0 ? 0.9 : 0.45 }}>
                <rect x={S_X[0]!} y={RANK0_Y} width={S_W[0]!} height={KERNEL_H} rx={6} />
                <text className="m4-muted" x={S_X[0]! + S_W[0]! / 2} y={RANK0_Y + 26} textAnchor="middle">
                  {MEGA.idle[lang]}
                </text>
              </g>
              <Box x={S_X[1]!} y={RANK0_Y} w={S_W[1]!} h={KERNEL_H} label={MEGA.experts[lang]} sub="n" color={C.moe} on={t === 1} dim={t < 1} />
              <Box
                x={S_X[2]!}
                y={RANK0_Y}
                w={S_W[2]!}
                h={KERNEL_H}
                label={MEGA.serialIndex[lang]}
                sub="n + 1"
                color={C.index}
                on={t === 2}
                dim={t < 2}
              />
              <g className="m4-stall-box" style={{ opacity: t === 3 ? 0.9 : 0.45 }}>
                <rect x={S_X[3]!} y={RANK0_Y} width={S_W[3]!} height={KERNEL_H} rx={6} />
                <text className="m4-muted" x={S_X[3]! + S_W[3]! / 2} y={RANK0_Y + 26} textAnchor="middle">
                  {MEGA.idle[lang]}
                </text>
              </g>
              <Box x={S_X[4]!} y={RANK0_Y} w={S_W[4]!} h={KERNEL_H} label={MEGA.experts[lang]} sub="n + 1" color={C.moe} dim />

              {/* Rank 1–7 在串行模式下:第 2 拍被迫插入巨大的 STALL 气泡! */}
              <Box x={S_X[0]!} y={RANKS_Y} w={S_W[0]!} h={KERNEL_H} label={MEGA.attn[lang]} sub="n" color={C.main} on={t === 0} />
              <Box x={S_X[1]!} y={RANKS_Y} w={S_W[1]!} h={KERNEL_H} label={MEGA.experts[lang]} sub="n" color={C.moe} on={t === 1} dim={t < 1} />
              <g className={`m4-stall-bubble${t === 2 ? " is-on" : ""}`} style={{ opacity: t < 2 ? 0.45 : 1 }}>
                <rect x={S_X[2]!} y={RANKS_Y} width={S_W[2]!} height={KERNEL_H} rx={6} />
                <text className="m4-warn" x={S_X[2]! + S_W[2]! / 2} y={RANKS_Y + 19} textAnchor="middle">
                  {MEGA.stallLabel[lang]}
                </text>
                <text className="m4-muted" x={S_X[2]! + S_W[2]! / 2} y={RANKS_Y + 34} textAnchor="middle" style={{ fontSize: "9.5px" }}>
                  {MEGA.stallSub[lang]}
                </text>
              </g>
              <Box
                x={S_X[3]!}
                y={RANKS_Y}
                w={S_W[3]!}
                h={KERNEL_H}
                label={MEGA.attn[lang]}
                sub="n + 1"
                color={C.main}
                on={t === 3}
                dim={t < 3}
              />
              <Box x={S_X[4]!} y={RANKS_Y} w={S_W[4]!} h={KERNEL_H} label={MEGA.experts[lang]} sub="n + 1" color={C.moe} dim />

              {/* 中间通道:气泡结束后才送出 IDs */}
              <g className={`m4-fade${t < 2 ? " is-hidden" : ""}`}>
                <path
                  d={`M${S_X[2]! + S_W[2]! / 2} ${RANK0_Y + KERNEL_H + 2} V138 H${S_X[3]! + 24} V${RANKS_Y - 4}`}
                  fill="none"
                  stroke="var(--series-8)"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                />
                <polygon
                  points={`${S_X[3]! + 24},${RANKS_Y - 1} ${S_X[3]! + 20},${RANKS_Y - 8} ${S_X[3]! + 28},${RANKS_Y - 8}`}
                  fill="var(--series-8)"
                />
                <g className="m4-move" style={{ transform: `translate(${sPacketX}px, ${sPacketY}px)` }}>
                  <rect x={-40} y={-9} width={80} height={18} rx={9} fill="var(--series-8)" />
                  <text x={0} y={3.5} textAnchor="middle" style={{ fontSize: "9.5px", fontWeight: 700, fill: "var(--surface)" }}>
                    IDs ({MEGA.late[lang]})
                  </text>
                </g>
              </g>

              <text className="m4-warn" x={W - 12} y={252} textAnchor="end" style={{ fontSize: "10.5px" }}>
                {MEGA.serialFooter[lang]}
              </text>
            </>
          )}
        </svg>
      </div>
      <div className="m4-step-desc" key={`${mode}-${t}`}>
        {steps[t]?.[lang]}
      </div>
    </VizStage>
  );
}

export default function MegaEngineViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("lookahead");
  return <MegaSim key={mode} lang={lang} mode={mode} onMode={setMode} />;
}
