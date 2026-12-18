import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Box, C } from "./parts";
import { SCALE, SCALE_STEPS } from "./strings";
import "./styles.css";

/* scale out → scale in:一个 SFT checkpoint 分出 28 条领域 expert 训练线,再用 MOPD 合成一个模型。
   7 行 × 4 列 = 28 个 expert,每行按领域标注并配不同色相,让读者看到真实的 28 条领域线;
   t=2 在汇聚通道上方展示 MOPD 蒸馏闭环(Student rollout → Expert 打分 → 裁剪 Δlog p)。 */

const W = 800;
const DOMAIN_COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-7)",
  "var(--muted)",
] as const;

const EXPERTS = Array.from({ length: 28 }, (_, i) => ({
  row: Math.floor(i / 4),
  cx: 344 + (i % 4) * 34,
  cy: 42 + Math.floor(i / 4) * 26,
}));

const SFT = { x: 16, y: 102, w: 136, h: 44 };
const FINAL = { x: 644, y: 102, w: 136, h: 44 };
const MID_Y = SFT.y + SFT.h / 2;
const TOTAL = SCALE_STEPS.length - 1;

const outPath = (cx: number, cy: number) => {
  const x0 = SFT.x + SFT.w;
  const x1 = cx - 9;
  const mx = (x0 + x1) / 2;
  return `M${x0} ${MID_Y} C${mx} ${MID_Y}, ${mx} ${cy}, ${x1} ${cy}`;
};

const inPath = (cx: number, cy: number) => {
  const x0 = cx + 9;
  const x1 = FINAL.x;
  const mx = (x0 + x1) / 2;
  return `M${x0} ${cy} C${mx} ${cy}, ${mx} ${MID_Y}, ${x1} ${MID_Y}`;
};

export default function ScaleOutInViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.5);
  const { t } = player;

  return (
    <VizStage title={SCALE.title[lang]} subtitle={SCALE.subtitle[lang]} player={player} lang={lang} className="m4-viz">
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 240`} role="img" aria-label={SCALE.title[lang]}>
          {/* Scale out 曲线 (SFT → 28 experts) */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            {EXPERTS.map(({ cx, cy }, i) => (
              <path
                key={`out-${i}`}
                className={`m4-curve is-out${t === 1 ? " m4-flow-line" : ""}`}
                d={outPath(cx, cy)}
              />
            ))}
            <text className="m4-lane" x={395} y={18} textAnchor="middle">
              {SCALE.experts[lang]}
            </text>
            <text className="m4-muted" x={238} y={228} textAnchor="middle">
              {SCALE.rl[lang]}
            </text>
          </g>

          {/* Scale in 曲线 (28 experts → M4) */}
          <g className={`m4-fade${t < 2 ? " is-hidden" : ""}`}>
            {EXPERTS.map(({ cx, cy }, i) => (
              <path
                key={`in-${i}`}
                className={`m4-curve is-in${t === 2 ? " m4-flow-line" : ""}`}
                d={inPath(cx, cy)}
              />
            ))}
            <text className="m4-muted" x={556} y={228} textAnchor="middle">
              {SCALE.mopd[lang]}
            </text>
            {/* MOPD 核心蒸馏公式小卡片 */}
            <rect
              x={484}
              y={10}
              width={296}
              height={22}
              rx={11}
              fill="color-mix(in srgb, var(--series-1) 12%, var(--surface))"
              stroke="var(--series-1)"
              strokeWidth={1}
            />
            <text x={632} y={24.5} textAnchor="middle" style={{ fontSize: "9.5px", fontWeight: 600, fill: "var(--series-1)" }}>
              {SCALE.mopdFormula[lang]}
            </text>
          </g>

          {/* 28 个领域 expert 圆点(按领域行配色) */}
          {EXPERTS.map(({ cx, cy, row }, i) => {
            const color = DOMAIN_COLORS[row] ?? C.moe;
            const active = t >= 1;
            const domainName = SCALE.domainRows[row]?.[lang] ?? "";
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={t === 1 || t === 2 ? 8 : 7}
                style={{
                  fill: active ? `color-mix(in srgb, ${color} 46%, var(--surface))` : "var(--surface)",
                  stroke: active ? color : "var(--axis)",
                  strokeWidth: 1.4,
                  transition: "fill 0.35s ease, stroke 0.35s ease, r 0.3s ease",
                }}
              >
                <title>{`${domainName} · Expert #${i + 1}`}</title>
              </circle>
            );
          })}

          {/* 左侧领域行小标签(在 t >= 1 时柔和显示在专家矩阵左侧空隙? 不,放在最右侧空隙或悬浮提示;行标签放在 7 行正中下方 readout 更干净) */}
          <Box {...SFT} label={SCALE.sft[lang]} color={C.muted} on={t === 0} dim={t >= 2} />
          <Box {...FINAL} label={SCALE.final[lang]} sub={t === 3 ? SCALE.unified[lang] : undefined} color={C.main} on={t === 3} dim={t < 2} hidden={t < 2} />
        </svg>
      </div>
      <div className="m4-readout">
        {SCALE.domainRows.map((d, row) => (
          <span key={row} className="m4-domain-chip">
            <i style={{ background: DOMAIN_COLORS[row] }} />
            {d[lang]}
          </span>
        ))}
      </div>
      <div className="m4-step-desc" key={t}>
        {SCALE_STEPS[t]?.[lang]}
      </div>
    </VizStage>
  );
}
