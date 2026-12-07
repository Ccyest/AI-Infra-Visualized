import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { FUSION, TRACE } from "./strings";
import "./styles.css";

/* 逐行走查 RMSNorm.forward_native(精简版)。计数口径:输入为 16 bit;
   每个 PyTorch 运算记一次 kernel 启动;只数整张 [T, H] tensor 的读写,
   权重向量和 [T, 1] 的小 tensor 不计。 */
const LINES = [
  { code: "x = x.to(torch.float32)", ops: ["cast"], launches: 1, reads: 1, writes: 1 },
  { code: "x = x + residual.to(torch.float32)", ops: ["cast", "add"], launches: 2, reads: 3, writes: 2 },
  { code: "residual = x.to(orig_dtype)", ops: ["cast"], launches: 1, reads: 1, writes: 1 },
  { code: "variance = x.pow(2).mean(dim=-1, keepdim=True)", ops: ["pow", "mean"], launches: 2, reads: 2, writes: 1 },
  { code: "x = x * torch.rsqrt(variance + eps)", ops: ["add ε", "rsqrt", "mul"], launches: 3, reads: 1, writes: 1 },
  { code: "x = (x * self.weight).to(orig_dtype)", ops: ["mul", "cast"], launches: 2, reads: 2, writes: 2 },
];
const FUSED = { code: "fused_add_rmsnorm(x, residual, weight, eps)", launches: 1, reads: 2, writes: 2 };
const COUNTERS = ["launches", "reads", "writes"] as const;
type Counter = (typeof COUNTERS)[number];

function Counters({ values, lang }: { values: Record<Counter, number>; lang: Locale }) {
  return (
    <div className="kb-counters">
      {COUNTERS.map((counter) => (
        <div className="kb-counter" key={counter}>
          <span className="kb-counter-name">{FUSION[counter][lang]}</span>
          <span className="kb-counter-blocks" aria-hidden="true">
            {Array.from({ length: values[counter] }, (_, index) => <i key={index} className={`is-${counter}`} />)}
          </span>
          <b>{values[counter]}</b>
        </div>
      ))}
    </div>
  );
}

export default function CodeTraceViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(LINES.length, 0.8);
  const { t } = player;
  const done = LINES.slice(0, t);
  const totals = {
    launches: done.reduce((sum, line) => sum + line.launches, 0),
    reads: done.reduce((sum, line) => sum + line.reads, 0),
    writes: done.reduce((sum, line) => sum + line.writes, 0),
  };
  const current = t > 0 ? LINES[t - 1] : null;

  return (
    <VizStage title={TRACE.title[lang]} subtitle={TRACE.note[lang]} player={player} lang={lang} className="kb-viz">
      <div className="kb-trace">
        <section className="kb-panel">
          <span className="kb-panel-name">{TRACE.before[lang]}</span>
          <ol className="kb-code">
            {LINES.map((line, index) => (
              <li key={line.code} className={index + 1 === t ? "is-now" : index + 1 < t ? "is-done" : ""}>{line.code}</li>
            ))}
          </ol>
          <Counters values={totals} lang={lang} />
        </section>
        <section className="kb-panel">
          <span className="kb-panel-name">{TRACE.after[lang]}</span>
          <ol className="kb-code">
            <li className="is-done">{FUSED.code}</li>
          </ol>
          <Counters values={FUSED} lang={lang} />
        </section>
      </div>
      <div className="kb-step-desc">
        {current ? (
          <>
            <span className="kb-mono">{current.ops.join(" → ")}</span>
            {COUNTERS.map((counter) => (
              <span className="kb-trace-delta" key={counter}>{FUSION[counter][lang]} +{current[counter]}</span>
            ))}
          </>
        ) : TRACE.start[lang]}
      </div>
    </VizStage>
  );
}
