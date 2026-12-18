import { useState } from "react";
import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Box, C, Seg } from "./parts";
import { FLASH, FLASH_STEPS } from "./strings";
import "./styles.css";

/* MFlashKV 执行时间线(report Figure 11):
   支持「MFlashKV（提前 2 层预取）」与「按需读 SSD（无预取）」对比:
   - MFlashKV 模式下,6 步因果走查:n-2 Attn 结束 → 选块并预留 HBM 槽位 → GPU submission 发请求 →
     4 个 KV 飞块在专用通道中搬运(与中间两层计算重叠) → completion 确认落入槽位(到达后目标副本才出现) → Attn n 零等待启动。
   - 按需读 SSD 模式下,模型必须停下来等待整段 SSD I/O 完成,直观看到预取省下的停顿。
   - 取消穿过文字的竖直虚线游标,改为柔和列高亮。 */

type Mode = "prefetch" | "ondemand";

const W = 820;
const H = 262;
const MODEL_X = [122, 240, 358, 476, 594];
const MODEL_W = 110;
const MODEL_Y = 24;
const INDEX_Y = 80;
const IO_Y = 136;
const FLY_Y = 182;
const SLOT_Y = 212;
const LANE_H = 36;
const SLOTS = [0, 1, 2, 3, 4, 5];
const TOTAL = FLASH_STEPS.length - 1;

/* 每步高亮区域 [x, y, w, h],精准框住当前活跃模块,绝不切过无关方块 */
const STEP_HL: [number, number, number, number][] = [
  [116, 16, 122, 52],
  [234, 72, 112, 52],
  [344, 128, 72, 52],
  [352, 16, 240, 224],
  [524, 128, 74, 52],
  [588, 16, 122, 52],
];

/* 槽位 X 坐标:前 2 个 HBM 命中,后 4 个 SSD → HBM */
const slotX = (slot: number) => (slot < 2 ? 124 + slot * 26 : 398 + (slot - 2) * 30);

function FlashPrefetchSim({ lang, onMode }: { lang: Locale; onMode: (m: Mode) => void }) {
  const player = useSimPlayer(TOTAL, 0.55);
  const { t } = player;
  const layers = ["n − 2", "n − 2", "n − 1", "n − 1", "n"];
  const modelOn = [t === 0, t === 3, t === 3, t === 3, t === 5];
  const [hlX, hlY, hlW, hlH] = STEP_HL[t] ?? STEP_HL[0]!;

  return (
    <VizStage
      title={FLASH.title[lang]}
      subtitle={FLASH.subtitle[lang]}
      player={player}
      lang={lang}
      className="m4-viz"
      headExtra={
        <Seg
          label={FLASH.modeLabel[lang]}
          value="prefetch"
          onChange={onMode}
          options={[
            { value: "ondemand", label: FLASH.modeOndemand[lang] },
            { value: "prefetch", label: FLASH.modePrefetch[lang] },
          ]}
        />
      }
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
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={FLASH.title[lang]}>
          {/* 当前步骤柔和区域高亮(位于所有方块下方,精准框选活跃模块) */}
          <rect className="m4-col-glow" x={hlX} y={hlY} width={hlW} height={hlH} rx={10} />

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
              h={LANE_H}
              label={i % 2 === 0 ? FLASH.attn[lang] : FLASH.moe[lang]}
              sub={layers[i]}
              color={i % 2 === 0 ? C.main : C.moe}
              on={modelOn[i]}
              dim={i === 4 && t < 5}
            />
          ))}

          <Box x={240} y={INDEX_Y} w={100} h={LANE_H} label={FLASH.select[lang]} sub={FLASH.selectSub[lang]} color={C.index} on={t === 1} dim={t > 1} hidden={t < 1} />
          <Box x={350} y={IO_Y} w={60} h={LANE_H} label={FLASH.submit[lang]} color={C.io} on={t === 2} dim={t > 2} hidden={t < 2} />
          <Box x={416} y={IO_Y} w={108} h={LANE_H} label={FLASH.reads[lang]} color={C.io} on={t === 3} dim={t > 3} hidden={t < 3} dashed />
          <Box x={530} y={IO_Y} w={62} h={LANE_H} label={FLASH.complete[lang]} color={C.io} on={t === 4} dim={t > 4} hidden={t < 4} />

          {/* 正交折线依赖箭头(仅走轨道间隙) */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            <path
              d={`M${MODEL_X[0]! + MODEL_W - 14} ${MODEL_Y + LANE_H + 1} V70 H268 V${INDEX_Y - 3}`}
              fill="none"
              stroke="var(--series-2)"
              strokeWidth={1.5}
            />
            <polygon points={`268,${INDEX_Y} 264,${INDEX_Y - 6} 272,${INDEX_Y - 6}`} fill="var(--series-2)" />
          </g>
          <g className={`m4-fade${t < 2 ? " is-hidden" : ""}`}>
            <path
              d={`M340 ${INDEX_Y + LANE_H / 2} H380 V${IO_Y - 3}`}
              fill="none"
              stroke="var(--series-4)"
              strokeWidth={1.5}
            />
            <polygon points={`380,${IO_Y} 376,${IO_Y - 6} 384,${IO_Y - 6}`} fill="var(--series-4)" />
          </g>
          <g className={`m4-fade${t < 5 ? " is-hidden" : ""}`}>
            <path
              d={`M592 ${IO_Y + LANE_H / 2} H624 V${MODEL_Y + LANE_H + 4}`}
              fill="none"
              stroke="var(--series-3)"
              strokeWidth={1.6}
            />
            <polygon points={`624,${MODEL_Y + LANE_H + 1} 620,${MODEL_Y + LANE_H + 7} 628,${MODEL_Y + LANE_H + 7}`} fill="var(--series-3)" />
            <text className="m4-good" x={632} y={102} style={{ fontSize: "10px" }}>
              ✓ {FLASH.zeroStall[lang]}
            </text>
          </g>

          {/* t = 3: 4 个 KV 飞块在专用搬运带飞行,带向下虚线箭头指向目标槽位;t >= 4 落入槽位 */}
          {[2, 3, 4, 5].map((slot) => {
            const sx = slotX(slot);
            const inFlight = t === 3;
            return (
              <g key={`fly-${slot}`}>
                {inFlight && (
                  <line
                    x1={sx + 10}
                    y1={IO_Y + LANE_H + 2}
                    x2={sx + 10}
                    y2={SLOT_Y - 3}
                    stroke="var(--series-4)"
                    strokeWidth={1.2}
                    className="m4-flow-line"
                  />
                )}
                <rect
                  className="m4-fly-blk"
                  x={0}
                  y={0}
                  width={20}
                  height={20}
                  rx={4}
                  style={{
                    transform: `translate(${sx}px, ${inFlight ? FLY_Y : SLOT_Y}px)`,
                    opacity: inFlight ? 1 : 0,
                  }}
                />
              </g>
            );
          })}

          {/* HBM 缓存槽位:目标副本仅在 t >= 4 到达确认后才填充 */}
          {SLOTS.map((slot) => {
            const hit = slot < 2;
            const state = t < 1 ? "" : hit ? " is-hit" : t >= 4 ? " is-filled" : " is-reserved";
            return <rect key={slot} className={`m4-slot${state}`} x={slotX(slot)} y={SLOT_Y} width={20} height={20} rx={4} />;
          })}

          {/* 槽位分组标签 */}
          <g className={`m4-fade${t < 1 ? " is-hidden" : ""}`}>
            <text className="m4-muted" x={124} y={SLOT_Y + 36}>
              {FLASH.hitTag[lang]}
            </text>
            <text className="m4-muted" x={398} y={SLOT_Y + 36}>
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

function FlashOndemandView({ lang, onMode }: { lang: Locale; onMode: (m: Mode) => void }) {
  const layers = ["n − 2", "n − 2", "n − 1", "n − 1"];
  const xPos = [122, 212, 302, 392];
  const bw = 84;
  const stallX = 482;
  const stallW = 208;
  const attnNX = 696;

  return (
    <figure className="viz-stage m4-viz" style={{ margin: "1.6rem 0" }}>
      <div className="viz-head">
        <span className="viz-title">{FLASH.title[lang]}</span>
        <span className="viz-subtitle">{FLASH.subtitle[lang]}</span>
        <Seg
          label={FLASH.modeLabel[lang]}
          value="ondemand"
          onChange={onMode}
          options={[
            { value: "ondemand", label: FLASH.modeOndemand[lang] },
            { value: "prefetch", label: FLASH.modePrefetch[lang] },
          ]}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} 214`} role="img" aria-label={FLASH.title[lang]}>
          <text className="m4-lane" x={12} y={MODEL_Y + 22}>
            {FLASH.laneModel[lang]}
          </text>
          <text className="m4-lane" x={12} y={INDEX_Y + 22}>
            {FLASH.laneIndex[lang]}
          </text>
          <text className="m4-lane" x={12} y={IO_Y + 22}>
            {FLASH.laneIo[lang]}
          </text>

          {xPos.map((x, i) => (
            <Box
              key={i}
              x={x}
              y={MODEL_Y}
              w={bw}
              h={LANE_H}
              label={i % 2 === 0 ? FLASH.attn[lang] : FLASH.moe[lang]}
              sub={layers[i]}
              color={i % 2 === 0 ? C.main : C.moe}
            />
          ))}

          {/* 模型被迫空转等待整段选块 + SSD 读取 */}
          <g className="m4-stall-bubble is-on">
            <rect x={stallX} y={MODEL_Y} width={stallW} height={LANE_H} rx={6} />
            <text className="m4-warn" x={stallX + stallW / 2} y={MODEL_Y + 22} textAnchor="middle">
              {FLASH.ondemandStall[lang]}
            </text>
          </g>

          <Box x={attnNX} y={MODEL_Y} w={106} h={LANE_H} label={FLASH.attn[lang]} sub="n" color={C.main} on />

          {/* 串行选块 + 串行 SSD 读取 */}
          <Box x={stallX} y={INDEX_Y} w={74} h={LANE_H} label={FLASH.select[lang]} color={C.index} on />
          <Box x={stallX + 80} y={IO_Y} w={128} h={LANE_H} label={FLASH.reads[lang]} color={C.io} on dashed />

          <path
            d={`M${stallX + 74} ${INDEX_Y + LANE_H / 2} H${stallX + 100} V${IO_Y - 3}`}
            fill="none"
            stroke="var(--series-4)"
            strokeWidth={1.5}
          />
          <polygon points={`${stallX + 100},${IO_Y} ${stallX + 96},${IO_Y - 6} ${stallX + 104},${IO_Y - 6}`} fill="var(--series-4)" />

          <path
            d={`M${stallX + stallW} ${IO_Y + LANE_H / 2} H${attnNX + 24} V${MODEL_Y + LANE_H + 4}`}
            fill="none"
            stroke="var(--series-8)"
            strokeWidth={1.5}
          />
          <polygon
            points={`${attnNX + 24},${MODEL_Y + LANE_H + 1} ${attnNX + 20},${MODEL_Y + LANE_H + 7} ${attnNX + 28},${MODEL_Y + LANE_H + 7}`}
            fill="var(--series-8)"
          />

          <text className="m4-warn" x={W - 14} y={200} textAnchor="end" style={{ fontSize: "10.5px" }}>
            {FLASH.ondemandNote[lang]}
          </text>
        </svg>
      </div>
      <div className="m4-step-desc">{FLASH.ondemandDesc[lang]}</div>
    </figure>
  );
}

export default function FlashKvViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("prefetch");
  return mode === "prefetch" ? (
    <FlashPrefetchSim lang={lang} onMode={setMode} />
  ) : (
    <FlashOndemandView lang={lang} onMode={setMode} />
  );
}
