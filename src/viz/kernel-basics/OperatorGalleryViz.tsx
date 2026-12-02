import type { Locale } from "../../lib/i18n";
import { OperatorSketch } from "./OperatorSketches";
import { GALLERY } from "./strings";
import "./styles.css";

export default function OperatorGalleryViz({ lang = "zh" }: { lang?: Locale }) {
  return (
    <figure className="viz-stage kb-viz" aria-label={GALLERY.title[lang]}>
      <div className="viz-head">
        <span className="viz-title">{GALLERY.title[lang]}</span>
        <span className="viz-subtitle">{GALLERY.note[lang]}</span>
      </div>
      <div className="kb-gallery">
        {GALLERY.cards.map((card) => (
          <div className="kb-card" key={card.id}>
            <span className="kb-card-name">{card.name}</span>
            <OperatorSketch id={card.id} label={card.name} lang={lang} />
            <span className="kb-card-formula kb-mono">{card.formula[lang]}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
