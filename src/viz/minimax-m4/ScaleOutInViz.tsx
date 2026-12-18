import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Box, C } from "./parts";
import { SCALE, SCALE_STEPS } from "./strings";
import "./styles.css";

/* scale out → scale in:一个 SFT checkpoint 分出 28 条 expert 训练线,再用 MOPD 合成一个模型。
   t=0 SFT;1 28 个 expert 并行 RL(曲线向外展开并流动);2 MOPD(曲线向 M4 汇聚并流动);3 融合为 M4。 */

const W = 780;
const EXPERTS = Array.from({ length: 28 }, (_, i) => ({ cx: 334 + (i % 4) * 36, cy: 36 + Math.floor(i / 4) * 27 }));
const SFT = { x: 20, y: 95, w: 140, h: 44 };
const FINAL = { x: 620, y: 95, w: 140, h: 44 };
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
        <svg viewBox={`0 0 ${W} 230`} role="img" aria-label={SCALE.title[lang]}>
          {/* Scale out 曲线 (SFT → 28 experts) */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            {EXPERTS.map(({ cx, cy }, i) => (
              <path
                key={`out-${i}`}
                className={`m4-curve is-out${t === 1 ? " m4-flow-line" : ""}`}
                d={outPath(cx, cy)}
              />
            ))}
            <text className="m4-lane" x={388} y={14} textAnchor="middle">
              {SCALE.experts[lang]}
            </text>
            <text className="m4-muted" x={238} y={218} textAnchor="middle">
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
            <text className="m4-muted" x={542} y={218} textAnchor="middle">
              {SCALE.mopd[lang]}
            </text>
          </g>

          {/* 28 个领域 expert 圆点 */}
          {EXPERTS.map(({ cx, cy }, i) => {
            const cls = t >= 2 ? " is-distill" : t >= 1 ? " is-on" : "";
            return (
              <circle
                key={i}
                className={`m4-expert${cls}`}
                cx={cx}
                cy={cy}
                r={t === 1 || t === 2 ? 8.5 : 7.5}
              />
            );
          })}

          <Box {...SFT} label={SCALE.sft[lang]} color={C.muted} on={t === 0} dim={t >= 2} />
          <Box {...FINAL} label={SCALE.final[lang]} color={C.main} on={t === 3} dim={t < 2} />
        </svg>
      </div>
      <div className="m4-readout">{SCALE.domains[lang]}</div>
      <div className="m4-step-desc" key={t}>
        {SCALE_STEPS[t]?.[lang]}
      </div>
    </VizStage>
  );
}
