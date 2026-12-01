import { Fragment, useId, useState } from "react";
import Legend from "../../components/core/Legend";
import type { Locale } from "../../lib/i18n";
import { GROUP_COLOR, LAYER, LAYER_OPS, type GroupId, type LayerOp } from "./strings";
import "./styles.css";

const GROUPS: GroupId[] = ["gemm", "layernorm", "attention", "activation", "elementwise", "sampling"];

function Inspector({ op, lang, id }: { op: LayerOp; lang: Locale; id: string }) {
  return (
    <dl id={id} className="kb-inspector" style={{ borderColor: GROUP_COLOR[op.group] }}>
      <div>
        <dt>{LAYER.formula[lang]}</dt>
        <dd className="kb-mono">{op.formula[lang]}</dd>
      </div>
      <div>
        <dt>{LAYER.shape[lang]}</dt>
        <dd className="kb-mono">{op.shape[lang]}</dd>
      </div>
      <div>
        <dt>{LAYER.group[lang]}</dt>
        <dd className="kb-mono">sglang.kernels.ops.{op.group}</dd>
      </div>
    </dl>
  );
}

export default function LayerMapViz({ lang = "zh" }: { lang?: Locale }) {
  const [selectedId, setSelectedId] = useState("norm1");
  const panelId = useId();
  const selected = LAYER_OPS.flat().find((op) => op.id === selectedId) ?? LAYER_OPS[0][0];

  return (
    <figure className="viz-stage kb-viz" aria-label={LAYER.title[lang]}>
      <div className="viz-head">
        <span className="viz-title">{LAYER.title[lang]}</span>
        <span className="viz-subtitle">{LAYER.note[lang]}</span>
      </div>

      <div className="kb-layer">
        {LAYER_OPS.map((row, rowIndex) => (
          <div className="kb-layer-row" key={LAYER.rows[rowIndex].en}>
            <span className="kb-layer-name">{LAYER.rows[rowIndex][lang]}</span>
            <div className="kb-layer-ops">
              {row.map((op, index) => (
                <Fragment key={op.id}>
                  {index > 0 && <span className="kb-arrow" aria-hidden="true">→</span>}
                  <button
                    type="button"
                    className="kb-op"
                    style={{ "--kb-color": GROUP_COLOR[op.group] } as React.CSSProperties}
                    aria-pressed={op.id === selectedId}
                    aria-controls={panelId}
                    onClick={() => setSelectedId(op.id)}
                  >
                    {op.label[lang]}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Inspector op={selected} lang={lang} id={panelId} />

      <div className="viz-footer">
        <Legend items={GROUPS.map((group) => ({ label: group, swatch: { background: GROUP_COLOR[group] } }))} />
      </div>
    </figure>
  );
}
