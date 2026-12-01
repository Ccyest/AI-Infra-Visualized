import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { GEMM } from "./strings";
import "./styles.css";

/* C = A · B,一步填一个输出格。状态全部由 t 推导。 */
const A = [
  [1, 0, 2, 1],
  [0, 1, 1, 2],
  [2, 1, 0, 1],
];
const B = [
  [2, 1],
  [1, 0],
  [0, 3],
  [3, 1],
];
const M = A.length;
const K = B.length;
const N = B[0].length;
const TOTAL = M * N;

function dot(i: number, j: number): number {
  return A[i].reduce((sum, a, k) => sum + a * B[k][j], 0);
}

function Matrix({ name, rows, cellClass }: {
  name: string;
  rows: (number | null)[][];
  cellClass: (i: number, j: number) => string;
}) {
  return (
    <div className="kb-matrix">
      <span className="kb-matrix-name">{name}</span>
      <div className="kb-matrix-grid" style={{ gridTemplateColumns: `repeat(${rows[0].length}, 1fr)` }}>
        {rows.map((row, i) => row.map((value, j) => (
          <span className={`kb-cell ${cellClass(i, j)}`} key={`${i}-${j}`}>{value ?? ""}</span>
        )))}
      </div>
    </div>
  );
}

export default function GemmViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(TOTAL, 1.1);
  const { t } = player;
  const active = t > 0;
  const i = active ? Math.floor((t - 1) / N) : -1;
  const j = active ? (t - 1) % N : -1;

  const c = Array.from({ length: M }, (_, row) =>
    Array.from({ length: N }, (_, col) => (row * N + col < t ? dot(row, col) : null)));
  const expression = active
    ? `C[${i}][${j}] = ${A[i].map((a, k) => `${a}·${B[k][j]}`).join(" + ")} = ${dot(i, j)}`
    : GEMM.start[lang];

  return (
    <VizStage title={GEMM.title[lang]} subtitle={GEMM.note[lang]} player={player} lang={lang} className="kb-viz">
      <div className="kb-gemm">
        <Matrix name={`A [${M}×${K}]`} rows={A} cellClass={(row) => (row === i ? "is-read" : "")} />
        <span className="kb-operator" aria-hidden="true">×</span>
        <Matrix name={`B [${K}×${N}]`} rows={B} cellClass={(_, col) => (col === j ? "is-read" : "")} />
        <span className="kb-operator" aria-hidden="true">=</span>
        <Matrix
          name={`C [${M}×${N}]`}
          rows={c}
          cellClass={(row, col) => (row === i && col === j ? "is-write" : c[row][col] === null ? "is-empty" : "")}
        />
      </div>
      <div className="kb-step-desc kb-mono">{expression}</div>
      <div className="viz-footer">
        <div className="viz-stats">
          <span className="viz-stat">{GEMM.done[lang]} <b>{t * K} / {M * N * K}</b></span>
        </div>
      </div>
    </VizStage>
  );
}
