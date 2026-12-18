import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { INDEXER, INDEXER_STEPS } from "./strings";
import "./styles.css";

/* Index Branch 四步:index key → 4 合 1 压缩 → 每个窗口打分取最大 → TopK。
   示意:8 个 block,k = 4(首 block 和邻近 block 固定包含,另按打分取 2 个)。
   每个窗口的打分已经是 16 个 index head 里的最大值,数值是手工设计的。 */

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

const W = 780;
const X0 = 22;
const BLOCK_W = 80;
const PITCH = 94;
const BAR_BASE = 186;
const BAR_MAX = 56;
const TOTAL = INDEXER_STEPS.length - 1;

const blockX = (block: number) => X0 + block * PITCH;

export default function IndexerViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.6);
  const { t } = player;

  const rowCls = (step: number) =>
    `m4-fade${t < step ? " is-hidden" : t > step ? " is-dim" : ""}`;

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
        <svg viewBox={`0 0 ${W} 262`} role="img" aria-label={INDEXER.title[lang]}>
          {/* Step 0: 原始 16 index keys per block */}
          <g className={rowCls(0)}>
            <text className="m4-lane" x={X0} y={14}>
              {INDEXER.rowKeys[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 16 }, (_, i) => (
                <rect key={`${block}-${i}`} className="m4-key" x={blockX(block) + i * 5} y={22} width={4.2} height={14} rx={1} />
              )),
            )}
          </g>

          {/* Step 1: 4 → 1 pooling funnels + compressed keys */}
          <g className={rowCls(1)}>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 4 }, (_, g) => {
                const leftX = blockX(block) + g * 20 + 2;
                const rightX = blockX(block) + g * 20 + 17;
                const midX = blockX(block) + g * 20 + 9.3;
                return (
                  <path
                    key={`pool-${block}-${g}`}
                    className="m4-pool-line"
                    d={`M${leftX} 38 L${midX} 54 M${rightX} 38 L${midX} 54`}
                  />
                );
              }),
            )}
            <text className="m4-lane" x={X0} y={66}>
              {INDEXER.rowPooled[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 4 }, (_, i) => (
                <rect key={`${block}-${i}`} className="m4-key" x={blockX(block) + i * 20} y={74} width={18.6} height={14} rx={2} />
              )),
            )}
          </g>

          {/* Step 2: Score per window (bars grow smoothly from BAR_BASE) */}
          <g className={rowCls(2)}>
            <text className="m4-lane" x={X0} y={114}>
              {INDEXER.rowScore[lang]}
            </text>
            <line className="m4-guide" x1={X0} x2={W - X0} y1={BAR_BASE} y2={BAR_BASE} />
            {WINDOW_SCORES.map((scores, block) => {
              const max = Math.max(...scores);
              return scores.map((score, i) => {
                const barH = t >= 2 ? score * BAR_MAX : 0;
                const barY = BAR_BASE - barH;
                const isMax = score === max;
                return (
                  <g key={`${block}-${i}`}>
                    <rect
                      className={`m4-win${isMax ? " is-max" : ""}`}
                      x={blockX(block) + i * 20 + 3}
                      y={barY}
                      width={12.6}
                      height={barH}
                      rx={2}
                    />
                    {isMax && (
                      <text className="m4-muted m4-num" x={blockX(block) + i * 20 + 9.3} y={BAR_BASE - score * BAR_MAX - 5} textAnchor="middle">
                        {score.toFixed(2)}
                      </text>
                    )}
                  </g>
                );
              });
            })}
          </g>

          {/* Step 3: Top-k selection + vertical drop connectors for winning blocks */}
          <g className={rowCls(3)}>
            <text className="m4-lane" x={X0} y={208}>
              {INDEXER.rowSelect[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) => {
              const always = block === FIRST || block === LOCAL;
              const isTop = TOP.includes(block);
              const state = always ? " is-always" : isTop ? " is-top" : "";
              return (
                <g key={block}>
                  {(always || isTop) && (
                    <line
                      x1={blockX(block) + BLOCK_W / 2}
                      y1={BAR_BASE + 2}
                      x2={blockX(block) + BLOCK_W / 2}
                      y2={215}
                      stroke={always ? "var(--series-4)" : "var(--series-2)"}
                      strokeWidth={1.4}
                      strokeDasharray="3 2"
                    />
                  )}
                  <rect className={`m4-pick${state}`} x={blockX(block)} y={216} width={BLOCK_W - 1.4} height={20} rx={4} />
                  {always && (
                    <text className="m4-muted" x={blockX(block) + BLOCK_W / 2} y={252} textAnchor="middle">
                      {block === FIRST ? INDEXER.first[lang] : INDEXER.local[lang]}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="m4-step-desc" key={t}>
        {INDEXER_STEPS[t]?.[lang]}
      </div>
    </VizStage>
  );
}
