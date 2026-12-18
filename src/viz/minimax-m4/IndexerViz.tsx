import { useState } from "react";
import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { INDEXER, INDEXER_STEPS } from "./strings";
import "./styles.css";

/* Index Branch 四步:index key → 4 合 1 压缩 → 每个窗口打分取最大 → TopK。
   左侧留专用行标签栏(150px),右侧排 8 个 block,确保连接线绝不穿过任何文字。
   点击/悬停任意 block 可查看该块的 4 个窗口打分与入选原因。 */

const WINDOW_SCORES = [
  [0.3, 0.22, 0.18, 0.25],
  [0.12, 0.2, 0.15, 0.1],
  [0.35, 0.82, 0.4, 0.28],
  [0.18, 0.14, 0.22, 0.16],
  [0.25, 0.3, 0.21, 0.64],
  [0.1, 0.16, 0.12, 0.08],
  [0.33, 0.28, 0.41, 0.36],
  [0.5, 0.45, 0.38, 0.55],
] as const;

const FIRST = 0;
const LOCAL = WINDOW_SCORES.length - 1;
const TOP = [2, 4];

const W = 804;
const X0 = 156;
const BLOCK_W = 72;
const PITCH = 80;
const BAR_BASE = 188;
const BAR_MAX = 56;
const TOTAL = INDEXER_STEPS.length - 1;

const blockX = (block: number) => X0 + block * PITCH;

export default function IndexerViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.6);
  const { t } = player;
  const [inspect, setInspect] = useState<number | null>(null);

  const rowCls = (step: number) =>
    `m4-fade${t < step ? " is-hidden" : t > step ? " is-dim" : ""}`;

  const inspectScores = inspect !== null ? WINDOW_SCORES[inspect] : null;
  const inspectMax = inspectScores ? Math.max(...inspectScores) : 0;

  return (
    <VizStage
      title={INDEXER.title[lang]}
      subtitle={INDEXER.subtitle[lang]}
      player={player}
      lang={lang}
      className="m4-viz"
      footer={
        <Legend
          items={[
            { label: INDEXER.legendMax[lang], swatch: { background: "var(--series-2)" } },
            {
              label: INDEXER.legendTop[lang],
              swatch: { background: "color-mix(in srgb, var(--series-2) 32%, var(--surface))", border: "1px solid var(--series-2)" },
            },
            {
              label: INDEXER.legendAlways[lang],
              swatch: { background: "color-mix(in srgb, var(--series-4) 32%, var(--surface))", border: "1px solid var(--series-4)" },
            },
          ]}
        />
      }
    >
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 254`} role="img" aria-label={INDEXER.title[lang]} onMouseLeave={() => setInspect(null)}>
          {/* 顶部 block 编号与可点击交互热区 */}
          {WINDOW_SCORES.map((_, block) => (
            <g
              key={`head-${block}`}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setInspect(block)}
              onClick={() => setInspect((prev) => (prev === block ? null : block))}
            >
              {inspect === block && (
                <rect className="m4-col-glow" x={blockX(block) - 3} y={4} width={BLOCK_W + 6} height={240} rx={6} />
              )}
              <text className={inspect === block ? "m4-strong" : "m4-muted"} x={blockX(block) + BLOCK_W / 2} y={14} textAnchor="middle">
                B{block}
              </text>
            </g>
          ))}

          {/* Step 0: 原始 16 index keys per block */}
          <g className={rowCls(0)}>
            <text className="m4-lane" x={12} y={34}>
              {INDEXER.rowKeys[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 16 }, (_, i) => (
                <rect key={`${block}-${i}`} className="m4-key" x={blockX(block) + i * 4.5} y={24} width={3.7} height={14} rx={1} />
              )),
            )}
          </g>

          {/* Step 1: 4 → 1 pooling funnels + compressed keys */}
          <g className={rowCls(1)}>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 4 }, (_, g) => {
                const leftX = blockX(block) + g * 18 + 2;
                const rightX = blockX(block) + g * 18 + 15.5;
                const midX = blockX(block) + g * 18 + 8.6;
                return (
                  <path
                    key={`pool-${block}-${g}`}
                    className="m4-pool-line"
                    d={`M${leftX} 40 L${midX} 60 M${rightX} 40 L${midX} 60`}
                  />
                );
              }),
            )}
            <text className="m4-lane" x={12} y={73}>
              {INDEXER.rowPooled[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 4 }, (_, i) => (
                <rect key={`${block}-${i}`} className="m4-key" x={blockX(block) + i * 18} y={62} width={16.6} height={14} rx={2} />
              )),
            )}
          </g>

          {/* Step 2: Score per window (bars grow smoothly from BAR_BASE) */}
          <g className={rowCls(2)}>
            <text className="m4-lane" x={12} y={162}>
              {INDEXER.rowScore[lang]}
            </text>
            <line className="m4-guide" x1={X0} x2={W - 12} y1={BAR_BASE} y2={BAR_BASE} />
            {WINDOW_SCORES.map((scores, block) => {
              const max = Math.max(...scores);
              return scores.map((score, i) => {
                const barH = t >= 2 ? score * BAR_MAX : 0;
                const barY = BAR_BASE - barH;
                const isMax = score === max;
                return (
                  <g key={`${block}-${i}`} style={{ cursor: "pointer" }} onMouseEnter={() => setInspect(block)}>
                    <rect
                      className={`m4-win${isMax ? " is-max" : ""}`}
                      x={blockX(block) + i * 18 + 2.5}
                      y={barY}
                      width={11.6}
                      height={barH}
                      rx={2}
                    />
                    {isMax && (
                      <text className="m4-muted m4-num" x={blockX(block) + i * 18 + 8.3} y={BAR_BASE - score * BAR_MAX - 5} textAnchor="middle">
                        {score.toFixed(2)}
                      </text>
                    )}
                  </g>
                );
              });
            })}
          </g>

          {/* Step 3: Top-k selection + vertical drop connectors (右侧列绝不穿过左侧行标签) */}
          <g className={rowCls(3)}>
            <text className="m4-lane" x={12} y={230}>
              {INDEXER.rowSelect[lang]}
            </text>
            {WINDOW_SCORES.map((scores, block) => {
              const always = block === FIRST || block === LOCAL;
              const topRank = TOP.indexOf(block);
              const isTop = topRank >= 0;
              const state = always ? " is-always" : isTop ? " is-top" : "";
              const tag = always
                ? block === FIRST
                  ? INDEXER.first[lang]
                  : INDEXER.local[lang]
                : isTop
                  ? `#${topRank + 1} · ${Math.max(...scores).toFixed(2)}`
                  : "—";
              return (
                <g key={block} style={{ cursor: "pointer" }} onMouseEnter={() => setInspect(block)}>
                  {(always || isTop) && (
                    <>
                      <line
                        x1={blockX(block) + BLOCK_W / 2}
                        y1={BAR_BASE + 2}
                        x2={blockX(block) + BLOCK_W / 2}
                        y2={212}
                        stroke={always ? "var(--series-4)" : "var(--series-2)"}
                        strokeWidth={1.4}
                        strokeDasharray="3 2"
                      />
                      <polygon
                        points={`${blockX(block) + BLOCK_W / 2},215 ${blockX(block) + BLOCK_W / 2 - 3.5},209 ${blockX(block) + BLOCK_W / 2 + 3.5},209`}
                        fill={always ? "var(--series-4)" : "var(--series-2)"}
                      />
                    </>
                  )}
                  <rect className={`m4-pick${state}`} x={blockX(block)} y={216} width={BLOCK_W} height={22} rx={5} />
                  <text
                    className={always || isTop ? "m4-strong m4-num" : "m4-muted"}
                    x={blockX(block) + BLOCK_W / 2}
                    y={231}
                    textAnchor="middle"
                    style={{ fontSize: "9.5px" }}
                  >
                    {tag}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      {inspect !== null && inspectScores && (
        <div className="m4-readout">
          <span>
            <b>B{inspect}</b> · {INDEXER.inspectWin[lang]}: <b>[{inspectScores.map((s) => s.toFixed(2)).join(", ")}]</b>
          </span>
          <span>
            max = <b>{inspectMax.toFixed(2)}</b>
          </span>
          <span>
            {inspect === FIRST || inspect === LOCAL
              ? INDEXER.legendAlways[lang]
              : TOP.includes(inspect)
                ? INDEXER.legendTop[lang]
                : INDEXER.skipped[lang]}
          </span>
        </div>
      )}
      <div className="m4-step-desc" key={t}>
        {INDEXER_STEPS[t]?.[lang]}
      </div>
    </VizStage>
  );
}
