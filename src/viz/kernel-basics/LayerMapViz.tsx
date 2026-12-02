import { useId, useState } from "react";
import Legend from "../../components/core/Legend";
import type { Locale } from "../../lib/i18n";
import { GROUP_COLOR, LAYER, LAYER_OPS, type GroupId, type LayerOp } from "./strings";
import "./styles.css";

const GROUPS: GroupId[] = ["gemm", "layernorm", "attention", "activation", "elementwise", "sampling"];

/* 结构图的坐标都是 viewBox(880×392)里的字面量。
   左侧 x = STREAM 的竖线是残差主线;两个块各自从主线分出去,算完再回到主线上的 ⊕。 */
const STREAM = 60;
const BOX_H = 32;
const RETURN_X = 845;
const BOXES: Record<string, { x: number; y: number; w: number }> = {
  norm1: { x: 110, y: 92, w: 126 }, qkv: { x: 256, y: 92, w: 126 }, rope: { x: 402, y: 92, w: 126 },
  attn: { x: 548, y: 92, w: 126 }, oproj: { x: 694, y: 92, w: 126 },
  norm2: { x: 110, y: 206, w: 126 }, gateup: { x: 256, y: 206, w: 126 }, act: { x: 402, y: 206, w: 126 },
  down: { x: 548, y: 206, w: 126 },
  head: { x: 110, y: 330, w: 150 }, softmax: { x: 280, y: 330, w: 150 }, sample: { x: 450, y: 330, w: 150 },
};
/** 残差相加画成主线上的 ⊕,值是圆心的 y */
const ADDS: Record<string, number> = { add1: 166, add2: 280 };
const ROW_LABEL_Y = [84, 198, 322];

type Direction = "down" | "left" | "right" | "up";
function Head({ x, y, dir }: { x: number; y: number; dir: Direction }) {
  const points = {
    down: `${x},${y} ${x - 5},${y - 8} ${x + 5},${y - 8}`,
    up: `${x},${y} ${x - 5},${y + 8} ${x + 5},${y + 8}`,
    left: `${x},${y} ${x + 8},${y - 5} ${x + 8},${y + 5}`,
    right: `${x},${y} ${x - 8},${y - 5} ${x - 8},${y + 5}`,
  }[dir];
  return <polygon points={points} />;
}

function Inspector({ op, lang, id }: { op: LayerOp; lang: Locale; id: string }) {
  return (
    <dl id={id} className="kb-inspector" style={{ borderColor: GROUP_COLOR[op.group] }}>
      <div>
        <dt>{LAYER.formula[lang]}</dt>
        <dd className="kb-mono">{op.formula[lang]}</dd>
      </div>
      <div>
        <dt>{LAYER.shape[lang]}</dt>
        <dd className="kb-mono">{op.shape[lang]}</dd>
      </div>
      <div>
        <dt>{LAYER.group[lang]}</dt>
        <dd className="kb-mono kb-nowrap">sglang.kernels.ops.{op.group}</dd>
      </div>
    </dl>
  );
}

export default function LayerMapViz({ lang = "zh" }: { lang?: Locale }) {
  const [selectedId, setSelectedId] = useState("norm1");
  const panelId = useId();
  const selected = LAYER_OPS.flat().find((op) => op.id === selectedId) ?? LAYER_OPS[0][0];

  const node = (op: LayerOp, shape: React.ReactNode, label: React.ReactNode) => (
    <g
      key={op.id}
      className="kb-node"
      style={{ "--kb-color": GROUP_COLOR[op.group] } as React.CSSProperties}
      role="button"
      tabIndex={0}
      aria-label={op.label[lang]}
      aria-pressed={op.id === selectedId}
      aria-controls={panelId}
      onClick={() => setSelectedId(op.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setSelectedId(op.id);
        }
      }}
    >
      {shape}
      {label}
    </g>
  );

  return (
    <figure className="viz-stage kb-viz" aria-label={LAYER.title[lang]}>
      <div className="viz-head">
        <span className="viz-title">{LAYER.title[lang]}</span>
        <span className="viz-subtitle">{LAYER.note[lang]}</span>
      </div>

      <div className="kb-scroll">
        <svg className="kb-arch" viewBox="0 0 880 392" role="group" aria-label={LAYER.title[lang]}>
          <rect x={18} y={30} width={846} height={280} rx={12} className="kb-arch-frame" />
          <text x={852} y={300} textAnchor="end" className="kb-arch-muted">{LAYER.frame[lang]}</text>
          <text x={STREAM + 12} y={20} className="kb-arch-muted">{LAYER.input[lang]}</text>
          {LAYER.rows.map((row, index) => (
            <text key={row.en} x={110} y={ROW_LABEL_Y[index]} className="kb-arch-muted">{row[lang]}</text>
          ))}

          {/* 残差主线:输入 → ⊕ → ⊕ → 最后一层之后 */}
          <g className="kb-arch-stream">
            <path d={`M${STREAM} 6 V${ADDS.add1 - 20}`} />
            <Head x={STREAM} y={ADDS.add1 - 12} dir="down" />
            <path d={`M${STREAM} ${ADDS.add1 + 12} V${ADDS.add2 - 20}`} />
            <Head x={STREAM} y={ADDS.add2 - 12} dir="down" />
            <path d={`M${STREAM} ${ADDS.add2 + 12} V346 H102`} />
            <Head x={110} y={346} dir="right" />
            <circle cx={STREAM} cy={108} r={3.5} />
            <circle cx={STREAM} cy={222} r={3.5} />
          </g>

          {/* 两个块:从主线分出去,算完回到 ⊕ */}
          <g className="kb-arch-wire">
            {[{ from: 108, last: "oproj", add: ADDS.add1 }, { from: 222, last: "down", add: ADDS.add2 }].map((block) => (
              <g key={block.last}>
                <path d={`M${STREAM} ${block.from} H102`} />
                <Head x={110} y={block.from} dir="right" />
                <path d={`M${BOXES[block.last].x + BOXES[block.last].w} ${block.from} H${RETURN_X} V${block.add} H${STREAM + 20}`} />
                <Head x={STREAM + 12} y={block.add} dir="left" />
              </g>
            ))}
            {LAYER_OPS.map((row) => row.filter((op) => op.id in BOXES).slice(1).map((op, index) => {
              const previous = BOXES[row.filter((item) => item.id in BOXES)[index].id];
              const box = BOXES[op.id];
              const y = box.y + BOX_H / 2;
              return <g key={op.id}>
                <path d={`M${previous.x + previous.w} ${y} H${box.x - 8}`} />
                <Head x={box.x} y={y} dir="right" />
              </g>;
            }))}
            <path d="M600 346 H632" />
            <Head x={640} y={346} dir="right" />
            <path d="M611 74 V84" />
            <Head x={611} y={66} dir="up" />
            <Head x={611} y={92} dir="down" />
          </g>
          <rect x={556} y={40} width={110} height={26} rx={6} className="kb-arch-store" />
          <text x={611} y={57} textAnchor="middle">{LAYER.kvCache[lang]}</text>
          <text x={648} y={350}>{LAYER.nextToken[lang]}</text>

          {LAYER_OPS.flat().map((op) => {
            if (op.id in ADDS) {
              const cy = ADDS[op.id];
              return node(op, <circle cx={STREAM} cy={cy} r={12} />,
                <text x={STREAM} y={cy + 5} textAnchor="middle" className="kb-arch-plus">+</text>);
            }
            const box = BOXES[op.id];
            return node(op, <rect x={box.x} y={box.y} width={box.w} height={BOX_H} rx={8} />,
              <text x={box.x + box.w / 2} y={box.y + 21} textAnchor="middle">{op.label[lang]}</text>);
          })}
        </svg>
      </div>

      <Inspector op={selected} lang={lang} id={panelId} />

      <div className="viz-footer">
        <Legend items={GROUPS.map((group) => ({ label: group, swatch: { background: GROUP_COLOR[group] } }))} />
      </div>
    </figure>
  );
}
