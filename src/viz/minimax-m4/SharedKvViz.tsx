import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Seg, Stage } from "./parts";
import { SHARED } from "./strings";
import "./styles.css";

/* 一个缓存向量 c(256 维)怎么同时当 key 和 value:
   key 用全部 256 维(其中 64 维带 RoPE 旋转),value 只用不带旋转的 192 维。
   对照档:value 复用旋转后的 256 维,输出要再反向旋转一次(VO-RoPE)。
   每段连接箭头严格画在行间空隙里,并在空隙标出具体操作(+RoPE / 切片 / 量化舍入 / RoPE⁻¹),绝不穿过任何方块或文字。 */

const X0 = 148;
const PX = 2.2;
const ROT_W = 64 * PX;
const PLAIN_W = 192 * PX;
const BAR_H = 30;
const ROW_GAP = 64;
const W = 760;
const H = 18 + 4 * ROW_GAP + 14;

type Mode = "msa2" | "vo";

interface RowProps {
  y: number;
  name: string;
  left: { cls: string; text: string };
  right: { cls?: string; text: string };
}

function Row({ y, name, left, right }: RowProps) {
  return (
    <g className="m4-seg-bar">
      <text className="m4-lane" x={X0 - 12} y={y + BAR_H / 2 + 4} textAnchor="end">
        {name}
      </text>
      <rect className={left.cls} x={X0} y={y} width={ROT_W} height={BAR_H} rx={5} />
      <text x={X0 + ROT_W / 2} y={y + BAR_H / 2 + 4} textAnchor="middle">
        {left.text}
      </text>
      <rect className={right.cls ?? "m4-bar-plain"} x={X0 + ROT_W} y={y} width={PLAIN_W} height={BAR_H} rx={5} />
      <text x={X0 + ROT_W + PLAIN_W / 2} y={y + BAR_H / 2 + 4} textAnchor="middle">
        {right.text}
      </text>
    </g>
  );
}

function GapArrow({
  x,
  y1,
  y2,
  color,
  label,
  warn = false,
  muted = false,
}: {
  x: number;
  y1: number;
  y2: number;
  color: string;
  label?: string;
  warn?: boolean;
  muted?: boolean;
}) {
  return (
    <g style={{ opacity: muted ? 0.28 : 1 }}>
      <line x1={x} y1={y1} x2={x} y2={y2 - 5} stroke={color} strokeWidth={1.4} strokeDasharray={muted ? "3 2" : undefined} />
      <polygon points={`${x},${y2} ${x - 3.5},${y2 - 6} ${x + 3.5},${y2 - 6}`} fill={color} />
      {label && (
        <text
          x={x + 8}
          y={(y1 + y2) / 2 + 3.5}
          className={warn ? "m4-warn" : "m4-muted"}
          style={{ fontSize: "9.5px" }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

export default function SharedKvViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("msa2");
  const y = (row: number) => 18 + row * ROW_GAP;
  const isMsa2 = mode === "msa2";
  const rotMidX = X0 + ROT_W / 2;
  const plainMidX = X0 + ROT_W + PLAIN_W / 2;

  return (
    <Stage title={SHARED.title[lang]} subtitle={SHARED.subtitle[lang]}>
      <div className="m4-controls">
        <Seg
          label={SHARED.modeLabel[lang]}
          value={mode}
          onChange={setMode}
          options={[
            { value: "msa2", label: SHARED.msa2[lang] },
            { value: "vo", label: SHARED.vo[lang] },
          ]}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={SHARED.title[lang]}>
          {/* Row 0 → Row 1 间隙箭头(严格不穿方块) */}
          <GapArrow x={rotMidX} y1={y(0) + BAR_H + 2} y2={y(1) - 2} color="var(--series-2)" label={SHARED.opRope[lang]} />
          <GapArrow x={plainMidX} y1={y(0) + BAR_H + 2} y2={y(1) - 2} color="var(--series-1)" label={SHARED.opDirect[lang]} />

          {/* Row 1 → Row 2 间隙箭头 */}
          <GapArrow
            x={rotMidX}
            y1={y(1) + BAR_H + 2}
            y2={y(2) - 2}
            color={isMsa2 ? "var(--muted)" : "var(--series-8)"}
            label={isMsa2 ? SHARED.opSkip[lang] : SHARED.opQuant[lang]}
            warn={!isMsa2}
            muted={isMsa2}
          />
          <GapArrow x={plainMidX} y1={y(1) + BAR_H + 2} y2={y(2) - 2} color="var(--series-1)" label={SHARED.opSlice[lang]} />

          {/* Row 2 → Row 3 间隙箭头 */}
          <GapArrow
            x={rotMidX}
            y1={y(2) + BAR_H + 2}
            y2={y(3) - 2}
            color={isMsa2 ? "var(--muted)" : "var(--series-8)"}
            label={isMsa2 ? undefined : SHARED.opInv[lang]}
            warn={!isMsa2}
            muted={isMsa2}
          />
          <GapArrow
            x={plainMidX}
            y1={y(2) + BAR_H + 2}
            y2={y(3) - 2}
            color={isMsa2 ? "var(--series-3)" : "var(--series-1)"}
            label={SHARED.opAttn[lang]}
          />

          <Row
            y={y(0)}
            name={SHARED.cached[lang]}
            left={{ cls: "m4-bar-rot", text: SHARED.rotary[lang] }}
            right={{ text: SHARED.plain[lang] }}
          />
          <Row
            y={y(1)}
            name={SHARED.key[lang]}
            left={{ cls: "m4-bar-rot", text: SHARED.rotated[lang] }}
            right={{ text: SHARED.plain[lang] }}
          />
          <Row
            y={y(2)}
            name={SHARED.value[lang]}
            left={isMsa2 ? { cls: "m4-bar-none", text: SHARED.unused[lang] } : { cls: "m4-bar-rot", text: SHARED.rotated[lang] }}
            right={{ text: SHARED.plain[lang] }}
          />
          <Row
            y={y(3)}
            name={SHARED.output[lang]}
            left={isMsa2 ? { cls: "m4-bar-none", text: SHARED.unused[lang] } : { cls: "m4-bar-warn", text: SHARED.inverse[lang] }}
            right={isMsa2 ? { cls: "m4-bar-good", text: SHARED.cleanOut[lang] } : { text: SHARED.plain[lang] }}
          />
          <text className={isMsa2 ? "m4-good" : "m4-warn"} x={X0} y={y(3) + BAR_H + 22}>
            {isMsa2 ? SHARED.noInverse[lang] : SHARED.rounding[lang]}
          </text>
        </svg>
      </div>
    </Stage>
  );
}
