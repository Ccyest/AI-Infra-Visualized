import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { CACHE, CACHE_STEPS } from "./strings";
import "./styles.css";

function TokenStrip({
  hit,
  total,
  lang,
}: {
  hit: number;
  total: number;
  lang: Locale;
}) {
  return (
    <div className="svv-token-bar">
      <div className="svv-token-bar-head">
        <span>
          {CACHE.hitLabel[lang]}: <b>{hit}</b> / {total} tok (
          {Math.round((hit / total) * 100)}%)
        </span>
        <span>{CACHE.blockBoundary[lang]}</span>
      </div>
      <div className="svv-token-cells">
        {Array.from({ length: 36 }).map((_, idx) => {
          const isBoundary = idx === 16 || idx === 32;
          const cls =
            idx >= total ? "" : idx < hit ? "hit" : "miss";
          return (
            <span
              key={idx}
              className={`svv-tcell ${cls}${isBoundary ? " boundary" : ""}`}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function PrefixCacheViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(CACHE_STEPS.length - 1, 0.75);
  const step = CACHE_STEPS[player.t];
  const t = player.t;

  return (
    <VizStage
      title={CACHE.title[lang]}
      subtitle={CACHE.subtitle[lang]}
      player={player}
      lang={lang}
      className="svv-viz"
      footer={
        <Legend
          items={[
            { label: CACHE.hitLabel[lang], swatch: { background: "var(--series-3)" } },
            { label: CACHE.missLabel[lang], swatch: { background: "var(--series-8)" } },
          ]}
        />
      }
    >
      <div className="svv-callout" style={{ marginTop: 0, marginBottom: "0.7rem" }}>
        <b>{step.reqLabel[lang]}</b>
      </div>

      <div className="svv-dual">
        {/* SGLang Radix Tree */}
        <div className="svv-lane sglang">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot sglang" />
              {CACHE.sglangHead[lang]}
            </span>
            <span className="svv-lane-meta">{CACHE.sglangMeta[lang]}</span>
          </div>

          <svg
            className="svv-cache-svg"
            viewBox="0 0 360 175"
            role="img"
            aria-label={CACHE.sglangHead[lang]}
          >
            {/* Root Node */}
            <rect
              x="16"
              y="68"
              width="48"
              height="34"
              rx="4"
              fill="var(--surface)"
              stroke="var(--axis)"
              strokeWidth="1.2"
            />
            <text x="40" y="88" textAnchor="middle" fontSize="9.5" fontWeight="650" fill="var(--ink)">
              ROOT
            </text>

            {t === 0 ? (
              <g>
                <line x1="64" y1="85" x2="128" y2="85" stroke="var(--series-1)" strokeWidth="2" />
                <rect
                  x="128"
                  y="63"
                  width="148"
                  height="44"
                  rx="5"
                  fill="color-mix(in srgb, var(--series-1) 18%, var(--surface))"
                  stroke="var(--series-1)"
                  strokeWidth="1.5"
                />
                <text x="202" y="82" textAnchor="middle" fontSize="9.5" fontWeight="650" fill="var(--ink)">
                  Req A [0..31] (32 tok)
                </text>
                <text x="202" y="98" textAnchor="middle" fontSize="8.5" fill="var(--muted)">
                  lock_ref = 1
                </text>
              </g>
            ) : (
              <g>
                {/* Shared [0..21] ancestor */}
                <line x1="64" y1="85" x2="96" y2="85" stroke="var(--series-3)" strokeWidth="2.2" />
                <rect
                  x="96"
                  y="62"
                  width="96"
                  height="46"
                  rx="5"
                  fill="color-mix(in srgb, var(--series-3) 22%, var(--surface))"
                  stroke="var(--series-3)"
                  strokeWidth="1.6"
                />
                <text x="144" y="81" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink)">
                  sys [0..21] (22t)
                </text>
                <text x="144" y="96" textAnchor="middle" fontSize="8" fill="var(--ink-2)">
                  {t === 3 ? "lock_ref = 1 (kept)" : `lock_ref = ${t === 1 ? 2 : 3}`}
                </text>

                {/* Branch A [22..31] */}
                <line
                  x1="192"
                  y1="74"
                  x2="226"
                  y2="36"
                  stroke={t === 3 ? "var(--axis)" : "var(--series-1)"}
                  strokeWidth="1.5"
                  strokeDasharray={t === 3 ? "3 3" : undefined}
                />
                <rect
                  x="226"
                  y="14"
                  width="118"
                  height="38"
                  rx="4"
                  fill={
                    t === 3
                      ? "var(--page-2)"
                      : "color-mix(in srgb, var(--series-1) 14%, var(--surface))"
                  }
                  stroke={t === 3 ? "var(--axis)" : "var(--series-1)"}
                  strokeDasharray={t === 3 ? "3 3" : undefined}
                  strokeWidth="1.3"
                />
                <text
                  x="285"
                  y="31"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="600"
                  fill={t === 3 ? "var(--muted)" : "var(--ink)"}
                >
                  {t === 3
                    ? lang === "zh"
                      ? "A 叶子 [22..31] 已淘汰"
                      : "Leaf A [22..31] evicted"
                    : "A [22..31] (10t)"}
                </text>
                <text x="285" y="44" textAnchor="middle" fontSize="7.8" fill="var(--muted)">
                  {t === 3 ? "lock_ref = 0 → LRU pop" : "lock_ref = 0"}
                </text>

                {/* Branch B / split [22..29] + C */}
                {t === 1 ? (
                  <g>
                    <line x1="192" y1="96" x2="226" y2="128" stroke="var(--series-1)" strokeWidth="1.8" />
                    <rect
                      x="226"
                      y="108"
                      width="118"
                      height="40"
                      rx="4"
                      fill="color-mix(in srgb, var(--series-1) 18%, var(--surface))"
                      stroke="var(--series-1)"
                      strokeWidth="1.5"
                    />
                    <text x="285" y="125" textAnchor="middle" fontSize="8.5" fontWeight="650" fill="var(--ink)">
                      B [22..35] (14t)
                    </text>
                    <text x="285" y="139" textAnchor="middle" fontSize="7.8" fill="var(--muted)">
                      split @ tok 22 · lock=1
                    </text>
                  </g>
                ) : (
                  <g>
                    <line x1="192" y1="96" x2="214" y2="122" stroke="var(--series-3)" strokeWidth="2" />
                    <rect
                      x="214"
                      y="103"
                      width="64"
                      height="38"
                      rx="4"
                      fill="color-mix(in srgb, var(--series-3) 22%, var(--surface))"
                      stroke="var(--series-3)"
                      strokeWidth="1.5"
                    />
                    <text x="246" y="119" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--ink)">
                      [22..29] (8t)
                    </text>
                    <text x="246" y="132" textAnchor="middle" fontSize="7.5" fill="var(--ink-2)">
                      hit +8t
                    </text>

                    <line x1="278" y1="112" x2="294" y2="95" stroke="var(--axis)" strokeWidth="1.3" />
                    <rect
                      x="294"
                      y="78"
                      width="56"
                      height="30"
                      rx="3"
                      fill="var(--surface)"
                      stroke="var(--axis)"
                      strokeWidth="1.1"
                    />
                    <text x="322" y="96" textAnchor="middle" fontSize="7.5" fill="var(--muted)">
                      B [30..35]
                    </text>

                    <line x1="278" y1="130" x2="294" y2="144" stroke="var(--series-1)" strokeWidth="1.6" />
                    <rect
                      x="294"
                      y="128"
                      width="56"
                      height="32"
                      rx="3"
                      fill="color-mix(in srgb, var(--series-1) 20%, var(--surface))"
                      stroke="var(--series-1)"
                      strokeWidth="1.4"
                    />
                    <text x="322" y="143" textAnchor="middle" fontSize="7.8" fontWeight="650" fill="var(--ink)">
                      C [30..35]
                    </text>
                    <text x="322" y="154" textAnchor="middle" fontSize="7" fill="var(--ink-2)">
                      lock=1
                    </text>
                  </g>
                )}
              </g>
            )}
          </svg>

          <TokenStrip hit={step.sgHit} total={step.sgTotal} lang={lang} />
        </div>

        {/* vLLM Block-Hash Table */}
        <div className="svv-lane vllm">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot vllm" />
              {CACHE.vllmHead[lang]}
            </span>
            <span className="svv-lane-meta">{CACHE.vllmMeta[lang]}</span>
          </div>

          <svg
            className="svv-cache-svg"
            viewBox="0 0 360 175"
            role="img"
            aria-label={CACHE.vllmHead[lang]}
          >
            {/* Block 0 */}
            <rect
              x="16"
              y="18"
              width="328"
              height="38"
              rx="4"
              fill={
                t >= 1
                  ? "color-mix(in srgb, var(--series-3) 22%, var(--surface))"
                  : "color-mix(in srgb, var(--series-2) 15%, var(--surface))"
              }
              stroke={t >= 1 ? "var(--series-3)" : "var(--series-2)"}
              strokeWidth="1.5"
            />
            <text x="26" y="34" fontSize="8.6" fontWeight="700" fill="var(--ink)">
              h0 = H(seed, tok[0..15]) → Block #0 (16 tok)
            </text>
            <text x="26" y="48" fontSize="7.8" fill="var(--ink-2)">
              {t === 0
                ? "Inserted · ref_cnt = 1"
                : t === 3
                  ? "O(1) HIT · ExternalBlockHash identical across cluster replicas"
                  : "O(1) HIT · full 16-token block reused"}
            </text>

            {/* Block 1 of Req A */}
            <rect
              x="16"
              y="66"
              width="158"
              height="42"
              rx="4"
              fill={t === 3 ? "var(--page-2)" : "var(--surface)"}
              stroke={t === 3 ? "var(--axis)" : "var(--grid)"}
              strokeDasharray={t === 3 ? "3 3" : undefined}
              strokeWidth="1.2"
            />
            <text x="24" y="83" fontSize="8" fontWeight="600" fill={t === 3 ? "var(--muted)" : "var(--ink)"}>
              h1_A = H(h0, A[16..31])
            </text>
            <text x="24" y="97" fontSize="7.4" fill="var(--muted)">
              {t === 3
                ? lang === "zh"
                  ? "Block #1 已回收 (free_queue)"
                  : "Block #1 freed (LRU)"
                : "6 sys + 10 ReqA → Block #1"}
            </text>

            {/* Block 1 of Req B / C */}
            {t >= 1 && (
              <g>
                <rect
                  x="186"
                  y="66"
                  width="158"
                  height="42"
                  rx="4"
                  fill="color-mix(in srgb, var(--series-8) 14%, var(--surface))"
                  stroke="var(--series-8)"
                  strokeWidth="1.3"
                />
                <text x="194" y="83" fontSize="8" fontWeight="650" fill="var(--ink)">
                  {t === 1 ? "h1_B = H(h0, B[16..31])" : "h1_C = H(h0, C[16..31])"}
                </text>
                <text x="194" y="97" fontSize="7.4" fill="var(--ink-2)">
                  {t === 1
                    ? "h1_B ≠ h1_A → MISS (recompute 16t)"
                    : "diverge @ tok 30 → h1_C ≠ h1_B"}
                </text>
              </g>
            )}

            {/* Tail <16 tokens */}
            {t >= 1 && (
              <g>
                <rect
                  x="16"
                  y="118"
                  width="328"
                  height="40"
                  rx="4"
                  fill="var(--surface)"
                  stroke="var(--axis)"
                  strokeDasharray="4 3"
                  strokeWidth="1.2"
                />
                <text x="26" y="135" fontSize="8.3" fontWeight="650" fill="var(--ink)">
                  {t === 3
                    ? lang === "zh"
                      ? "集群路由优势：KVEvents 广播确定性 SHA-256 块哈希，网关零状态路由"
                      : "Cluster routing upside: KVEvents emit seeded SHA-256 hashes for stateless routing"
                    : lang === "zh"
                      ? "尾块 tok[32..35]（仅 4 token < 16）：未满一整块，暂不生成块哈希"
                      : "Tail tok[32..35] (4 tokens < 16): partial block not hashed until 16 tokens fill"}
                </text>
                <text x="26" y="149" fontSize="7.6" fill="var(--muted)">
                  {t === 3
                    ? "vllm/v1/core/kv_cache_utils.py · ExternalBlockHash"
                    : "block_size = 16 alignment rule"}
                </text>
              </g>
            )}
          </svg>

          <TokenStrip hit={step.vlHit} total={step.vlTotal} lang={lang} />
        </div>
      </div>

      <div className="svv-callout">{step.note[lang]}</div>
    </VizStage>
  );
}
