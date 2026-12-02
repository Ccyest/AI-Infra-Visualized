import type { Locale } from "../../lib/i18n";
import { OperatorSketch } from "./OperatorSketches";
import { GALLERY } from "./strings";
import "./styles.css";

/** 术语表里「示意图」一列的单元格:一张静态小图 + 一行公式。 */
export default function OperatorCell({ id, lang = "zh" }: { id: string; lang?: Locale }) {
  const card = GALLERY.cards.find((item) => item.id === id);
  if (!card) throw new Error(`unknown operator sketch: ${id}`);
  return (
    <span className="kb-sketch kb-viz">
      <OperatorSketch id={card.id} label={card.name} lang={lang} />
      <span className="kb-sketch-formula kb-mono">{card.formula[lang]}</span>
    </span>
  );
}
