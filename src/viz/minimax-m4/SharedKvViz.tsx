import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Seg, Stage } from "./parts";
import { SHARED } from "./strings";
import "./styles.css";

/* 一个缓存向量 c(256 维)怎么同时当 key 和 value:
   key 用全部 256 维(其中 64 维带 RoPE 旋转),value 只用不带旋转的 192 维。
   对照档:value 复用旋转后的 256 维,输出要再反向旋转一次(DeepSeek-V4 的 VO-RoPE 做法)。 */

const X0 = 150;
const PX = 2.2;
const ROT_W = 64 * PX;
const PLAIN_W = 192 * PX;
const BAR_H = 28;
const ROW_GAP = 54;
const W = 760;

type Mode = "msa2" | "vo";

function Row({ y, name, left, right }: { y: number; name: string; left: { cls: string; text: string }; right: string }) {
  return (
    <g className="m4-seg-bar">
      <text className="m4-lane" x={X0 - 12} y={y + BAR_H / 2 + 4} textAnchor="end">
        {name}
      </text>
      <rect className={left.cls} x={X0} y={y} width={ROT_W} height={BAR_H} rx={5} />
      <text x={X0 + ROT_W / 2} y={y + BAR_H / 2 + 4} textAnchor="middle">
        {left.text}
      </text>
      <rect className="m4-bar-plain" x={X0 + ROT_W} y={y} width={PLAIN_W} height={BAR_H} rx={5} />
      <text x={X0 + ROT_W + PLAIN_W / 2} y={y + BAR_H / 2 + 4} textAnchor="middle">
        {right}
      </text>
    </g>
  );
}

export default function SharedKvViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("msa2");
  const rows = mode === "msa2" ? 3 : 4;
  const height = 20 + rows * ROW_GAP + 14;
  const y = (row: number) => 20 + row * ROW_GAP;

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
        <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={SHARED.title[lang]}>
          <Row
            y={y(0)}
            name={SHARED.cached[lang]}
            left={{ cls: "m4-bar-rot", text: SHARED.rotary[lang] }}
            right={SHARED.plain[lang]}
          />
          <Row
            y={y(1)}
            name={SHARED.key[lang]}
            left={{ cls: "m4-bar-rot", text: SHARED.rotated[lang] }}
            right={SHARED.plain[lang]}
          />
          {mode === "msa2" ? (
            <>
              <Row
                y={y(2)}
                name={SHARED.value[lang]}
                left={{ cls: "m4-bar-none", text: SHARED.unused[lang] }}
                right={SHARED.plain[lang]}
              />
              <text className="m4-good" x={X0} y={y(2) + BAR_H + 18}>
                {SHARED.noInverse[lang]}
              </text>
            </>
          ) : (
            <>
              <Row
                y={y(2)}
                name={SHARED.value[lang]}
                left={{ cls: "m4-bar-rot", text: SHARED.rotated[lang] }}
                right={SHARED.plain[lang]}
              />
              <Row
                y={y(3)}
                name={SHARED.output[lang]}
                left={{ cls: "m4-bar-warn", text: SHARED.inverse[lang] }}
                right={SHARED.plain[lang]}
              />
              <text className="m4-warn" x={X0} y={y(3) + BAR_H + 18}>
                {SHARED.rounding[lang]}
              </text>
            </>
          )}
        </svg>
      </div>
    </Stage>
  );
}
