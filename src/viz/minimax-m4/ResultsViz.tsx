import { useState } from "react";
import Legend from "../../components/core/Legend";
import type { Locale } from "../../lib/i18n";
import { Seg, Stage } from "./parts";
import { RESULTS } from "./strings";
import "./styles.css";

/* report Figure 1(a) 的六个 benchmark。数值按原图柱顶标注逐个录入;
   Posttrain Bench v1.2 原图没有 GPT-6.2 Sol 的柱子。
   支持按类别分组或按分数降序排列,并显示 M4 相对第二名 open-weight 模型的领先幅度。 */

type Kind = "m4" | "open" | "closed";
type Order = "group" | "rank";

const MODELS: { name: string; kind: Kind }[] = [
  { name: "MiniMax-M4", kind: "m4" },
  { name: "Kimi K3.1 Pro", kind: "open" },
  { name: "DeepSeek-V4.1-Flash", kind: "open" },
  { name: "GLM-5.3", kind: "open" },
  { name: "Gemini 4 Neon", kind: "closed" },
  { name: "GPT-6.2 Sol", kind: "closed" },
  { name: "Opus 5.5", kind: "closed" },
  { name: "Fable 5.2", kind: "closed" },
];

const BENCHMARKS: { name: string; values: (number | null)[]; min: number; max: number; digits: number }[] = [
  { name: "FrontierCode-AA 2.0", values: [33.0, 25.5, 28.2, 21.6, 44.4, 44.4, 46.9, 48.8], min: 20, max: 50, digits: 1 },
  { name: "Code Arena (WebDev)", values: [1725, 1682, 1661, 1623, 1759, 1752, 1818, 1819], min: 1600, max: 1850, digits: 0 },
  { name: "Agent Arena", values: [1194, 1146, 1108, 1098, 1313, 1217, 1350, 1433], min: 1050, max: 1450, digits: 0 },
  { name: "Posttrain Bench v1.2", values: [38.2, 36.5, 30.5, 34.5, 40.6, null, 43.8, 44.6], min: 28, max: 46, digits: 1 },
  { name: "Finance Agent v2.1", values: [66.7, 61.5, 62.9, 65.0, 68.6, 58.9, 67.9, 69.5], min: 56, max: 72, digits: 1 },
  { name: "Design Arena (HTML)", values: [1440, 1402, 1361, 1335, 1437, 1466, 1445, 1460], min: 1300, max: 1480, digits: 0 },
];

const W = 720;
const LEFT = 176;
const RIGHT = 68;
const SPAN = W - LEFT - RIGHT;
const TOP = 10;
const ROW_H = 27;
const AXIS_Y = TOP + MODELS.length * ROW_H + 6;

const FILL: Record<Kind, string> = { m4: "var(--series-1)", open: "var(--ink-2)", closed: "var(--surface)" };
const STROKE: Record<Kind, string> = { m4: "var(--series-1)", open: "var(--ink-2)", closed: "var(--muted)" };

export default function ResultsViz({ lang = "zh" }: { lang?: Locale }) {
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState<Order>("group");
  const bench = BENCHMARKS[index] ?? BENCHMARKS[0]!;
  const x = (value: number) => LEFT + ((value - bench.min) / (bench.max - bench.min)) * SPAN;
  const ticks = [bench.min, (bench.min + bench.max) / 2, bench.max];

  const rows = MODELS.map((model, idx) => ({ model, value: bench.values[idx] ?? null }));
  const sortedRows =
    order === "rank"
      ? [...rows].sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity))
      : rows;

  const m4Val = bench.values[0] ?? 0;
  const bestOtherOpen = rows
    .filter((r) => r.model.kind === "open" && r.value !== null)
    .reduce((best, r) => ((r.value ?? -Infinity) > (best.value ?? -Infinity) ? r : best), rows[1]!);
  const openGap = m4Val - (bestOtherOpen.value ?? 0);

  return (
    <Stage
      title={RESULTS.title[lang]}
      subtitle={RESULTS.subtitle[lang]}
      footer={
        <Legend
          items={[
            { label: RESULTS.legendM4[lang], swatch: { background: FILL.m4, borderRadius: "50%" } },
            { label: RESULTS.legendOpen[lang], swatch: { background: FILL.open, borderRadius: "50%" } },
            { label: RESULTS.legendClosed[lang], swatch: { background: FILL.closed, border: "2px solid var(--muted)", borderRadius: "50%" } },
          ]}
        />
      }
    >
      <div className="m4-controls">
        <Seg
          label={RESULTS.benchLabel[lang]}
          value={index}
          onChange={setIndex}
          options={BENCHMARKS.map((item, i) => ({ value: i, label: item.name }))}
        />
        <Seg
          label={RESULTS.orderLabel[lang]}
          value={order}
          onChange={setOrder}
          options={[
            { value: "group", label: RESULTS.orderGroup[lang] },
            { value: "rank", label: RESULTS.orderRank[lang] },
          ]}
        />
      </div>
      <div className="m4-chart" style={{ maxWidth: 760, margin: "0 auto" }}>
        <svg viewBox={`0 0 ${W} ${AXIS_Y + 24}`} role="img" aria-label={`${RESULTS.title[lang]}: ${bench.name}`}>
          <g className="m4-axes">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={x(tick)} x2={x(tick)} y1={TOP} y2={AXIS_Y} />
                <text x={x(tick)} y={AXIS_Y + 16} textAnchor="middle">
                  {tick}
                </text>
              </g>
            ))}
          </g>
          {sortedRows.map(({ model, value }, row) => {
            const cy = TOP + row * ROW_H + ROW_H / 2;
            const hero = model.kind === "m4";
            const px = value == null ? LEFT : x(value);
            const stemW = Math.max(0, px - LEFT);
            return (
              <g key={model.name} className="m4-bench-row">
                <rect className="m4-row-hl" x={4} y={TOP + row * ROW_H + 1} width={W - 8} height={ROW_H - 2} rx={5} />
                <text className={`m4-row-name${hero ? " is-hero" : ""}`} x={LEFT - 14} y={cy + 4} textAnchor="end">
                  {model.name}
                </text>
                {value == null ? (
                  <text className="m4-muted" x={LEFT + 8} y={cy + 4}>
                    {RESULTS.missing[lang]}
                  </text>
                ) : (
                  <>
                    <rect
                      x={LEFT}
                      y={cy - (hero ? 1.3 : 0.7)}
                      width={stemW}
                      height={hero ? 2.6 : 1.4}
                      rx={1}
                      fill={STROKE[model.kind]}
                      style={{ transition: "width 0.42s cubic-bezier(0.22, 1, 0.36, 1)" }}
                    />
                    <g className="m4-move" style={{ transform: `translateX(${px}px)` }}>
                      <circle cx={0} cy={cy} r={hero ? 7 : 5.5} fill={FILL[model.kind]} stroke={STROKE[model.kind]} strokeWidth={2} />
                      <text className={`m4-bar-label${hero ? " is-hero" : ""}`} x={12} y={cy + 4}>
                        {value.toFixed(bench.digits)}
                      </text>
                    </g>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="m4-readout">
        <span>
          MiniMax-M4: <b>{m4Val.toFixed(bench.digits)}</b>
        </span>
        <span>
          {RESULTS.openLead[lang]} ({bestOtherOpen.model.name}): <b>+{openGap.toFixed(bench.digits)}</b>
        </span>
      </div>
    </Stage>
  );
}
