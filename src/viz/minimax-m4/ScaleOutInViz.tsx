import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Box, C } from "./parts";
import { SCALE, SCALE_STEPS } from "./strings";
import "./styles.css";

/* scale out → scale in:一个 SFT checkpoint 分出 28 条 expert 训练线,再用 MOPD 合成一个模型。
   t=0 SFT;1 28 个 expert 并行 RL;2 MOPD;3 得到 M4。report 没给出每个领域的 expert 条数,圆点不分组。 */

const W = 780;
const EXPERTS = Array.from({ length: 28 }, (_, i) => ({ cx: 334 + (i % 4) * 36, cy: 36 + Math.floor(i / 4) * 27 }));
const SFT = { x: 20, y: 95, w: 140, h: 44 };
const FINAL = { x: 620, y: 95, w: 140, h: 44 };
const MID_Y = SFT.y + SFT.h / 2;
const TOTAL = SCALE_STEPS.length - 1;

export default function ScaleOutInViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.5);
  const { t } = player;

  return (
    <VizStage title={SCALE.title[lang]} subtitle={SCALE.subtitle[lang]} player={player} lang={lang} className="m4-viz">
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 222`} role="img" aria-label={SCALE.title[lang]}>
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            {EXPERTS.map(({ cx, cy }, i) => (
              <line key={i} className="m4-link" x1={SFT.x + SFT.w} y1={MID_Y} x2={cx - 9} y2={cy} />
            ))}
            <text className="m4-lane" x={388} y={14} textAnchor="middle">
              {SCALE.experts[lang]}
            </text>
          </g>
          <g className={`m4-fade${t < 2 ? " is-hidden" : ""}`}>
            {EXPERTS.map(({ cx, cy }, i) => (
              <line key={i} className="m4-link is-in" x1={cx + 9} y1={cy} x2={FINAL.x} y2={MID_Y} />
            ))}
          </g>
          {EXPERTS.map(({ cx, cy }, i) => (
            <circle key={i} className={`m4-expert${t >= 1 ? " is-on" : ""}`} cx={cx} cy={cy} r={8} />
          ))}
          <Box {...SFT} label={SCALE.sft[lang]} color={C.muted} on={t === 0} />
          <Box {...FINAL} label={SCALE.final[lang]} color={C.main} on={t === 3} dim={t < 2} />
        </svg>
      </div>
      <div className="m4-readout">{SCALE.domains[lang]}</div>
      <div className="m4-step-desc">{SCALE_STEPS[t]?.[lang]}</div>
    </VizStage>
  );
}
