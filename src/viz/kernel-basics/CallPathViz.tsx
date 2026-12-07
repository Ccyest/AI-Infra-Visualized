import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { FLOW } from "./strings";
import "./styles.css";

/* 一次 norm(x, residual) 调用从 Python 到 GPU 的路径。坐标是 viewBox(880×320)里的字面量;
   上半是 CPU(Python 进程),下半是 GPU。每一步点亮的节点由 t 决定。 */
type NodeId = keyof typeof FLOW.nodes;
const NODES: Record<NodeId, { x: number; y: number; w: number; mono?: boolean; alt?: boolean }> = {
  model: { x: 40, y: 64, w: 150, mono: true },
  pick: { x: 226, y: 64, w: 130, mono: true },
  rules: { x: 28, y: 132, w: 178, alt: true },
  compile: { x: 420, y: 64, w: 180 },
  launch: { x: 658, y: 64, w: 180 },
  torch: { x: 420, y: 132, w: 180, alt: true },
  threads: { x: 658, y: 238, w: 180 },
  memory: { x: 420, y: 238, w: 180 },
};
const NODE_H = 46;
const ACTIVE: NodeId[][] = [["model"], ["pick", "rules"], ["compile"], ["launch"], ["threads", "memory"], ["memory", "model"]];
const TOTAL = ACTIVE.length - 1;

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

export default function CallPathViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.6);
  const { t } = player;
  const active = ACTIVE[t];

  return (
    <VizStage title={FLOW.title[lang]} subtitle={FLOW.note[lang]} player={player} lang={lang} className="kb-viz">
      <div className="kb-scroll">
        <svg className="kb-arch kb-flow" viewBox="0 0 880 320" role="img" aria-label={FLOW.title[lang]}>
          <rect x={14} y={22} width={852} height={170} rx={12} className="kb-flow-lane" />
          <text x={28} y={44} className="kb-arch-muted">{FLOW.cpu[lang]}</text>
          <rect x={14} y={204} width={852} height={100} rx={12} className="kb-flow-lane" />
          <text x={28} y={226} className="kb-arch-muted">{FLOW.gpu[lang]}</text>

          <rect x={640} y={32} width={216} height={88} rx={10} className="kb-arch-frame" />
          <text x={748} y={50} textAnchor="middle" className="kb-arch-muted">{FLOW.graph[lang]}</text>

          <g className="kb-arch-wire">
            <path d="M190 87 H218" /><Head x={226} y={87} dir="right" />
            <path d="M356 87 H412" /><Head x={420} y={87} dir="right" />
            <path d="M206 154 H262 V118" /><Head x={262} y={110} dir="up" />
            <path d="M322 110 V154 H412" /><Head x={420} y={154} dir="right" />
            <path d="M600 87 H650" /><Head x={658} y={87} dir="right" />
            <path d="M600 154 H700 V118" /><Head x={700} y={110} dir="up" />
            <path d="M790 110 V230" /><Head x={790} y={238} dir="down" />
            <path d="M616 261 H642" /><Head x={658} y={261} dir="right" /><Head x={600} y={261} dir="left" />
          </g>
          <text x={388} y={79} textAnchor="middle" className="kb-arch-muted">{FLOW.yes[lang]}</text>
          <text x={368} y={147} textAnchor="middle" className="kb-arch-muted">{FLOW.no[lang]}</text>

          {(Object.keys(NODES) as NodeId[]).map((id) => {
            const node = NODES[id];
            const state = `${active.includes(id) ? " is-active" : ""}${node.alt ? " is-alt" : ""}`;
            return (
              <g key={id} className={`kb-flow-node${state}`}>
                <rect x={node.x} y={node.y} width={node.w} height={NODE_H} rx={8} />
                <text x={node.x + node.w / 2} y={node.y + 19} textAnchor="middle" className="kb-flow-name">{FLOW.nodes[id].name[lang]}</text>
                <text x={node.x + node.w / 2} y={node.y + 36} textAnchor="middle" className={`kb-arch-muted${node.mono ? " kb-flow-mono" : ""}`}>
                  {FLOW.nodes[id].detail[lang]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="kb-step-desc">{FLOW.steps[t][lang]}</div>
    </VizStage>
  );
}
