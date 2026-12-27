import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { RL } from "./strings";
import "./styles.css";

function Route({ label, second }: { label: string; second: 7 | 8 }) {
  return (
    <div className="svv-route">
      <b>{label}</b>
      <svg viewBox="0 0 236 120" role="img" aria-label={`${label} → E2, E${second}`}>
        <path d="M 50 60 C 115 60 106 19 170 19" className="svv-edge" />
        <path
          d={second === 7 ? "M 50 60 H 170" : "M 50 60 C 115 60 106 101 170 101"}
          className={second === 7 ? "svv-edge" : "svv-edge changed"}
        />
        <rect x="2" y="44" width="58" height="32" rx="16" fill="var(--ink)" />
        <text x="31" y="60" fill="var(--page)">token</text>
        {[2, 7, 8].map((expert, i) => (
          <g key={expert} transform={`translate(169 ${i * 41 + 3})`}
            className={expert === 2 || expert === second ? "picked" : ""}>
            <rect width="60" height="32" rx="6" />
            <text x="30" y="16">E{expert}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function RlLoopViz({ lang = "zh" }: { lang?: Locale }) {
  const [replay, setReplay] = useState(false);

  return (
    <figure className="viz-stage svv-viz">
      <div className="svv-line">
        <span className="viz-title">{RL.title[lang]}</span>
        <div className="svv-switch">
          <button type="button" aria-pressed={!replay} onClick={() => setReplay(false)}>{RL.off[lang]}</button>
          <button type="button" aria-pressed={replay} onClick={() => setReplay(true)}>{RL.on[lang]}</button>
        </div>
      </div>
      <div className="svv-routes">
        <Route label={RL.rollout[lang]} second={7} />
        <Route label={RL.train[lang]} second={replay ? 7 : 8} />
      </div>
      <div className="svv-feedback" aria-live="polite">
        {replay ? RL.match[lang] : RL.change[lang]} · {replay ? "E7 → E7" : "E7 → E8"}
      </div>
    </figure>
  );
}
