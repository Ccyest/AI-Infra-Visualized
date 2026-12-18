import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Arrow, Box, C } from "./parts";
import { FLASH, FLASH_STEPS } from "./strings";
import "./styles.css";

/* MFlashKV 时间线(report Figure 11 的简化):
   t=0 第 n−2 层 attention 结束;1 Index Branch 选 block、预留槽位;2 submission kernel 发读请求;
   3 SSD 读取与后两层计算重叠(4 个 KV 飞块沿 SSD I/O 移动);4 completion kernel 确认(飞块落入 HBM 槽位);
   5 第 n 层 attention 开始。 */

const W = 800;
const MODEL_X = [120, 236, 352, 468, 584];
const MODEL_W = 110;
const MODEL_Y = 24;
const INDEX_Y = 82;
const IO_Y = 132;
const SLOT_Y = 192;
const LANE_H = 36;
const SLOTS = [0, 1, 2, 3, 4, 5];
const TOTAL = FLASH_STEPS.length - 1;

/* 每步的同步时间游标 X 坐标 */
const PLAYHEAD_X = [175, 284, 365, 456, 549, 639];

/* 槽位中心 X 坐标:前 2 个是 HBM 命中,后 4 个是 SSD → HBM */
const slotX = (slot: number) => (slot < 2 ? 120 + slot * 24 : 336 + (slot - 2) * 26);

export default function FlashKvViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.55);
  const { t } = player;
  const layers = ["n − 2", "n − 2", "n − 1", "n − 1", "n"];
  const modelOn = [t === 0, t === 3, t === 3, t === 3, t === 5];
  const playX = PLAYHEAD_X[t] ?? PLAYHEAD_X[0]!;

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
              swatch: { background: "color-mix(in srgb, var(--series-1) 42%, var(--surface))", border: "1px solid var(--series-1)" },
            },
            { label: FLASH.legendReserved[lang], swatch: { background: "transparent", border: "1px dashed var(--series-4)" } },
            {
              label: FLASH.legendFilled[lang],
              swatch: { background: "color-mix(in srgb, var(--series-4) 55%, var(--surface))", border: "1px solid var(--series-4)" },
            },
          ]}
        />
      }
    >
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 236`} role="img" aria-label={FLASH.title[lang]}>
          {/* 同步时间游标 */}
          <line
            className="m4-playhead"
            x1={0}
            x2={0}
            y1={12}
            y2={224}
            style={{ transform: `translateX(${playX}px)` }}
          />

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
              dim={!modelOn[i] && t > 0 && t < 5 && i === 4}
            />
          ))}

          <Box x={236} y={INDEX_Y} w={96} h={LANE_H} label={FLASH.select[lang]} sub={FLASH.selectSub[lang]} color={C.index} on={t === 1} dim={t > 1} hidden={t < 1} />
          <Box x={336} y={IO_Y} w={58} h={LANE_H} label={FLASH.submit[lang]} color={C.io} on={t === 2} dim={t > 2} hidden={t < 2} />
          <Box x={398} y={IO_Y} w={116} h={LANE_H} label={FLASH.reads[lang]} color={C.io} on={t === 3} dim={t > 3} hidden={t < 3} dashed />
          <Box x={518} y={IO_Y} w={62} h={LANE_H} label={FLASH.complete[lang]} color={C.io} on={t === 4} dim={t > 4} hidden={t < 4} />

          {/* Attn n-2 → Indexer */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            <Arrow x1={226} y1={MODEL_Y + LANE_H + 2} x2={250} y2={INDEX_Y - 2} className="is-index" />
          </g>
          {/* Complete → Attn n */}
          <g className={`m4-fade${t < 5 ? " is-hidden" : ""}`}>
            <Arrow x1={580} y1={IO_Y + 4} x2={600} y2={MODEL_Y + LANE_H + 4} className="is-io" />
          </g>

          {/* 4 个从 SSD 搬运到 HBM 的飞块:t=3 在 SSD I/O 轨道飞行,t>=4 落入目标 HBM 槽位 */}
          {[2, 3, 4, 5].map((slot, idx) => {
            const targetX = slotX(slot);
            const inFlightX = 406 + idx * 26;
            const inFlightY = IO_Y + LANE_H + 6;
            const tx = t === 3 ? inFlightX : targetX;
            const ty = t === 3 ? inFlightY : SLOT_Y;
            const visible = t === 3;
            return (
              <rect
                key={`fly-${slot}`}
                className="m4-fly-blk"
                x={0}
                y={0}
                width={18}
                height={18}
                rx={3}
                style={{
                  transform: `translate(${tx}px, ${ty}px)`,
                  opacity: visible ? 1 : 0,
                }}
              />
            );
          })}

          {/* HBM 缓存槽位:到达后(t >= 4)才显示目标副本 */}
          {SLOTS.map((slot) => {
            const hit = slot < 2;
            const state = t < 1 ? "" : hit ? " is-hit" : t >= 4 ? " is-filled" : " is-reserved";
            return <rect key={slot} className={`m4-slot${state}`} x={slotX(slot)} y={SLOT_Y} width={18} height={18} rx={3} />;
          })}

          {/* 槽位分组标签 */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            <text className="m4-muted" x={120} y={SLOT_Y + 32}>
              {FLASH.hitTag[lang]}
            </text>
            <text className="m4-muted" x={336} y={SLOT_Y + 32}>
              {FLASH.missTag[lang]}
            </text>
          </g>
        </svg>
      </div>
      <div className="m4-step-desc" key={t}>
        {FLASH_STEPS[t]?.[lang]}
      </div>
    </VizStage>
  );
}
