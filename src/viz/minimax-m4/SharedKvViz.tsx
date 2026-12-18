import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Seg, Stage } from "./parts";
import { SHARED } from "./strings";
import "./styles.css";

/* 一个缓存向量 c(256 维)怎么同时当 key 和 value:
   key 用全部 256 维(其中 64 维带 RoPE 旋转),value 只用不带旋转的 192 维。
   对照档:value 复用旋转后的 256 维,输出要再反向旋转一次(DeepSeek-V4 的 VO-RoPE 做法)。
   固定 4 行高度,切换模式时不跳动,Before / After 对照更直接。 */

const X0 = 152;
const PX = 2.2;
const ROT_W = 64 * PX;
const PLAIN_W = 192 * PX;
const BAR_H = 28;
const ROW_GAP = 54;
const W = 760;
const H = 20 + 4 * ROW_GAP + 18;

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

export default function SharedKvViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("msa2");
  const y = (row: number) => 20 + row * ROW_GAP;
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
          {/* 垂直切片引导线:展示 64 维 RoPE 与 192 维非旋转段如何流向 Key / Value / Output */}
          <line className="m4-slice-guide" x1={rotMidX} y1={y(0) + BAR_H} x2={rotMidX} y2={y(1)} />
          <line
            className={`m4-slice-guide${isMsa2 ? "" : " is-warn m4-flow-line"}`}
            x1={rotMidX}
            y1={y(1) + BAR_H}
            x2={rotMidX}
            y2={y(3)}
            style={{ opacity: isMsa2 ? 0.22 : 0.85 }}
          />
          <line className="m4-slice-guide is-main m4-flow-line" x1={plainMidX} y1={y(0) + BAR_H} x2={plainMidX} y2={y(3)} />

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
          <text className={isMsa2 ? "m4-good" : "m4-warn"} x={X0} y={y(3) + BAR_H + 20}>
            {isMsa2 ? SHARED.noInverse[lang] : SHARED.rounding[lang]}
          </text>
        </svg>
      </div>
    </Stage>
  );
}
