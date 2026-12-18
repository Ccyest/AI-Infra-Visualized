import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { C, Stage, tone } from "./parts";
import { ARCH } from "./strings";
import "./styles.css";

/* 模型全貌:输入(文本 / ViT) → 68 层 [Index Branch · Main Branch → MoE] → draft model。
   点击模块,下方显示 report 给出的参数。 */

type NodeId = keyof typeof ARCH.nodes;

const COLOR: Record<NodeId, string> = {
  text: C.muted,
  vit: C.vision,
  index: C.index,
  main: C.main,
  moe: C.moe,
  draft: "var(--series-5)",
};

function FlowArrow({ accent = false }: { accent?: boolean }) {
  return (
    <span className="m4-arch-arrow" aria-hidden="true">
      <svg width={26} height={14} viewBox="0 0 26 14">
        <line
          x1={2}
          y1={7}
          x2={19}
          y2={7}
          stroke={accent ? "var(--series-2)" : "var(--muted)"}
          strokeWidth={1.6}
          className="m4-flow-line"
        />
        <polygon points="24,7 17,3.5 17,10.5" fill={accent ? "var(--series-2)" : "var(--muted)"} />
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
      {ARCH.nodes[id].name[lang]}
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
      <div className="m4-arch">
        <div className="m4-arch-col">
          {node("text")}
          {node("vit")}
        </div>
        <FlowArrow />
        <div className="m4-arch-stack">
          <span className="m4-arch-stack-label">{ARCH.layers[lang]}</span>
          <span className="m4-arch-lookahead">{ARCH.lookaheadBadge[lang]}</span>
          {node("index")}
          <FlowArrow accent />
          {node("main")}
          <FlowArrow />
          {node("moe")}
        </div>
        <FlowArrow />
        <div className="m4-arch-col">{node("draft")}</div>
      </div>
      <div className="m4-step-desc" key={active}>
        {ARCH.nodes[active].detail[lang]}
      </div>
    </Stage>
  );
}
