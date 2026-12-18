import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { C, Stage, tone } from "./parts";
import { TRAIN } from "./strings";
import "./styles.css";

/* 六个训练阶段,每一行是一项技术在哪些阶段开启(report 2.3、2.4、4.2、5.2、6)。
   列宽相等,不代表算力占比。点击/悬停阶段列可高亮该阶段启用的全部技术并显示该阶段的上下文与切换要点。 */

type RowId = keyof typeof TRAIN.rows;

/* [行, 起始列, 结束列(含), 颜色] */
const ROWS: [RowId, number, number, string][] = [
  ["msa2", 0, 5, C.main],
  ["muon", 0, 5, C.vision],
  ["mtp", 0, 1, "var(--series-5)"],
  ["dspark", 2, 5, "var(--series-5)"],
  ["qat", 2, 5, C.index],
  ["yarn", 1, 5, C.io],
  ["traj", 1, 3, C.moe],
];

const W = 800;
const LABEL_W = 176;
const COL_W = (W - LABEL_W - 8) / TRAIN.stages.length;
const HEAD_H = 40;
const ROW_H = 27;
const colX = (col: number) => LABEL_W + col * COL_W;
const rowY = (row: number) => HEAD_H + 16 + row * ROW_H;
const H = rowY(ROWS.length) + 20;

export default function TrainStagesViz({ lang = "zh" }: { lang?: Locale }) {
  const [activeCol, setActiveCol] = useState<number | null>(null);

  return (
    <Stage title={TRAIN.title[lang]} subtitle={TRAIN.subtitle[lang]}>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={TRAIN.title[lang]} onMouseLeave={() => setActiveCol(null)}>
          {/* 列高亮背景 */}
          {activeCol !== null && (
            <rect
              className="m4-gantt-col-hl"
              x={colX(activeCol) + 2}
              y={HEAD_H + 8}
              width={COL_W - 4}
              height={ROWS.length * ROW_H + 4}
              rx={4}
            />
          )}

          {TRAIN.stages.map((stage, col) => (
            <g
              className={`m4-gantt-head${activeCol === col ? " is-active" : ""}`}
              key={col}
              onMouseEnter={() => setActiveCol(col)}
              onClick={() => setActiveCol((prev) => (prev === col ? null : col))}
            >
              <rect x={colX(col) + 2} y={4} width={COL_W - 4} height={HEAD_H} rx={6} />
              <text className="m4-strong" x={colX(col) + COL_W / 2} y={stage.ctx ? 20 : 28} textAnchor="middle">
                {stage.name[lang]}
              </text>
              {stage.ctx && (
                <text className="m4-muted" x={colX(col) + COL_W / 2} y={35} textAnchor="middle">
                  {stage.ctx} {TRAIN.ctx[lang]}
                </text>
              )}
            </g>
          ))}

          {/* MTP → DSpark 切换折线指示(col 1 结束 → col 2 开始) */}
          <path
            d={`M${colX(2) - 4} ${rowY(2) + 8.5} H${colX(2)} V${rowY(3) + 8.5} H${colX(2) + 4}`}
            fill="none"
            stroke="var(--series-5)"
            strokeWidth={1.6}
            strokeDasharray="3 2"
          />

          {ROWS.map(([id, from, to, color], row) => {
            const active = activeCol === null || (activeCol >= from && activeCol <= to);
            return (
              <g key={id} className={`m4-gantt-row${active ? "" : " is-dim"}`}>
                <text x={LABEL_W - 10} y={rowY(row) + 13} textAnchor="end">
                  {TRAIN.rows[id][lang]}
                </text>
                <rect
                  className="m4-gantt-bar"
                  style={tone(color)}
                  x={colX(from) + 4}
                  y={rowY(row)}
                  width={(to - from + 1) * COL_W - 8}
                  height={17}
                  rx={5}
                >
                  <title>{`${TRAIN.rows[id][lang]}: ${TRAIN.stages[from]?.name[lang]} → ${TRAIN.stages[to]?.name[lang]}`}</title>
                </rect>
              </g>
            );
          })}
          <text className="m4-muted" x={W - 8} y={H - 4} textAnchor="end">
            Muon: {TRAIN.muonNote[lang]}
          </text>
        </svg>
      </div>
      <div className="m4-step-desc" key={activeCol ?? "all"}>
        {activeCol === null ? TRAIN.defaultNote[lang] : TRAIN.stageNotes[activeCol]?.[lang]}
      </div>
    </Stage>
  );
}
