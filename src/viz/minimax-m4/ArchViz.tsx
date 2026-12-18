import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { C, Stage, tone } from "./parts";
import { ARCH } from "./strings";
import "./styles.css";

/* 模型全貌:输入(文本 / ViT) → 68 层 [Index Branch · Main Branch → MoE] → draft model。
   每个模块内嵌关键规格标签;点击任意模块时,高亮与该模块相连的数据流箭头,并在下方展示详细说明。 */

type NodeId = keyof typeof ARCH.nodes;

const COLOR: Record<NodeId, string> = {
  text: C.muted,
  vit: C.vision,
  index: C.index,
  main: C.main,
  moe: C.moe,
  draft: "var(--series-5)",
};

function FlowArrow({ active = false, color, label }: { active?: boolean; color?: string; label?: string }) {
  const stroke = active ? (color ?? "var(--accent)") : "var(--muted)";
  return (
    <span className={`m4-arch-arrow${active ? " is-active" : ""}`} aria-hidden="true">
      {label && <small className="m4-arch-edge-lbl">{label}</small>}
      <svg width={20} height={12} viewBox="0 0 20 12">
        <line
          x1={1}
          y1={6}
          x2={13}
          y2={6}
          stroke={stroke}
          strokeWidth={active ? 2 : 1.5}
          className={active ? "m4-flow-line" : ""}
        />
        <polygon points="19,6 12,2.8 12,9.2" fill={stroke} />
      </svg>
    </span>
  );
}

export default function ArchViz({ lang = "zh" }: { lang?: Locale }) {
  const [active, setActive] = useState<NodeId>("main");

  const node = (id: NodeId) => (
    <button
      type="button"
      className="m4-node"
      style={tone(COLOR[id])}
      aria-pressed={active === id}
      onClick={() => setActive(id)}
    >
      <span className="m4-node-name">{ARCH.nodes[id].name[lang]}</span>
      <span className="m4-node-spec">{ARCH.nodes[id].spec[lang]}</span>
    </button>
  );

  return (
    <Stage title={ARCH.title[lang]} subtitle={ARCH.subtitle[lang]}>
      <div className="m4-stats">
        {ARCH.stats.map((stat) => (
          <span className="m4-stat" key={stat.value}>
            <b>{stat.value}</b>
            {stat.label[lang]}
          </span>
        ))}
      </div>
      <div className="m4-scroll">
        <div className="m4-arch">
          <div className="m4-arch-col">
            {node("text")}
            {node("vit")}
          </div>
          <FlowArrow active={active === "text" || active === "vit"} color={COLOR[active]} label="1D RoPE" />
          <div className="m4-arch-stack">
            <span className="m4-arch-stack-label">{ARCH.layers[lang]}</span>
            <span className={`m4-arch-lookahead${active === "index" ? " is-active" : ""}`}>
              {ARCH.lookaheadBadge[lang]}
            </span>
            {node("index")}
            <FlowArrow
              active={active === "index" || active === "main"}
              color={C.index}
              label="Top-128 IDs"
            />
            {node("main")}
            <FlowArrow active={active === "main" || active === "moe"} color={C.main} label="2,048 tok" />
            {node("moe")}
          </div>
          <FlowArrow active={active === "draft" || active === "moe"} color="var(--series-5)" label="stop-grad" />
          <div className="m4-arch-col">{node("draft")}</div>
        </div>
      </div>
      <div className="m4-step-desc" key={active}>
        {ARCH.nodes[active].detail[lang]}
      </div>
    </Stage>
  );
}
