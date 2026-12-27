import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { INFERENCEX_DATA, WORKLOADS, type Pair, type WorkloadKey } from "./inferencexData";
import { BENCH } from "./strings";
import "./styles.css";

const ENGINES = ["SGLang", "vLLM"];
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

function Metric({ label, unit, pair, field }: {
  label: string;
  unit: string;
  pair: Pair;
  field: "out" | "intv" | "p95";
}) {
  const values = pair.map((p) => p?.[field]);
  if (values.every((v) => v == null)) return null;
  const max = Math.max(...values.map((v) => v ?? 0));

  return (
    <div className="svv-metric">
      <div className="svv-line">
        <b>{label}</b>
        <span>{unit}</span>
      </div>
      {values.map((value, i) => (
        <div className="svv-bar" key={ENGINES[i]}>
          <span>{ENGINES[i]}</span>
          <div className="svv-track">
            <div style={{ width: max ? `${100 * (value ?? 0) / max}%` : "0%" }} />
          </div>
          <b>{value == null ? "—" : field === "p95" ? value.toFixed(2) : number.format(value)}</b>
        </div>
      ))}
    </div>
  );
}

function RunDetails({ lang, pair, workload }: { lang: Locale; pair: Pair; workload: WorkloadKey }) {
  const model = WORKLOADS[workload].split(" · ")[0];
  const api = `https://inferencex.semianalysis.com/api/v1/benchmarks?model=${model}`;
  return (
    <details className="svv-foot">
      <summary>{BENCH.details[lang]}</summary>
      {pair.map((point) => point && (
        <div key={point.id} className="svv-run">
          <a href={point.run ? `https://github.com/SemiAnalysisAI/InferenceX/actions/runs/${point.run}` : api}>
            {point.fw} #{point.id}
          </a>
          <span>{point.date} · {point.chips}{BENCH.chips[lang]} · {point.parallel} · {BENCH.conc[lang]} {point.conc}</span>
          <span>
            {point.prec.toUpperCase()} · {point.spec}
            {point.draft && point.draft !== "native" && ` (${point.draft.split("/").pop()})`} · KV offload {point.off}
          </span>
        </div>
      ))}
      <a href={api}>InferenceX · {BENCH.source[lang]}</a>
    </details>
  );
}

function PeakNote({ pair, lang }: { pair: Pair; lang: Locale }) {
  const [a, b] = pair;
  if (!a || !b) return <small>{BENCH.one[lang]}</small>;
  if (a.spec !== b.spec || a.draft !== b.draft) {
    return <small>{BENCH.draft[lang]} · {a.spec} / {b.spec}</small>;
  }
  return <small>{BENCH.mismatch[lang]}</small>;
}

export default function InferenceXBenchViz({ lang = "zh" }: { lang?: Locale }) {
  const [workload, setWorkload] = useState<WorkloadKey>("dsv41_agentx");
  const [hw, setHw] = useState("gb300");
  const [index, setIndex] = useState(0);
  const slices = INFERENCEX_DATA[workload];
  const { matches, peaks } = slices[hw];
  const match = matches[index];
  const pair = match ?? peaks;
  const showPeak = !matches.some(([a, b]) => a.id === peaks[0]?.id && b.id === peaks[1]?.id);

  function selectWorkload(key: WorkloadKey) {
    const available = INFERENCEX_DATA[key];
    setWorkload(key);
    setHw(available[hw] ? hw : Object.keys(available)[0]);
    setIndex(0);
  }

  return (
    <figure className="viz-stage svv-viz">
      <div className="svv-line">
        <span className="viz-title">InferenceX</span>
        <span>2026-12-27</span>
      </div>
      <div className="svv-filters">
        <select aria-label={BENCH.model[lang]} value={workload}
          onChange={(e) => selectWorkload(e.target.value as WorkloadKey)}>
          {Object.entries(WORKLOADS).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select>
        <select aria-label={BENCH.hw[lang]} value={hw} onChange={(e) => {
          setHw(e.target.value);
          setIndex(0);
        }}>
          {Object.keys(slices).map((key) => (
            <option key={key} value={key}>{key === "tpuv7" ? "TPUv7" : key.toUpperCase()}</option>
          ))}
        </select>
        <select aria-label={BENCH.config[lang]} value={match ? index : -1} disabled={!matches.length}
          onChange={(e) => setIndex(Number(e.target.value))}>
          {matches.map(([p], i) => (
            <option key={p.id} value={i}>
              {p.chips}{BENCH.chips[lang]} · {BENCH.conc[lang]} {number.format(p.conc)}
              {p.fw === "dynamo-sglang" && matches.some(([a]) => a.conc === p.conc && a.fw !== p.fw) ? " · Dynamo" : ""}
              {p.spec === "mtp" ? " · MTP" : ""}
            </option>
          ))}
          {showPeak && <option value={-1}>{BENCH.peaks[lang]}</option>}
        </select>
      </div>
      {!match && <PeakNote pair={pair} lang={lang} />}
      <Metric label={BENCH.throughput[lang]} unit="tok/s/chip" pair={pair} field="out" />
      <Metric label={BENCH.speed[lang]} unit="tok/s/user" pair={pair} field="intv" />
      <Metric label={BENCH.ttft[lang]} unit="P95 · s ↓" pair={pair} field="p95" />
      <RunDetails lang={lang} pair={pair} workload={workload} />
    </figure>
  );
}
