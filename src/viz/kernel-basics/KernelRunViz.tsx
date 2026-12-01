import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Row, Scalar } from "./Rows";
import { R, SQUARES, SUM, W, X, Y, fmt } from "./rmsnorm";
import { RUN } from "./strings";
import "./styles.css";

/* 同一行 RMSNorm,换成线程视角:t=0 launch,1 load,2 square,3 reduce,4 scale,5 store。 */
const TOTAL = RUN.steps.length - 1;
const BLOCKS = [0, 1, 2, 3];

export default function KernelRunViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.7);
  const { t } = player;
  return (
    <VizStage title={RUN.title[lang]} subtitle={RUN.note[lang]} player={player} lang={lang} className="kb-viz">
      <div className="kb-strip">
        <span className="kb-panel-name">{RUN.grid[lang]}</span>
        {BLOCKS.map((block) => (
          <span className={`kb-block-chip${block === 0 ? " is-open" : ""}${t === 0 ? " is-active" : ""}`} key={block}>
            {RUN.block[lang]} {block} · {RUN.token[lang]} {block}
          </span>
        ))}
      </div>

      <div className="kb-run">
        <section className="kb-panel kb-panel-memory">
          <span className="kb-panel-name">{RUN.global[lang]} · {RUN.token[lang]} 0</span>
          <div className="kb-rows">
            <Row name="x" values={X} visible active={t === 1} tone={t === 1 ? "is-read" : ""} />
            <Row name="w" values={W} visible active={t === 1} tone={t === 1 ? "is-read" : "is-weight"} />
            <Row name="y" values={Y} visible={t >= 5} active={t === 5} tone="is-write" />
          </div>
        </section>

        <section className="kb-panel kb-panel-block">
          <span className="kb-panel-name">{RUN.block[lang]} 0 · {RUN.registers[lang]}</span>
          <div className="kb-rows">
            <div className="kb-row kb-thread-head">
              <span className="kb-row-name">{RUN.thread[lang]}</span>
              <div className="kb-row-cells">
                {X.map((_, thread) => <span className="kb-thread" key={thread}>{thread}</span>)}
              </div>
            </div>
            <Row name="x" values={X} visible={t >= 1} active={t === 1} />
            <Row name="x²" values={SQUARES} visible={t >= 2} active={t === 2} />
            <Scalar
              name={RUN.shared[lang]}
              text={`Σ x² = ${fmt(SUM)}  →  r = ${fmt(R)}`}
              visible={t >= 3}
              active={t === 3}
            />
            <Row name="y" values={Y} visible={t >= 4} active={t === 4 || t === 5} tone={t === 5 ? "is-write" : ""} />
          </div>
        </section>
      </div>

      <div className="kb-step-desc">{RUN.steps[t][lang]}</div>
    </VizStage>
  );
}
