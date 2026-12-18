import { useState } from "react";
import Legend from "../../components/core/Legend";
import type { Locale } from "../../lib/i18n";
import { Stage } from "./parts";
import { KERNEL } from "./strings";
import "./styles.css";

/* report Figure 6:各家 sparse attention kernel 的相对吞吐(MSA = 1×)。
   数值按原图柱顶标注逐个录入。支持悬停/点击单一方法高亮对比四组指标,底部实时汇总选中方法的四组倍数。 */

const METHODS = [
  { name: "QSA", color: "var(--series-4)" },
  { name: "GLM DSA", color: "var(--series-3)" },
  { name: "DeepSeek-V4-Pro CSA", color: "var(--series-7)" },
  { name: "MSA", color: "var(--muted)" },
  { name: "MSA2", color: "var(--series-1)" },
] as const;

const GROUPS = [
  { key: "forward", values: [0.23, 2.32, 3.57, 1, 3.98] },
  { key: "backward", values: [0.09, 0.83, 0.96, 1, 1.54] },
  { key: "prefill", values: [0.96, 2.41, 3.26, 1, 4.48] },
  { key: "decode", values: [0.7, 3.88, 6.3, 1, 8.0] },
] as const;

const PLOT = { width: 760, height: 312, left: 42, right: 12, top: 40, bottom: 32 };
const Y_MAX = 8.6;
const Y_TICKS = [0, 2, 4, 6, 8];
const GROUP_W = (PLOT.width - PLOT.left - PLOT.right) / GROUPS.length;
const BAR_W = 24;
const BAR_GAP = 7;
const BARS_W = METHODS.length * BAR_W + (METHODS.length - 1) * BAR_GAP;

const y = (value: number) => PLOT.top + (1 - value / Y_MAX) * (PLOT.height - PLOT.top - PLOT.bottom);
const groupX = (group: number) => PLOT.left + group * GROUP_W;

export default function KernelBenchViz({ lang = "zh" }: { lang?: Locale }) {
  const [focus, setFocus] = useState<string | null>(null);

  const toggleFocus = (name: string) => setFocus((prev) => (prev === name ? null : name));
  const activeMethod = focus ?? "MSA2";
  const mIdx = METHODS.findIndex((m) => m.name === activeMethod);

  return (
    <Stage
      title={KERNEL.title[lang]}
      subtitle={KERNEL.subtitle[lang]}
      footer={<Legend items={METHODS.map((method) => ({ label: method.name, swatch: { background: method.color } }))} />}
    >
      <div className="m4-chart" style={{ maxWidth: 780, margin: "0 auto" }}>
        <svg viewBox={`0 0 ${PLOT.width} ${PLOT.height}`} role="img" aria-label={KERNEL.title[lang]} onMouseLeave={() => setFocus(null)}>
          <g className="m4-axes">
            {Y_TICKS.map((tick) => (
              <g key={tick}>
                <line x1={PLOT.left} x2={PLOT.width - PLOT.right} y1={y(tick)} y2={y(tick)} />
                <text x={PLOT.left - 8} y={y(tick) + 4} textAnchor="end">
                  {tick}×
                </text>
              </g>
            ))}
            <line className="m4-ref" x1={PLOT.left} x2={PLOT.width - PLOT.right} y1={y(1)} y2={y(1)} />
            <line x1={groupX(2)} x2={groupX(2)} y1={12} y2={PLOT.height - 8} />
            <text x={groupX(1)} y={18} textAnchor="middle">
              {KERNEL.training[lang]}
            </text>
            <text x={groupX(3)} y={18} textAnchor="middle">
              {KERNEL.inference[lang]}
            </text>
            {GROUPS.map((group, g) => (
              <text key={group.key} x={groupX(g) + GROUP_W / 2} y={PLOT.height - 10} textAnchor="middle">
                {KERNEL[group.key][lang]}
              </text>
            ))}
          </g>
          {GROUPS.map((group, g) =>
            group.values.map((value, m) => {
              const method = METHODS[m];
              if (!method) return null;
              const x = groupX(g) + (GROUP_W - BARS_W) / 2 + m * (BAR_W + BAR_GAP);
              const hero = method.name === "MSA2";
              const dimmed = focus !== null && focus !== method.name;
              return (
                <g
                  key={`${group.key}-${method.name}`}
                  className={`m4-bar-group${dimmed ? " is-dim" : ""}`}
                  onMouseEnter={() => setFocus(method.name)}
                  onClick={() => toggleFocus(method.name)}
                >
                  <rect x={x} y={y(value)} width={BAR_W} height={y(0) - y(value)} rx={3} fill={method.color}>
                    <title>{`${method.name} · ${KERNEL[group.key][lang]}: ${value}×`}</title>
                  </rect>
                  <text className={`m4-bar-label${hero ? " is-hero" : ""}`} x={x + BAR_W / 2} y={y(value) - 4} textAnchor="middle">
                    {value === 1 ? "1×" : `${value.toFixed(2)}×`}
                  </text>
                </g>
              );
            }),
          )}
        </svg>
      </div>
      {mIdx >= 0 && (
        <div className="m4-readout">
          <span>
            <b>{activeMethod}</b> {KERNEL.vsMsa[lang]}:
          </span>
          {GROUPS.map((g) => {
            const v = g.values[mIdx] ?? 1;
            return (
              <span key={g.key}>
                {KERNEL[g.key][lang]} <b>{v === 1 ? "1×" : `${v.toFixed(2)}×`}</b>
              </span>
            );
          })}
        </div>
      )}
    </Stage>
  );
}
