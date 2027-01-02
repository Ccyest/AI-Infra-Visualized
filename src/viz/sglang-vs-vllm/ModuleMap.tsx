import { useEffect, useRef, useState } from "react";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer, type SimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { MODULES as m, MODULE_ACTIONS as actionsUI } from "./strings";
import "./ModuleMap.css";

const sglVersion = "1.0.1";
const vllmVersion = "0.36.0";
const sgl = `https://github.com/sgl-project/sglang/blob/v${sglVersion}/python/sglang/srt/`;
const vllm = `https://github.com/vllm-project/vllm/blob/v${vllmVersion}/vllm/`;
const decode = sgl + "disaggregation/decode.py";
const connector = vllm + "distributed/kv_transfer/kv_connector/v1/base.py";

const sources = {
  scheduler: [sgl + "managers/scheduler.py#L2453-L2478", "Scheduler.event_loop_normal"],
  policy: [sgl + "managers/schedule_policies/planner.py#L197-L266", "SchedulePlanner.calc_priority"],
  tp: [sgl + "managers/tp_worker.py#L683-L752", "TpModelWorker.forward_batch_generation"],
  runner: [sgl + "model_executor/model_runner.py#L2196-L2233", "ModelRunner.forward"],
  core: [vllm + "v1/engine/core.py#L699-L720", "EngineCore.step"],
  schedule: [vllm + "v1/core/sched/scheduler.py#L802-L827", "Scheduler.schedule"],
  executor: [vllm + "v1/executor/multiproc_executor.py#L429-L440", "MultiprocExecutor.execute_model"],
  worker: [vllm + "v1/worker/gpu_worker.py#L1566-L1590", "Worker.execute_model"],
  gpu: [vllm + "v1/worker/gpu/model_runner.py#L1918-L1945", "GPUModelRunner.execute_model"],
  queue: [decode + "#L4711-L4762", "Scheduler.process_decode_queue"],
  prealloc: [decode + "#L1723-L1740", "DecodePreallocQueue.move_preallocated"],
  pending: [decode + "#L3814-L3837", "DecodeTransferQueue.move_transferred_with_outcomes"],
  receiver: [decode + "#L3732-L3743", "DecodeTransferQueue._poll_with_metadata_gate"],
  admission: [vllm + "v1/core/sched/scheduler.py#L1643-L1701", "Scheduler.schedule"],
  blocks: [vllm + "v1/core/kv_cache_manager.py#L430-L464", "KVCacheManager.allocate_slots"],
  plan: [connector + "#L772-L790", "KVConnectorBase_V1.build_connector_meta"],
  load: [connector + "#L449-L469", "KVConnectorBase_V1.start_load_kv"],
} as const;

interface View {
  lang: Locale;
  transfer: boolean;
}

function Module({ x = 180, y, width = 204, label, source, lang }: {
  x?: number;
  y: number;
  width?: number;
  label: string;
  source: keyof typeof sources;
  lang: Locale;
}) {
  const [url, method] = sources[source];
  return (
    <a href={url} target="_blank" rel="noopener" aria-label={label + " · " + m.source[lang] + " · " + method}>
      <title>{method}</title>
      <rect x={x - width / 2} y={y - 18} width={width} height={36} rx="7" />
      <text x={x} y={y}>{label}</text>
    </a>
  );
}

function Process({ top, bottom, label }: { top: number; bottom: number; label: string }) {
  return (
    <g className="svv-map-process">
      <rect x="2" y={top} width="356" height={bottom - top} rx="12" />
      <text x="16" y={top + 17}>{label}</text>
    </g>
  );
}

// The two traces share milestones, not elapsed time. Each step follows one message.
const forwardSteps = [
  ["priority", "budget"],
  ["ordered", "planned"],
  ["batch", "dispatch"],
  ["pack", "send"],
  ["forward", "forward"],
] as const;

const transferSteps = [
  ["allocate", "allocate"],
  ["reserved", "reserved"],
  ["enqueue", "plan"],
  ["poll", "issue"],
  ["receive", "receive"],
  ["sync", "report"],
  ["admit", "admit"],
] as const;

const FRAMES = 48;

function useFlowPlayer(total: number) {
  const clock = useSimPlayer(total * FRAMES, 32);
  const root = useRef<HTMLDivElement>(null);
  const autoStart = useRef<"visible" | "switch" | null>("visible");
  const reduced = useRef(false);
  const { toggle, seek, reset } = clock;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = media.matches;
    if (!autoStart.current || media.matches) return;
    if (autoStart.current === "switch") {
      autoStart.current = null;
      toggle();
      return;
    }
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.45) return;
      observer.disconnect();
      if (autoStart.current !== "visible") return;
      autoStart.current = null;
      toggle();
    }, { threshold: 0.45 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [toggle]);

  const step = Math.ceil(clock.t / FRAMES);
  const jump = (to: number) => {
    autoStart.current = null;
    seek(to * FRAMES);
  };
  const player: SimPlayer = {
    ...clock,
    total,
    t: step,
    toggle: () => {
      autoStart.current = null;
      if (!clock.playing && step === total) reset();
      toggle();
    },
    stepBy: delta => jump(step + delta),
    seek: jump,
    reset: () => { autoStart.current = null; reset(); },
  };

  function restart() {
    autoStart.current = "switch";
    reset();
  }

  const fraction = clock.t ? (clock.t - (step - 1) * FRAMES) / FRAMES : 0;
  return { root, player, restart, fraction: reduced.current ? 1 : fraction };
}

type Trace = View & { isSgl: boolean; step: number; fraction: number };

function Arrow({ path, tip, kind = "local", active, progress, payload = "call", back = false }: {
  path: string;
  tip: string;
  kind?: "local" | "ipc" | "kv";
  active: boolean;
  progress: number;
  payload?: "call" | "plan" | "batch" | "ready" | "blocks";
  back?: boolean;
}) {
  const position = (p: number) => {
    // Keep a paused message fully visible between the two module borders.
    const t = back ? 1 - p : p;
    const inset = payload === "blocks" ? 0 : payload === "call" ? 8 : 12;
    return {
      offsetPath: 'path("' + path + '")',
      offsetDistance: `calc(${t * 100}% + ${(1 - 2 * t) * inset}px)`,
    };
  };
  return (
    <g className={"svv-map-edge " + kind + (active ? " active" : "")} aria-hidden="true">
      <path d={path} />
      <path transform={tip} d="M-4 -6 L0 0 L4 -6" />
      {active && payload === "blocks" && [0, 1, 2].map(i => {
        const p = progress * 2 - i / 2;
        return p >= 0 && p < 1 && (
          <rect key={i} className="svv-moving-block" style={position(p)} x="-6" y="-5" width="12" height="10" rx="2" />
        );
      })}
      {active && payload !== "blocks" && (
        <g className="svv-message" style={position(progress)}>
          <circle r={payload === "call" ? 6 : 10} />
          {payload === "plan" && <path d="M-4 -4H4 M-4 0H4 M-4 4H1" />}
          {payload === "batch" && <path d="M-4 -4V4 M0 -4V4 M4 -4V4" />}
          {payload === "ready" && <path d="M-5 0l3.5 3.5L5 -4" />}
        </g>
      )}
    </g>
  );
}

function TopRow({ lang, transfer, isSgl, step, fraction }: Trace) {
  const first = isSgl ? (transfer ? "queue" : "scheduler") : (transfer ? "admission" : "core");
  const other = isSgl ? (transfer ? "prealloc" : "policy") : (transfer ? "blocks" : "schedule");
  const right = isSgl ? (transfer ? m.allocate[lang] : "SchedulePlanner") : (transfer ? "KVCacheManager" : "Scheduler");
  const returning = step === 2;
  return (
    <>
      <Module lang={lang} x={81} y={57} width={128} source={first}
        label={!isSgl && !transfer ? "EngineCore" : "Scheduler"} />
      <Module lang={lang} x={265} y={57} width={156} source={other} label={right} />
      <Arrow path="M145 57H187" active={step === 1 || returning} progress={fraction}
        tip={returning ? "translate(145 57) rotate(90)" : "translate(187 57) rotate(-90)"}
        payload={returning ? (transfer ? "ready" : "plan") : "call"} back={returning} />
    </>
  );
}

function Forward({ isSgl, lang, step, fraction }: Trace) {
  return (
    <>
      <Arrow path={isSgl ? "M81 75V108Q81 118 91 118H170Q180 118 180 128V167" :
        "M81 75V89Q81 99 91 99H170Q180 99 180 109V120"}
        tip={isSgl ? "translate(180 167)" : "translate(180 120)"}
        active={step === 3} progress={fraction} payload={isSgl ? "batch" : "plan"} />
      <text x="192" y={isSgl ? 118 : 96}>{isSgl ? "ScheduleBatch" : "SchedulerOutput"}</text>
      {isSgl ? (
        <>
          <Module y={185} lang={lang} source="tp" label="TpModelWorker" />
          <Arrow path="M180 203V319" tip="translate(180 319)" active={step === 5}
            progress={fraction} payload="batch" />
          <text x="195" y="261">ForwardBatch</text>
          {step === 4 && <g className="svv-inputs" aria-hidden="true">
            {[0, 1, 2].map(i => {
              const p = Math.min(1, Math.max(0, 1.7 * fraction - i * 0.34));
              return <rect key={i} x={112 + 24 * i + (61 - 19 * i) * p}
                y={205 + 18 * p} width="4" height="13" rx="1" />;
            })}
          </g>}
          <Module y={337} lang={lang} source="runner" label="ModelRunner" />
        </>
      ) : (
        <>
          <Module y={138} lang={lang} source="executor" label="MultiprocExecutor" />
          <Arrow path="M180 156V241" tip="translate(180 241)" kind="ipc"
            active={step === 4} progress={fraction} payload="plan" />
          <text className="svv-map-rpc" x="195" y="190">RPC</text>
          <Module y={259} lang={lang} source="worker" label="Worker" />
          <Arrow path="M180 277V319" tip="translate(180 319)" active={step === 5}
            progress={fraction} payload="plan" />
          <Module y={337} lang={lang} source="gpu" label="GPUModelRunner" />
        </>
      )}
    </>
  );
}

function Transfer({ isSgl, lang, step, fraction }: Trace) {
  const kind = isSgl ? "local" : "ipc";
  const returned = step === 7;
  const received = step < 5 ? 0 : step > 5 ? 3 : Math.max(0, Math.floor(fraction * 4) - 1);
  return (
    <>
      <Arrow path="M81 75V88Q81 98 91 98H170Q180 98 180 108V120"
        tip={returned ? "translate(81 75) rotate(180)" : "translate(180 120)"}
        active={step === 3 || returned} progress={fraction} back={returned}
        payload={returned ? "ready" : "plan"} />
      <Module y={138} lang={lang} source={isSgl ? "pending" : "plan"}
        label={isSgl ? m.pending[lang] : "KV Connector"} />
      <Arrow path="M157 156V241" tip="translate(157 241)" kind={kind}
        active={step === 4} progress={fraction} payload={isSgl ? "call" : "plan"} />
      <Arrow path="M215 241V156" tip="translate(215 156) rotate(180)" kind={kind}
        active={step === 6} progress={fraction} payload="ready" />
      <text textAnchor="end" x="143" y="190">{isSgl ? "poll()" : m.plan[lang]}</text>
      <text x="229" y="190">{m.done[lang]}</text>
      <Module y={259} lang={lang} source={isSgl ? "receiver" : "load"}
        label={isSgl ? m.receiver[lang] : "KV Connector"} />
      <Arrow path="M180 329V277" tip="translate(180 277) rotate(180)" kind="kv"
        active={step === 5} progress={fraction} payload="blocks" />
      <g className="svv-map-memory">
        <rect x="99" y="329" width="162" height="36" rx="7" />
        {[0, 1, 2].map(i => <rect key={i} x={116 + 9 * i} y="340" width="6" height="14" rx="1" />)}
        <text x="153" y="347">{m.prefill[lang]}</text>
      </g>
      {step >= 2 && <g className="svv-kv-slots" aria-hidden="true">
        {[0, 1, 2].map(i => <rect key={i} className={i < received ? "full" : ""}
          x={296 + 13 * i} y="250" width="10" height="18" rx="2" />)}
      </g>}
    </>
  );
}

function Diagram(props: Trace) {
  const { isSgl, lang, transfer, step, fraction } = props;
  const description = isSgl ? (transfer ? m.sglTransfer : m.sglForward) : (transfer ? m.vlTransfer : m.vlForward);
  const bottom = transfer ? 292 : 371;
  const actions = transfer ? transferSteps : forwardSteps;
  const complete = step === actions.length && fraction === 1;
  const phase = step === 0 ? "intro" : complete && !transfer ? "run" : actions[step - 1][isSgl ? 0 : 1];
  return (
    <div>
      <div className="svv-map-heading">
        <strong>{isSgl ? "SGLang" : "vLLM V1"}</strong>
        <span>{isSgl ? sglVersion : vllmVersion}</span>
        <span className="svv-map-action" aria-live="polite">{actionsUI[phase][lang]}</span>
      </div>
      <svg viewBox="0 0 360 374" role="group" aria-label={description[lang]}>
        <Process top={3} bottom={isSgl ? bottom : 170} label={(isSgl ? m.rank : m.core)[lang]} />
        {!isSgl && <Process top={210} bottom={bottom} label={m.worker[lang]} />}
        <TopRow {...props} />
        {transfer ? <Transfer {...props} /> : <Forward {...props} />}
      </svg>
    </div>
  );
}

export default function ModuleMap({ lang = "zh" }: { lang?: Locale }) {
  const [transfer, setTransfer] = useState(false);
  const { player, fraction, root, restart } = useFlowPlayer(
    transfer ? transferSteps.length : forwardSteps.length,
  );
  const switchView = (value: boolean) => {
    if (value === transfer) return;
    setTransfer(value);
    restart();
  };
  const trace = { lang, transfer, step: player.t, fraction };
  return (
    <VizStage
      className="svv-map"
      title={m.title[lang]}
      lang={lang}
      player={player}
      headExtra={
        <span className="svv-map-switch" role="group" aria-label={m.title[lang]}>
          {[false, true].map(value => (
            <button key={String(value)} type="button" aria-pressed={value === transfer}
              onClick={() => switchView(value)}>{(value ? m.transfer : m.forward)[lang]}</button>
          ))}
        </span>
      }
    >
      <div ref={root} className="svv-map-grid">
        <Diagram {...trace} isSgl />
        <Diagram {...trace} isSgl={false} />
      </div>
      <div className="svv-map-legend">
        <span>{m.local[lang]}</span>
        <span>{m.remote[lang]}</span>
        {transfer && <span>{m.kv[lang]}</span>}
        <small>{actionsUI.scope[lang]}</small>
      </div>
    </VizStage>
  );
}
