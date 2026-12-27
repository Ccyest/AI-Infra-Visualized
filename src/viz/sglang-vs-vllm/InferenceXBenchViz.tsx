import type { Locale } from "../../lib/i18n";
import { INFERENCEX_DATA, WORKLOADS, type BenchPoint, type WorkloadKey } from "./inferencexData";
import { BENCH } from "./strings";
import "./styles.css";

const dashboards = [
  ["dsv41_agentx", "deepseek-v41-flash"],
  ["dsv4_8k1k", "deepseek-v4-pro"],
  ["minimax_m31_agentx", "minimax-m31-flash"],
] as const satisfies readonly (readonly [WorkloadKey, string])[];

const count = new Intl.NumberFormat("en-US");
const value = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function Change({ sg, vl, lower, lang }: {
  sg: number | null;
  vl: number | null;
  lower?: boolean;
  lang: Locale;
}) {
  if (sg == null || vl == null || vl === 0) {
    return <span className="svv-na" aria-label={BENCH.noData[lang]}>—</span>;
  }

  const delta = (sg / vl - 1) * 100;
  const ahead = lower ? sg < vl : sg > vl;
  const tint = Math.min(50, 9 + Math.abs(delta));
  const color = ahead ? "var(--series-1)" : "var(--series-2)";
  const background = sg === vl ? "var(--grid)" : `color-mix(in srgb, ${color} ${tint}%, var(--surface))`;

  return (
    <span className="svv-delta" style={{ background }} title={`SGLang ${value.format(sg)} · vLLM ${value.format(vl)}`}>
      {delta > 0 ? "+" : ""}{delta.toFixed(Math.abs(delta) < 1 ? 2 : 1)}%
    </span>
  );
}

function Run({ point, engine }: { point: BenchPoint; engine: string }) {
  const link = `https://github.com/SemiAnalysisAI/InferenceX/actions/runs/${point.run}`;
  return (
    <div className="svv-run">
      <span>{point.run ? <a href={link}>{engine} ↗</a> : engine} · {point.date}</span>
      <span>{value.format(point.out)} tok/s/GPU</span>
      <span>{value.format(point.intv)} tok/s/user</span>
      <span>{point.p95 == null ? "—" : `${point.p95.toFixed(2)} s`}</span>
    </div>
  );
}

function Comparison({ hw, pair, lang }: {
  hw: string;
  pair: [BenchPoint, BenchPoint];
  lang: Locale;
}) {
  const [sg, vl] = pair;
  return (
    <details className="svv-comparison" name="inferencex-config">
      <summary className="svv-heat-row">
        <span className="svv-gpu">{sg.chips}× {hw.toUpperCase()}</span>
        <span>{count.format(sg.conc)}</span>
        <Change sg={sg.out} vl={vl.out} lang={lang} />
        <Change sg={sg.intv} vl={vl.intv} lang={lang} />
        <Change sg={sg.p95} vl={vl.p95} lower lang={lang} />
      </summary>
      <div className="svv-run-info">
        <div>{sg.parallel} · {sg.prec.toUpperCase()} · spec={sg.spec} · KV offload={sg.off}</div>
        <Run point={sg} engine="SGLang" />
        <Run point={vl} engine="vLLM" />
      </div>
    </details>
  );
}

export default function InferenceXBenchViz({ lang = "zh" }: { lang?: Locale }) {
  const site = lang === "zh" ? "https://inferencex.semianalysis.com/zh" : "https://inferencex.semianalysis.com";
  return (
    <figure className="viz-stage svv-viz svv-heatmap">
      <figcaption className="svv-line">
        <span className="viz-title"><a href={site}>InferenceX ↗</a> · {BENCH.title[lang]}</span>
        <span className="svv-key">
          <span>SGLang {BENCH.better[lang]}</span>
          <span>vLLM {BENCH.better[lang]}</span>
        </span>
      </figcaption>
      <div className="svv-heat-row svv-heat-head">
        <span>GPU</span>
        <span>{BENCH.conc[lang]}</span>
        <span>
          <span className="svv-wide">{BENCH.throughput[lang]} ↑</span>
          <span className="svv-narrow">{BENCH.shortThroughput[lang]}<br />tok/s ↑</span>
        </span>
        <span>
          <span className="svv-wide">{BENCH.speed[lang]} ↑</span>
          <span className="svv-narrow">{BENCH.shortSpeed[lang]}<br />tok/s ↑</span>
        </span>
        <span>
          <span className="svv-wide">{BENCH.ttft[lang]} ↓</span>
          <span className="svv-narrow">P95<br />TTFT ↓</span>
        </span>
      </div>
      {dashboards.map(([key, slug]) => (
        <div key={key} className="svv-model">
          <a href={`${site}/infx/inference/${slug}`}>{WORKLOADS[key]} ↗</a>
          {Object.entries(INFERENCEX_DATA[key]).map(([hw, slice]) =>
            slice.matches
              .filter(([point]) => point.chips >= 16)
              .sort(([a], [b]) => a.chips - b.chips || a.conc - b.conc)
              .map((pair) => <Comparison key={pair[0].id} hw={hw} pair={pair} lang={lang} />),
          )}
        </div>
      ))}
      <div className="svv-foot">{BENCH.matching[lang]}</div>
    </figure>
  );
}
