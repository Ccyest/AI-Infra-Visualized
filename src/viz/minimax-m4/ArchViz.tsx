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
  const arrow = (
    <span className="m4-arch-arrow" aria-hidden="true">
      →
    </span>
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
        {arrow}
        <div className="m4-arch-stack">
          <span className="m4-arch-stack-label">{ARCH.layers[lang]}</span>
          {node("index")}
          {node("main")}
          {arrow}
          {node("moe")}
        </div>
        {arrow}
        <div className="m4-arch-col">{node("draft")}</div>
      </div>
      <div className="m4-step-desc">{ARCH.nodes[active].detail[lang]}</div>
    </Stage>
  );
}
