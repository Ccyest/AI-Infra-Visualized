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
const BAR_BASE = 172;
const BAR_MAX = 56;
const TOTAL = INDEXER_STEPS.length - 1;

const blockX = (block: number) => X0 + block * PITCH;
const shown = (visible: boolean) => `m4-fade${visible ? "" : " is-hidden"}`;

export default function IndexerViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.6);
  const { t } = player;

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
        <svg viewBox={`0 0 ${W} 246`} role="img" aria-label={INDEXER.title[lang]}>
          <text className="m4-lane" x={X0} y={14}>
            {INDEXER.rowKeys[lang]}
          </text>
          {WINDOW_SCORES.map((_, block) =>
            Array.from({ length: 16 }, (_, i) => (
              <rect key={`${block}-${i}`} className="m4-key" x={blockX(block) + i * 5} y={22} width={4.2} height={14} rx={1} />
            )),
          )}

          <g className={shown(t >= 1)}>
            <text className="m4-lane" x={X0} y={58}>
              {INDEXER.rowPooled[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) =>
              Array.from({ length: 4 }, (_, i) => (
                <rect key={`${block}-${i}`} className="m4-key" x={blockX(block) + i * 20} y={66} width={18.6} height={14} rx={2} />
              )),
            )}
          </g>

          <g className={shown(t >= 2)}>
            <text className="m4-lane" x={X0} y={102}>
              {INDEXER.rowScore[lang]}
            </text>
            <line className="m4-guide" x1={X0} x2={W - X0} y1={BAR_BASE} y2={BAR_BASE} />
            {WINDOW_SCORES.map((scores, block) => {
              const max = Math.max(...scores);
              return scores.map((score, i) => (
                <g key={`${block}-${i}`}>
                  <rect
                    className={`m4-win${score === max ? " is-max" : ""}`}
                    x={blockX(block) + i * 20 + 3}
                    y={BAR_BASE - score * BAR_MAX}
                    width={12.6}
                    height={score * BAR_MAX}
                    rx={2}
                  />
                  {score === max && (
                    <text className="m4-muted m4-num" x={blockX(block) + i * 20 + 9.3} y={BAR_BASE - score * BAR_MAX - 4} textAnchor="middle">
                      {score.toFixed(2)}
                    </text>
                  )}
                </g>
              ));
            })}
          </g>

          <g className={shown(t >= 3)}>
            <text className="m4-lane" x={X0} y={194}>
              {INDEXER.rowSelect[lang]}
            </text>
            {WINDOW_SCORES.map((_, block) => {
              const always = block === FIRST || block === LOCAL;
              const state = always ? " is-always" : TOP.includes(block) ? " is-top" : "";
              return (
                <g key={block}>
                  <rect className={`m4-pick${state}`} x={blockX(block)} y={202} width={BLOCK_W - 1.4} height={20} rx={4} />
                  {always && (
                    <text className="m4-muted" x={blockX(block) + BLOCK_W / 2} y={238} textAnchor="middle">
                      {block === FIRST ? INDEXER.first[lang] : INDEXER.local[lang]}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="m4-step-desc">{INDEXER_STEPS[t]?.[lang]}</div>
    </VizStage>
  );
}
