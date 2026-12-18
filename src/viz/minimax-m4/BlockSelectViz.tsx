import { useState } from "react";
import Legend from "../../components/core/Legend";
import type { Locale } from "../../lib/i18n";
import { Seg, Stage } from "./parts";
import { BLOCK } from "./strings";
import "./styles.css";

/* 同样的读取预算,两种 block 粒度。示意数据,每个轴缩小到 1/8:
   上下文 768 token,预算 64 token。MSA 档 = 32 × 2,MSA2 档 = 4 × 16
   (真实配置 128 × 16 与 16 × 128,粒度同样差 8 倍)。
   展示覆盖率的同时,显式给出「噪声 token 浪费比例」并支持悬停/点击单个 block 查看命中情况。 */

const COLS = 96;
const TOKENS = 768;
const CELL = 8;
const ROW_H = 18;
const PAD = 16;
const W = PAD * 2 + COLS * CELL;
const H = PAD * 2 + (TOKENS / COLS) * ROW_H - 4;

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const SCENES = {
  scattered: [40, 70, 71, 72, 130, 165, 166, 250, 300, 301, 360, 420, 421, 500, 560, 610, 650, 720, 721, 760],
  clustered: [...range(64, 75), ...range(168, 175)],
} as const;

const MODES = {
  coarse: { size: 32, k: 2 },
  fine: { size: 4, k: 16 },
} as const;

type Scene = keyof typeof SCENES;
type Mode = keyof typeof MODES;

function selectBlocks(relevant: readonly number[], size: number, k: number): { selected: Set<number>; counts: Map<number, number> } {
  const counts = new Map<number, number>();
  for (const token of relevant) {
    const block = Math.floor(token / size);
    counts.set(block, (counts.get(block) ?? 0) + 1);
  }
  const ranked = Array.from({ length: TOKENS / size }, (_, block) => block).sort(
    (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a - b,
  );
  return { selected: new Set(ranked.slice(0, k)), counts };
}

const tokenX = (token: number) => PAD + (token % COLS) * CELL;
const tokenY = (token: number) => PAD + Math.floor(token / COLS) * ROW_H;

export default function BlockSelectViz({ lang = "zh" }: { lang?: Locale }) {
  const [mode, setMode] = useState<Mode>("coarse");
  const [scene, setScene] = useState<Scene>("scattered");
  const [hoverBlk, setHoverBlk] = useState<number | null>(null);
  const { size, k } = MODES[mode];
  const relevant = SCENES[scene];
  const { selected, counts } = selectBlocks(relevant, size, k);
  const isRead = (token: number) => selected.has(Math.floor(token / size));
  const covered = relevant.filter(isRead).length;
  const totalRead = k * size;
  const noiseTokens = totalRead - covered;
  const noisePct = Math.round((noiseTokens / totalRead) * 100);
  const pct = Math.round((covered / relevant.length) * 100);
  const blocks = Array.from({ length: TOKENS / size }, (_, block) => block);

  return (
    <Stage
      title={BLOCK.title[lang]}
      subtitle={BLOCK.subtitle[lang]}
      footer={
        <Legend
          items={[
            {
              label: BLOCK.legendSelected[lang],
              swatch: { background: "color-mix(in srgb, var(--series-1) 26%, var(--surface))", border: "1px solid var(--series-1)" },
            },
            { label: BLOCK.legendHit[lang], swatch: { background: "var(--series-1)", borderRadius: "50%" } },
            {
              label: BLOCK.legendMiss[lang],
              swatch: { background: "var(--surface)", border: "2px solid var(--series-8)", borderRadius: "50%" },
            },
          ]}
        />
      }
    >
      <div className="m4-controls">
        <Seg
          label={BLOCK.modeLabel[lang]}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setHoverBlk(null);
          }}
          options={[
            { value: "coarse", label: BLOCK.coarse[lang] },
            { value: "fine", label: BLOCK.fine[lang] },
          ]}
        />
        <Seg
          label={BLOCK.sceneLabel[lang]}
          value={scene}
          onChange={setScene}
          options={[
            { value: "scattered", label: BLOCK.scattered[lang] },
            { value: "clustered", label: BLOCK.clustered[lang] },
          ]}
        />
      </div>
      <div className="m4-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={BLOCK.title[lang]} onMouseLeave={() => setHoverBlk(null)}>
          {blocks.map((block) => {
            const hits = counts.get(block) ?? 0;
            return (
              <rect
                key={`${size}-${block}`}
                className={`m4-blk${selected.has(block) ? " is-sel" : ""}`}
                x={tokenX(block * size) + 0.5}
                y={tokenY(block * size)}
                width={size * CELL - 1}
                height={ROW_H - 5}
                rx={2}
                onMouseEnter={() => setHoverBlk(block)}
              >
                <title>{`Block #${block} (${size} tokens) · ${hits} relevant`}</title>
              </rect>
            );
          })}
          {relevant.map((token) => {
            const hit = isRead(token);
            return (
              <circle
                key={`${scene}-${token}`}
                className={`m4-dot${hit ? " is-hit" : ""}`}
                cx={tokenX(token) + CELL / 2}
                cy={tokenY(token) + (ROW_H - 5) / 2}
                r={hit ? 3.2 : 2.7}
                style={{ pointerEvents: "none" }}
              />
            );
          })}
        </svg>
      </div>
      <div className="m4-readout">
        <span>
          {BLOCK.blocks[lang]}: <b>{k} × {size}</b>
        </span>
        <span>
          {BLOCK.covered[lang]}: <b>{covered} / {relevant.length}</b>
        </span>
        <span className="m4-cov-wrap">
          {BLOCK.coverage[lang]}:
          <span className="m4-cov-track" aria-hidden="true">
            <span className="m4-cov-fill" style={{ width: `${pct}%` }} />
          </span>
          <b>{pct}%</b>
        </span>
        <span>
          {BLOCK.noise[lang]}: <b>{noiseTokens} / {totalRead} ({noisePct}%)</b>
        </span>
        {hoverBlk !== null && (
          <span>
            Block #{hoverBlk}: <b>{counts.get(hoverBlk) ?? 0} / {size}</b>
          </span>
        )}
      </div>
    </Stage>
  );
}
