import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { Row, Scalar } from "./Rows";
import { MEAN, R, SCALED, SQUARES, W, X, Y, fmt } from "./rmsnorm";
import { RMS } from "./strings";
import "./styles.css";

const TOTAL = RMS.steps.length - 1;

export default function RmsNormViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 0.8);
  const { t } = player;
  return (
    <VizStage title={RMS.title[lang]} subtitle={RMS.note[lang]} player={player} lang={lang} className="kb-viz">
      <div className="kb-rows">
        <Row name="x" values={X} visible active={t === 0} />
        <Row name="x²" values={SQUARES} visible={t >= 1} active={t === 1} />
        <Scalar name={RMS.mean[lang]} text={fmt(MEAN)} visible={t >= 2} active={t === 2} />
        <Scalar name="r" text={fmt(R)} visible={t >= 3} active={t === 3} />
        <Row name="x · r" values={SCALED} visible={t >= 4} active={t === 4} />
        <Row name="w" values={W} visible={t >= 5} tone="is-weight" />
        <Row name="y" values={Y} visible={t >= 5} active={t === 5} tone="is-write" />
      </div>
      <div className="kb-step-desc">{RMS.steps[t][lang]}</div>
      <div className="viz-footer">
        <div className="viz-stats">
          <span className="viz-stat">RMS(x) <b>{fmt(Math.sqrt(MEAN))}</b></span>
          <span className="viz-stat">RMS(x · r) <b>{t >= 4 ? fmt(Math.sqrt(MEAN) * R) : "—"}</b></span>
        </div>
      </div>
    </VizStage>
  );
}
