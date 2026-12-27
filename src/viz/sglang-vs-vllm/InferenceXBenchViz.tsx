import { useEffect, useState } from "react";
import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import {
  HW_LABELS,
  INFERENCEX_DATA,
  type BenchPoint,
  type HardwareKey,
  type WorkloadKey,
} from "./inferencexData";
import { BENCH, WORKLOAD_META } from "./strings";
import "./styles.css";

const WORKLOAD_ORDER: WorkloadKey[] = [
  "dsv41_agentx",
  "dsv4_8k1k",
  "dsv4_agentx",
  "kimi_k31_agentx",
  "minimax_m31_agentx",
  "qwen35_agentx",
];

function fmtNum(n: number): string {
  if (n >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function getCaveat(
  sp: BenchPoint | null,
  vp: BenchPoint | null,
  lang: Locale,
): string | null {
  if (!sp || !vp) {
    return lang === "zh"
      ? "单侧覆盖：当前 InferenceX 数据库中该模型在此硬件上仅有一方公开提交记录。"
      : "Single-engine coverage: only one engine currently has public InferenceX submissions on this model + hardware slice.";
  }
  const notes: string[] = [];
  if (sp.spec !== vp.spec || sp.draft !== vp.draft) {
    notes.push(
      lang === "zh"
        ? `投机解码器不同（SGLang: ${sp.spec}/${sp.draft} vs. vLLM: ${vp.spec}/${vp.draft}），反映「引擎 + drafter 组合」而非纯引擎底座差异`
        : `Non-identical speculative drafter (SGLang: ${sp.spec}/${sp.draft} vs. vLLM: ${vp.spec}/${vp.draft}); reflects full stack + drafter rather than isolated runtime`,
    );
  }
  if (sp.disagg !== vp.disagg) {
    notes.push(
      lang === "zh"
        ? `部署拓扑不同（SGLang: ${sp.disagg ? `${sp.chips} 卡 PD 分离` : `${sp.chips} 卡聚合`} vs. vLLM: ${vp.disagg ? `${vp.chips} 卡 PD 分离` : `${vp.chips} 卡聚合`}）`
        : `Topology mismatch (SGLang: ${sp.disagg ? `${sp.chips}-chip PD-disagg` : `${sp.chips}-chip agg`} vs. vLLM: ${vp.disagg ? `${vp.chips}-chip PD-disagg` : `${vp.chips}-chip agg`})`,
    );
  } else if (sp.chips > 0 && vp.chips > 0 && Math.max(sp.chips, vp.chips) / Math.min(sp.chips, vp.chips) >= 2) {
    notes.push(
      lang === "zh"
        ? `物理卡数规模不同（SGLang ${sp.chips} 卡 vs. vLLM ${vp.chips} 卡），大规模 EP/DP 在高并发段具备更高分组效率`
        : `Scale difference (SGLang ${sp.chips} chips vs. vLLM ${vp.chips} chips); larger EP/DP pools raise per-GPU throughput at high concurrency`,
    );
  }
  if (sp.off !== vp.off) {
    notes.push(
      lang === "zh"
        ? `KV Offload 开关不同（SGLang: ${sp.off} vs. vLLM: ${vp.off}）`
        : `KV offload mismatch (SGLang: ${sp.off} vs. vLLM: ${vp.off})`,
    );
  }
  return notes.length > 0 ? notes.join("；") : null;
}

export default function InferenceXBenchViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(0);
  const [workload, setWorkload] = useState<WorkloadKey>("dsv41_agentx");
  const slices = INFERENCEX_DATA[workload];
  const hwKeys = Object.keys(slices) as HardwareKey[];
  const [hw, setHw] = useState<HardwareKey>("gb300");
  const [hoverSg, setHoverSg] = useState<BenchPoint | null>(null);
  const [hoverVl, setHoverVl] = useState<BenchPoint | null>(null);

  useEffect(() => {
    const keys = Object.keys(INFERENCEX_DATA[workload]) as HardwareKey[];
    if (!keys.includes(hw)) {
      setHw(keys[0]);
    }
    setHoverSg(null);
    setHoverVl(null);
  }, [workload, hw]);

  const activeHw = slices[hw] ? hw : hwKeys[0];
  const current = slices[activeHw]!;

  const maxBar = Math.max(
    1,
    ...hwKeys.map((k) =>
      Math.max(slices[k]?.sglangPeak?.out ?? 0, slices[k]?.vllmPeak?.out ?? 0),
    ),
  );

  // SVG Pareto geometry
  const W = 470;
  const H = 250;
  const PADL = 52;
  const PADR = 18;
  const PADT = 16;
  const PADB = 38;

  const allPts = [...current.sglangFront, ...current.vllmFront];
  const maxX = Math.max(50, ...allPts.map((p) => p.intv)) * 1.08;
  const maxY = Math.max(50, ...allPts.map((p) => p.out)) * 1.1;

  const sx = (v: number) => PADL + (v / maxX) * (W - PADL - PADR);
  const sy = (v: number) => PADT + (1 - v / maxY) * (H - PADT - PADB);

  const sgInspect = hoverSg ?? current.sglangPeak;
  const vlInspect = hoverVl ?? current.vllmPeak;
  const caveat = getCaveat(current.sglangPeak, current.vllmPeak, lang);

  return (
    <VizStage
      title={BENCH.title[lang]}
      subtitle={BENCH.subtitle[lang]}
      player={player}
      lang={lang}
      className="svv-viz"
      footer={
        <Legend
          items={[
            { label: "SGLang / dynamo-sglang / mori-sglang", swatch: { background: "var(--series-1)" } },
            { label: "vLLM / dynamo-vllm / llmd-vllm", swatch: { background: "var(--series-2)" } },
          ]}
        />
      }
    >
      <div className="svv-pills" role="tablist">
        {WORKLOAD_ORDER.map((wk) => (
          <button
            key={wk}
            type="button"
            role="tab"
            aria-selected={wk === workload}
            className={`svv-pill${wk === workload ? " active" : ""}`}
            onClick={() => setWorkload(wk)}
          >
            {WORKLOAD_META[wk].tab[lang]}
          </button>
        ))}
      </div>

      <div className="svv-callout">{WORKLOAD_META[workload].desc[lang]}</div>

      <div className="svv-bench-grid">
        {/* Left: Cross-hardware bar list */}
        <div className="svv-hw-list">
          <div className="svv-lane-meta">{BENCH.leftHead[lang]}</div>
          {hwKeys.map((k) => {
            const sl = slices[k]!;
            const sOut = sl.sglangPeak?.out ?? 0;
            const vOut = sl.vllmPeak?.out ?? 0;
            let deltaLabel = "";
            let deltaCls: "sg" | "vl" | "tie" = "tie";
            if (sOut > 0 && vOut > 0) {
              const ratio = sOut / vOut;
              if (ratio >= 1.05) {
                deltaCls = "sg";
                deltaLabel = `${BENCH.sgLead[lang]} ${Math.round((ratio - 1) * 100)}%`;
              } else if (ratio <= 0.952) {
                deltaCls = "vl";
                deltaLabel = `${BENCH.vlLead[lang]} ${Math.round((vOut / sOut - 1) * 100)}%`;
              } else {
                deltaLabel = BENCH.nearTie[lang];
              }
            } else if (sOut > 0) {
              deltaCls = "sg";
              deltaLabel = BENCH.onlySg[lang];
            } else {
              deltaCls = "vl";
              deltaLabel = BENCH.onlyVl[lang];
            }

            return (
              <button
                key={k}
                type="button"
                className={`svv-hw-row${k === activeHw ? " selected" : ""}`}
                onClick={() => {
                  setHw(k);
                  setHoverSg(null);
                  setHoverVl(null);
                }}
              >
                <div className="svv-hw-top">
                  <span className="svv-hw-name">{HW_LABELS[k]}</span>
                  <span className={`svv-hw-delta ${deltaCls}`}>{deltaLabel}</span>
                </div>
                <div className="svv-bars">
                  <div className="svv-bar-line">
                    <span>SGLang</span>
                    <div className="svv-bar-track">
                      <div
                        className="svv-bar-fill sg"
                        style={{ width: `${Math.max(sOut > 0 ? 2 : 0, (sOut / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="svv-bar-val">{sOut > 0 ? fmtNum(sOut) : BENCH.noData[lang]}</span>
                  </div>
                  <div className="svv-bar-line">
                    <span>vLLM</span>
                    <div className="svv-bar-track">
                      <div
                        className="svv-bar-fill vl"
                        style={{ width: `${Math.max(vOut > 0 ? 2 : 0, (vOut / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="svv-bar-val">{vOut > 0 ? fmtNum(vOut) : BENCH.noData[lang]}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Pareto Frontier SVG + point inspector */}
        <div className="svv-pareto-panel">
          <div className="svv-pareto-head">
            <span className="svv-pareto-title">
              {HW_LABELS[activeHw]} · Pareto Frontier
            </span>
            <span className="svv-lane-meta">{BENCH.hoverHint[lang]}</span>
          </div>

          <svg
            className="svv-pareto-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`${HW_LABELS[activeHw]} Pareto Frontier`}
          >
            {/* Gridlines */}
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const yVal = maxY * frac;
              const py = sy(yVal);
              return (
                <g key={frac}>
                  <line
                    x1={PADL}
                    y1={py}
                    x2={W - PADR}
                    y2={py}
                    stroke="var(--grid)"
                    strokeWidth="0.7"
                  />
                  <text
                    x={PADL - 6}
                    y={py + 3}
                    textAnchor="end"
                    fontSize="8.5"
                    fill="var(--muted)"
                  >
                    {fmtNum(yVal)}
                  </text>
                </g>
              );
            })}

            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const xVal = maxX * frac;
              const px = sx(xVal);
              return (
                <g key={frac}>
                  <line
                    x1={px}
                    y1={H - PADB}
                    x2={px}
                    y2={H - PADB + 4}
                    stroke="var(--axis)"
                    strokeWidth="1"
                  />
                  <text
                    x={px}
                    y={H - PADB + 14}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="var(--muted)"
                  >
                    {Math.round(xVal)}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={PADL}
              y1={H - PADB}
              x2={W - PADR}
              y2={H - PADB}
              stroke="var(--axis)"
              strokeWidth="1.1"
            />
            <line
              x1={PADL}
              y1={PADT}
              x2={PADL}
              y2={H - PADB}
              stroke="var(--axis)"
              strokeWidth="1.1"
            />

            <text
              x={(PADL + W - PADR) / 2}
              y={H - 6}
              textAnchor="middle"
              fontSize="9"
              fill="var(--muted)"
            >
              {BENCH.xAxis[lang]}
            </text>
            <text
              x={13}
              y={(PADT + H - PADB) / 2}
              textAnchor="middle"
              fontSize="9"
              fill="var(--muted)"
              transform={`rotate(-90 13 ${(PADT + H - PADB) / 2})`}
            >
              {BENCH.yAxis[lang]}
            </text>

            {/* SGLang curve */}
            {current.sglangFront.length > 1 && (
              <polyline
                points={current.sglangFront.map((p) => `${sx(p.intv)},${sy(p.out)}`).join(" ")}
                fill="none"
                stroke="var(--series-1)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {current.sglangFront.map((p, idx) => {
              const isSel = sgInspect && sgInspect.conc === p.conc && sgInspect.out === p.out;
              return (
                <circle
                  key={`sg-${idx}`}
                  className="svv-point-hit"
                  cx={sx(p.intv)}
                  cy={sy(p.out)}
                  r={isSel ? 5.2 : 3.6}
                  fill="var(--series-1)"
                  stroke="var(--surface)"
                  strokeWidth="1.3"
                  onMouseEnter={() => setHoverSg(p)}
                  onClick={() => setHoverSg(p)}
                />
              );
            })}

            {/* vLLM curve */}
            {current.vllmFront.length > 1 && (
              <polyline
                points={current.vllmFront.map((p) => `${sx(p.intv)},${sy(p.out)}`).join(" ")}
                fill="none"
                stroke="var(--series-2)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {current.vllmFront.map((p, idx) => {
              const isSel = vlInspect && vlInspect.conc === p.conc && vlInspect.out === p.out;
              return (
                <circle
                  key={`vl-${idx}`}
                  className="svv-point-hit"
                  cx={sx(p.intv)}
                  cy={sy(p.out)}
                  r={isSel ? 5.2 : 3.6}
                  fill="var(--series-2)"
                  stroke="var(--surface)"
                  strokeWidth="1.3"
                  onMouseEnter={() => setHoverVl(p)}
                  onClick={() => setHoverVl(p)}
                />
              );
            })}
          </svg>

          <div className="svv-meta-grid">
            <div className="svv-meta-box">
              <b>SGLang {sgInspect ? `(${sgInspect.fw})` : ""}</b>
              {sgInspect ? (
                <>
                  <span>
                    out: <b>{fmtNum(sgInspect.out)}</b> tok/s/GPU · intv:{" "}
                    <b>{fmtNum(sgInspect.intv)}</b> tok/s/u
                  </span>
                  <span>
                    conc={sgInspect.conc} · {sgInspect.prec.toUpperCase()} ·{" "}
                    {sgInspect.disagg ? `${sgInspect.chips}× PD-disagg` : `${sgInspect.chips}× agg`}
                  </span>
                  <span>
                    spec: {sgInspect.spec}/{sgInspect.draft} · offload={sgInspect.off} ·{" "}
                    {sgInspect.date}
                  </span>
                </>
              ) : (
                <span>{BENCH.noData[lang]}</span>
              )}
            </div>

            <div className="svv-meta-box">
              <b>vLLM {vlInspect ? `(${vlInspect.fw})` : ""}</b>
              {vlInspect ? (
                <>
                  <span>
                    out: <b>{fmtNum(vlInspect.out)}</b> tok/s/GPU · intv:{" "}
                    <b>{fmtNum(vlInspect.intv)}</b> tok/s/u
                  </span>
                  <span>
                    conc={vlInspect.conc} · {vlInspect.prec.toUpperCase()} ·{" "}
                    {vlInspect.disagg ? `${vlInspect.chips}× PD-disagg` : `${vlInspect.chips}× agg`}
                  </span>
                  <span>
                    spec: {vlInspect.spec}/{vlInspect.draft} · offload={vlInspect.off} ·{" "}
                    {vlInspect.date}
                  </span>
                </>
              ) : (
                <span>{BENCH.noData[lang]}</span>
              )}
            </div>
          </div>

          {caveat && <div className="svv-caveat">{caveat}</div>}
        </div>
      </div>
    </VizStage>
  );
}
