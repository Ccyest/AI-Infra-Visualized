import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { CACHE } from "./strings";
import "./styles.css";

const TOKENS = 36;
const BLOCK = 16;

function CacheRow({ engine, shared, size, lang }: {
  engine: string;
  shared: number;
  size: number;
  lang: Locale;
}) {
  const hits = Math.floor(shared / size) * size;
  return (
    <div className="svv-cache-row">
      <div className="svv-line">
        <b>{engine}</b>
        <span>{CACHE.hit[lang]} {hits} / {TOKENS}</span>
      </div>
      <div className="svv-tokens" aria-hidden="true">
        {Array.from({ length: TOKENS }, (_, i) => (
          <span
            key={i}
            className={i < hits ? "hit" : i < shared ? "partial" : ""}
            style={{ marginLeft: size > 1 && i % size === 0 && i > 0 ? 4 : 0 }}
          />
        ))}
      </div>
    </div>
  );
}

export default function PrefixCacheViz({ lang = "zh" }: { lang?: Locale }) {
  const [shared, setShared] = useState(22);
  const [page, setPage] = useState(1);

  return (
    <figure className="viz-stage svv-viz">
      <div className="svv-line">
        <label className="viz-title" htmlFor="svv-prefix">{CACHE.shared[lang]}</label>
        <output htmlFor="svv-prefix">{shared} tokens</output>
      </div>
      <input
        id="svv-prefix"
        type="range"
        min={0}
        max={TOKENS - 1}
        value={shared}
        onChange={(e) => setShared(e.currentTarget.valueAsNumber)}
      />
      <CacheRow engine="SGLang" shared={shared} size={page} lang={lang} />
      <CacheRow engine="vLLM" shared={shared} size={BLOCK} lang={lang} />
      <div className="svv-line svv-foot">
        <div className="svv-switch">
          {CACHE.page[lang]}
          {[1, BLOCK].map((n) => (
            <button type="button" key={n} aria-pressed={page === n} onClick={() => setPage(n)}>
              {n}
            </button>
          ))}
        </div>
        <span className="svv-hatch-key">{CACHE.partial[lang]}</span>
        <span>vLLM · {CACHE.block[lang]}</span>
      </div>
    </figure>
  );
}
