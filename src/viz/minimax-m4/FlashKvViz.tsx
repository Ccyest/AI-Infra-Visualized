import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Arrow, Box, C } from "./parts";
import { FLASH, FLASH_STEPS } from "./strings";
import "./styles.css";

/* MFlashKV 时间线(report Figure 11 的简化):
   t=0 第 n−2 层 attention 结束;1 Index Branch 选 block、预留槽位;2 submission kernel 发读请求;
   3 SSD 读取与后两层计算重叠;4 completion kernel 确认;5 第 n 层 attention 开始。
   6 个缓存槽:前 2 个是缓存命中,后 4 个要从 SSD 读。方块宽度是示意。 */

const W = 800;
const MODEL_X = [120, 236, 352, 468, 584];
const MODEL_W = 110;
const MODEL_Y = 26;
const INDEX_Y = 84;
const IO_Y = 134;
const SLOT_Y = 188;
const LANE_H = 36;
const SLOTS = [0, 1, 2, 3, 4, 5];
const TOTAL = FLASH_STEPS.length - 1;

export default function FlashKvViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.6);
  const { t } = player;
  const layers = ["n − 2", "n − 2", "n − 1", "n − 1", "n"];
  const modelOn = [t === 0, t === 3, t === 3, t === 3, t === 5];

  return (
    <VizStage
      title={FLASH.title[lang]}
      subtitle={FLASH.subtitle[lang]}
      player={player}
      lang={lang}
      className="m4-viz"
      footer={
        <Legend
          items={[
            {
              label: FLASH.legendHit[lang],
              swatch: { background: "color-mix(in srgb, var(--series-1) 40%, var(--surface))", border: "1px solid var(--series-1)" },
            },
            { label: FLASH.legendReserved[lang], swatch: { background: "transparent", border: "1px dashed var(--series-4)" } },
            {
              label: FLASH.legendFilled[lang],
              swatch: { background: "color-mix(in srgb, var(--series-4) 50%, var(--surface))", border: "1px solid var(--series-4)" },
            },
          ]}
        />
      }
    >
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 216`} role="img" aria-label={FLASH.title[lang]}>
          <text className="m4-lane" x={12} y={MODEL_Y + 22}>
            {FLASH.laneModel[lang]}
          </text>
          <text className="m4-lane" x={12} y={INDEX_Y + 22}>
            {FLASH.laneIndex[lang]}
          </text>
          <text className="m4-lane" x={12} y={IO_Y + 22}>
            {FLASH.laneIo[lang]}
          </text>
          <text className="m4-lane" x={12} y={SLOT_Y + 14}>
            {FLASH.laneSlots[lang]}
          </text>

          {MODEL_X.map((x, i) => (
            <Box
              key={i}
              x={x}
              y={MODEL_Y}
              w={MODEL_W}
              h={LANE_H + 2}
              label={i % 2 === 0 ? FLASH.attn[lang] : FLASH.moe[lang]}
              sub={layers[i]}
              color={i % 2 === 0 ? C.main : C.moe}
              on={modelOn[i]}
            />
          ))}

          <Box x={236} y={INDEX_Y} w={96} h={LANE_H} label={FLASH.select[lang]} sub={FLASH.selectSub[lang]} color={C.index} on={t === 1} hidden={t < 1} />
          <Box x={336} y={IO_Y} w={58} h={LANE_H} label={FLASH.submit[lang]} color={C.io} on={t === 2} hidden={t < 2} />
          <Box x={398} y={IO_Y} w={116} h={LANE_H} label={FLASH.reads[lang]} color={C.io} on={t === 3} hidden={t < 3} dashed />
          <Box x={518} y={IO_Y} w={62} h={LANE_H} label={FLASH.complete[lang]} color={C.io} on={t === 4} hidden={t < 4} />

          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            <Arrow x1={226} y1={MODEL_Y + LANE_H + 2} x2={250} y2={INDEX_Y - 2} className="is-index" />
          </g>
          <g className={`m4-fade${t < 5 ? " is-hidden" : ""}`}>
            <Arrow x1={580} y1={IO_Y + 4} x2={600} y2={MODEL_Y + LANE_H + 4} />
          </g>

          {SLOTS.map((slot) => {
            const hit = slot < 2;
            const state = t < 1 ? "" : hit ? " is-hit" : t >= 4 ? " is-filled" : " is-reserved";
            return <rect key={slot} className={`m4-slot${state}`} x={120 + slot * 24} y={SLOT_Y} width={18} height={18} rx={3} />;
          })}
        </svg>
      </div>
      <div className="m4-step-desc">{FLASH_STEPS[t]?.[lang]}</div>
    </VizStage>
  );
}
