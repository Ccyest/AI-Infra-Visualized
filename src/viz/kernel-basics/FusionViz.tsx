import { useId, useState } from "react";
import type { Locale } from "../../lib/i18n";
import { FUSION } from "./strings";
import "./styles.css";

type Mode = "separate" | "fused";

interface Flow { kind: "read" | "write"; from: [number, number]; to: [number, number] }
interface Kernel { name: string; x: number; width: number; note?: boolean }

/* HBM 上 4 个 tensor 槽位(x、residual、x + residual、norm 结果),下方是 kernel。
   坐标是 SVG viewBox 里的字面量。 */
const SLOT_Y = 34;
const SLOT_H = 38;
const KERNEL_Y = 186;
const KERNEL_H = 54;
const SLOTS = [40, 190, 340, 490];
const SLOT_W = 110;

const SCENES: Record<Mode, { kernels: Kernel[]; flows: Flow[]; launches: number; reads: number; writes: number }> = {
  separate: {
    kernels: [
      { name: "add", x: 110, width: 190 },
      { name: "rmsnorm", x: 340, width: 190 },
    ],
    flows: [
      { kind: "read", from: [95, 72], to: [170, 186] },
      { kind: "read", from: [245, 72], to: [220, 186] },
      { kind: "write", from: [270, 186], to: [375, 72] },
      { kind: "read", from: [415, 72], to: [415, 186] },
      { kind: "write", from: [480, 186], to: [545, 72] },
    ],
    launches: 2, reads: 3, writes: 2,
  },
  fused: {
    kernels: [{ name: "fused_add_rmsnorm", x: 150, width: 340, note: true }],
    flows: [
      { kind: "read", from: [95, 72], to: [200, 186] },
      { kind: "read", from: [245, 72], to: [265, 186] },
      { kind: "write", from: [370, 186], to: [395, 72] },
      { kind: "write", from: [440, 186], to: [545, 72] },
    ],
    launches: 1, reads: 2, writes: 2,
  },
};

export default function FusionViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("separate");
  const markerId = useId().replace(/:/g, "");
  const scene = SCENES[mode];
  const slotLabels = ["x", "residual", FUSION.sum[lang], FUSION.out[lang]];
  /* fused 模式下 x + residual 仍要写回 residual 流,所以 4 个槽位都保留 */
  return (
    <figure className="viz-stage kb-viz" aria-label={FUSION.title[lang]}>
      <div className="viz-head">
        <span className="viz-title">{FUSION.title[lang]}</span>
        <span className="viz-subtitle">{FUSION.note[lang]}</span>
        <span className="viz-head-extra kb-switch" role="group" aria-label={FUSION.mode[lang]}>
          {(["separate", "fused"] as const).map((value) => (
            <button key={value} type="button" className="viz-btn" aria-pressed={mode === value} onClick={() => setMode(value)}>
              {FUSION[value][lang]}
            </button>
          ))}
        </span>
      </div>

      <div className="kb-scroll">
        <svg className="kb-fusion" viewBox="0 0 640 262" role="img" aria-label={FUSION.title[lang]}>
          <defs>
            {(["read", "write"] as const).map((kind) => (
              <marker key={kind} id={`${markerId}-${kind}`} viewBox="0 0 10 10" refX="8" refY="5"
                markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 10 5 0 10Z" className={`kb-head-${kind}`} />
              </marker>
            ))}
          </defs>
          <rect x="20" y="8" width="600" height="76" rx="10" className="kb-hbm" />
          <text x="32" y="26" className="kb-svg-label">{FUSION.hbm[lang]}</text>
          {SLOTS.map((x, index) => (
            <g key={x}>
              <rect x={x} y={SLOT_Y} width={SLOT_W} height={SLOT_H} rx="6" className="kb-slot" />
              <text x={x + SLOT_W / 2} y={SLOT_Y + 24} textAnchor="middle">{slotLabels[index]}</text>
            </g>
          ))}
          {scene.flows.map((flow, index) => (
            <line key={`${mode}-${index}`} x1={flow.from[0]} y1={flow.from[1]} x2={flow.to[0]} y2={flow.to[1]}
              className={`kb-flow kb-flow-${flow.kind}`} markerEnd={`url(#${markerId}-${flow.kind})`} />
          ))}
          {scene.kernels.map((kernel) => (
            <g key={kernel.name}>
              <rect x={kernel.x} y={KERNEL_Y} width={kernel.width} height={KERNEL_H} rx="8" className="kb-kernel" />
              <text x={kernel.x + kernel.width / 2} y={KERNEL_Y + (kernel.note ? 23 : 32)} textAnchor="middle" className="kb-kernel-name">
                {kernel.name}
              </text>
              {kernel.note && (
                <text x={kernel.x + kernel.width / 2} y={KERNEL_Y + 42} textAnchor="middle" className="kb-svg-label">
                  {FUSION.inRegisters[lang]}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="viz-footer">
        <div className="viz-stats">
          <span className="viz-stat">{FUSION.launches[lang]} <b>{scene.launches}</b></span>
          <span className="viz-stat">{FUSION.reads[lang]} <b>{scene.reads}</b></span>
          <span className="viz-stat">{FUSION.writes[lang]} <b>{scene.writes}</b></span>
        </div>
      </div>
    </figure>
  );
}
