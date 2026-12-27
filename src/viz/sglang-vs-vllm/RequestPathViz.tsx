import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { FLOW } from "./strings";
import "./styles.css";

const EXECUTE = 5;

function Box({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  return <rect className="svv-process" x={x} y={y} width={width} height={height} rx={10} />;
}

const ingress = "M210 45V56Q210 66 200 66H168Q158 66 158 76V110";
const broadcast = "M158 110H262";
const toCore = "M210 45V86";

function toWorker(sgl: boolean, rank: number) {
  if (sgl) return rank === 0 ? "M158 110V188" : "M262 110V188";
  return rank === 0
    ? "M210 129V138Q210 148 200 148H168Q158 148 158 158V188"
    : "M210 129V138Q210 148 220 148H252Q262 148 262 158V188";
}

function Packet({ path, scheduled = false }: { path?: string; scheduled?: boolean }) {
  return (
    <g
      className={path ? "svv-packet" : undefined}
      transform={path ? undefined : "translate(210 129)"}
      style={path ? { offsetPath: `path("${path}")` } : undefined}
    >
      <circle className="svv-knockout" r="10" />
      {scheduled
        ? <path className="svv-plan" d="M-7 -6H7 M-7 0H7 M-7 6H7" />
        : <circle className="svv-dot" r="6" />}
    </g>
  );
}

// Keep the two payloads separate even when only one engine has fanned out.
function Traffic({ sgl, step }: { sgl: boolean; step: number }) {
  if (step === 0) return <circle className="svv-dot" cx="210" cy="45" r="6" />;
  if (step === EXECUTE) return null;
  if (step === 4) {
    return <>{[0, 1].map(rank => <Packet key={rank} path={toWorker(sgl, rank)} scheduled />)}</>;
  }
  if (!sgl) return step === 3 ? <Packet scheduled /> : <Packet path={toCore} />;
  return (
    <>
      <Packet path={ingress} scheduled={step === 3} />
      {step >= 2 && <Packet path={broadcast} scheduled={step === 3} />}
    </>
  );
}

function Wire({ d, arrow, active }: { d: string; arrow: string; active: boolean }) {
  return (
    <g className={active ? "svv-wire active" : "svv-wire"}>
      <path d={d} />
      <path className="svv-wire-fill" d={d} pathLength={1} />
      <path className="svv-tip" d={arrow} />
    </g>
  );
}

function Gpu({ rank, active }: { rank: number; active: boolean }) {
  const x = rank === 0 ? 98 : 322;
  return (
    <g className={active ? "svv-chip active" : "svv-chip"} transform={`translate(${x} 265)`}>
      <path d="M-36 -20v-4m12 4v-4m12 4v-4m12 4v-4m12 4v-4m12 4v-4m12 4v-4
               M-36 20v4m12 -4v4m12 -4v4m12 -4v4m12 -4v4m12 -4v4m12 -4v4" />
      <rect x="-54" y="-19" width="108" height="38" rx="6" />
      {[0, 1, 2, 3].map((i) => (
        <rect className="svv-core" key={i} x={-40 + (i % 2) * 10} y={-9 + Math.floor(i / 2) * 10}
          width="8" height="8" rx="1.5" style={{ transitionDelay: `${active ? 380 + i * 65 : 0}ms` }} />
      ))}
      <text x="12" y="1">GPU {rank}</text>
    </g>
  );
}

function Schedulers({ step }: { step: number }) {
  return (
    <>
      <Box x={10} y={86} width={172} height={126} />
      <Box x={238} y={86} width={172} height={126} />
      <text x="81" y="111">Scheduler</text>
      <text x="339" y="111">Scheduler</text>
      <Wire d={ingress} arrow="M163 79l-5 5-5-5" active={step >= 1} />
      <Wire d={broadcast} arrow="M204 105l6 5-6 5" active={step >= 2} />
    </>
  );
}

function EngineCore({ step }: { step: number }) {
  return (
    <>
      <Box x={113} y={86} width={194} height={43} />
      <text x="210" y="107">EngineCore</text>
      <Wire d={toCore} arrow="M205 73l5 5 5-5" active={step >= 1} />
    </>
  );
}

function Worker({ rank, sgl, step }: { rank: number; sgl: boolean; step: number }) {
  const left = rank === 0;
  const x = left ? 158 : 262;
  const gpuX = left ? 98 : 322;
  const delta = left ? -10 : 10;
  const dispatch = toWorker(sgl, rank);
  const launch = `M${x} 188V216Q${x} 226 ${x + delta} 226H${gpuX - delta}Q${gpuX} 226 ${gpuX} 236V245`;
  return (
    <>
      {!sgl && <Box x={left ? 10 : 238} y={164} width={172} height={48} />}
      <text x={left ? 81 : 339} y="189">{sgl ? "TpModelWorker" : "Worker"}</text>
      <Wire d={dispatch} arrow={`M${x - 5} ${sgl ? 147 : 168}l5 5 5-5`} active={step >= 4} />
      <Wire d={launch} arrow={left ? "M130 221l-5 5 5 5" : "M290 221l5 5-5 5"} active={step === EXECUTE} />
      <Gpu rank={rank} active={step === EXECUTE} />
    </>
  );
}

function EnginePath({ sgl, step, lang }: { sgl: boolean; step: number; lang: Locale }) {
  return (
    <div className={sgl ? "svv-engine sgl" : "svv-engine v1"}>
      <b>{sgl ? "SGLang" : "vLLM V1"}</b>
      <svg viewBox="0 0 420 296" role="img" aria-label={sgl ? FLOW.sgl[lang] : FLOW.vllm[lang]}>
        <Box x={113} y={3} width={194} height={42} />
        <text x={210} y={25}>{sgl ? "TokenizerManager" : "AsyncLLM"}</text>
        {sgl ? <Schedulers step={step} /> : <EngineCore step={step} />}
        <Worker rank={0} sgl={sgl} step={step} />
        <Worker rank={1} sgl={sgl} step={step} />
        <Traffic sgl={sgl} step={step} />
      </svg>
    </div>
  );
}

export default function RequestPathViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(EXECUTE, 0.85);
  return (
    <VizStage
      title={FLOW.title[lang]}
      lang={lang}
      className="svv-flow"
      player={player}
      headExtra={
        <span className="svv-flow-key">
          <span>{FLOW.request[lang]}</span>
          <span>{FLOW.plan[lang]}</span>
        </span>
      }
    >
      <div className="svv-paths">
        <EnginePath sgl step={player.t} lang={lang} />
        <EnginePath sgl={false} step={player.t} lang={lang} />
      </div>
    </VizStage>
  );
}
