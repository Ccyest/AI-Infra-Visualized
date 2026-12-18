import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Arrow, Box, C } from "./parts";
import { MEGA, MEGA_STEPS } from "./strings";
import "./styles.css";

/* Fast MegaEngine(report Figure 13 的简化):TP8,Rank 0 专跑 Index Branch,比其他 rank 早一层。
   每层每张 GPU 两个 persistent kernel:attention 侧、MoE 侧。
   t=0 第 n 层 attention 侧;1 第 n 层 MoE 侧(Rank 0 顺带 TopK 并推 block ID);2 第 n+1 层开始(block ID 飞抵 Rank 1-7)。 */

const W = 800;
const KERNEL_W = 150;
const KERNEL_X = [162, 318, 482, 638];
const RANK0_Y = 56;
const RANKS_Y = 148;
const KERNEL_H = 44;
const TOTAL = MEGA_STEPS.length - 1;

export default function MegaEngineViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.5);
  const { t } = player;
  const kinds = [MEGA.attnSide[lang], MEGA.moeSide[lang], MEGA.attnSide[lang], MEGA.moeSide[lang]];
  const active = [t === 0, t === 1, t === 2, false];
  const playX = (KERNEL_X[t] ?? KERNEL_X[0]!) + KERNEL_W / 2;

  /* 飞行中的 block ID 包:t=1 在 Rank 0 底部出发,t=2 抵达 Rank 1-7 入口 */
  const packetX = t >= 2 ? 500 : 434;
  const packetY = t >= 2 ? RANKS_Y - 12 : RANK0_Y + KERNEL_H + 8;

  return (
    <VizStage title={MEGA.title[lang]} subtitle={MEGA.subtitle[lang]} player={player} lang={lang} className="m4-viz">
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 224`} role="img" aria-label={MEGA.title[lang]}>
          {/* 同步时间游标 */}
          <line
            className="m4-playhead"
            x1={0}
            x2={0}
            y1={44}
            y2={202}
            style={{ transform: `translateX(${playX}px)` }}
          />

          <text className="m4-strong" x={(KERNEL_X[0] ?? 0) + KERNEL_W + 3} y={16} textAnchor="middle">
            {MEGA.layerN[lang]}
          </text>
          <text className="m4-strong" x={(KERNEL_X[2] ?? 0) + KERNEL_W + 3} y={16} textAnchor="middle">
            {MEGA.layerN1[lang]}
          </text>
          <line className="m4-guide" x1={475} x2={475} y1={6} y2={204} />
          {KERNEL_X.map((x, i) => (
            <text key={i} className="m4-muted" x={x + KERNEL_W / 2} y={40} textAnchor="middle">
              {kinds[i]}
            </text>
          ))}

          {/* Persistent kernel 链水平连线(无 CPU 同步) */}
          <line
            x1={KERNEL_X[0]! + KERNEL_W}
            y1={RANK0_Y + KERNEL_H / 2}
            x2={KERNEL_X[3]!}
            y2={RANK0_Y + KERNEL_H / 2}
            stroke="var(--series-2)"
            strokeWidth={1.4}
            opacity={0.35}
          />
          <line
            x1={KERNEL_X[0]! + KERNEL_W}
            y1={RANKS_Y + KERNEL_H / 2}
            x2={KERNEL_X[3]!}
            y2={RANKS_Y + KERNEL_H / 2}
            stroke="var(--series-1)"
            strokeWidth={1.4}
            opacity={0.35}
          />

          <text className="m4-lane" x={10} y={RANK0_Y + 26}>
            {MEGA.rank0[lang]}
          </text>
          <text className="m4-lane" x={10} y={RANKS_Y + 26}>
            {MEGA.ranks[lang]}
          </text>

          <Box x={KERNEL_X[0] ?? 0} y={RANK0_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.idxKeys[lang]} sub="n + 1" color={C.index} on={active[0]} dim={!active[0]} />
          <Box x={KERNEL_X[1] ?? 0} y={RANK0_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.topk[lang]} sub="n · n + 1" color={C.index} on={active[1]} dim={!active[1]} />
          <Box x={KERNEL_X[2] ?? 0} y={RANK0_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.idxKeys[lang]} sub="n + 2" color={C.index} on={active[2]} dim={!active[2]} />
          <Box x={KERNEL_X[3] ?? 0} y={RANK0_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.topk[lang]} sub="n + 1 · n + 2" color={C.index} dim />

          <Box x={KERNEL_X[0] ?? 0} y={RANKS_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.attn[lang]} sub="n" color={C.main} on={active[0]} dim={!active[0]} />
          <Box x={KERNEL_X[1] ?? 0} y={RANKS_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.experts[lang]} sub="n" color={C.moe} on={active[1]} dim={!active[1]} />
          <Box
            x={KERNEL_X[2] ?? 0}
            y={RANKS_Y}
            w={KERNEL_W}
            h={KERNEL_H}
            label={MEGA.attn[lang]}
            sub={`n + 1 · ${MEGA.prefetch[lang]}`}
            color={C.main}
            on={active[2]}
            dim={!active[2]}
          />
          <Box x={KERNEL_X[3] ?? 0} y={RANKS_Y} w={KERNEL_W} h={KERNEL_H} label={MEGA.experts[lang]} sub="n + 1" color={C.moe} dim />

          {/* block ID 推送箭头与飞块 */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            <Arrow x1={430} y1={RANK0_Y + KERNEL_H + 2} x2={500} y2={RANKS_Y - 3} className="is-index" />
            <text className="m4-muted" x={418} y={130} textAnchor="end">
              {MEGA.ids[lang]} · n + 1
            </text>
            <g
              className="m4-move"
              style={{
                transform: `translate(${packetX}px, ${packetY}px)`,
                opacity: t >= 1 ? 1 : 0,
              }}
            >
              <rect
                x={-16}
                y={-8}
                width={32}
                height={16}
                rx={4}
                fill="color-mix(in srgb, var(--series-2) 85%, var(--surface))"
                stroke="var(--series-2)"
                strokeWidth={1.2}
              />
              <text x={0} y={3.5} textAnchor="middle" style={{ fontSize: "9px", fontWeight: 700, fill: "var(--surface)" }}>
                IDs
              </text>
            </g>
          </g>

          <text className="m4-muted" x={W - 12} y={216} textAnchor="end">
            {MEGA.chain[lang]}
          </text>
        </svg>
      </div>
      <div className="m4-step-desc" key={t}>
        {MEGA_STEPS[t]?.[lang]}
      </div>
    </VizStage>
  );
}
