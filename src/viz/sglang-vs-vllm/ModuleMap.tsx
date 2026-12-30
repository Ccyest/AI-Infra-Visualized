import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { MODULES as m } from "./strings";
import "./ModuleMap.css";

const sgl = "https://github.com/sgl-project/sglang/blob/v0.5.20/python/sglang/srt/";
const vllm = "https://github.com/vllm-project/vllm/blob/v0.29.0/vllm/";
const decode = sgl + "disaggregation/decode.py";
const connector = vllm + "distributed/kv_transfer/kv_connector/v1/base.py";

const sources = {
  scheduler: [sgl + "managers/scheduler.py#L1909-L1932", "Scheduler.event_loop_normal"],
  policy: [sgl + "managers/schedule_policy.py#L258-L290", "SchedulePolicy.calc_priority"],
  tp: [sgl + "managers/tp_worker.py#L603-L631", "TpModelWorker.forward_batch_generation"],
  runner: [sgl + "model_executor/model_runner.py#L1628-L1679", "ModelRunner.forward"],
  core: [vllm + "v1/engine/core.py#L597-L624", "EngineCore.step"],
  schedule: [vllm + "v1/core/sched/scheduler.py#L503-L527", "Scheduler.schedule"],
  executor: [vllm + "v1/executor/multiproc_executor.py#L340-L352", "MultiprocExecutor.execute_model"],
  worker: [vllm + "v1/worker/gpu_worker.py#L1109-L1176", "Worker.execute_model"],
  gpu: [vllm + "v1/worker/gpu_model_runner.py#L4249-L4290", "GPUModelRunner.execute_model"],
  queue: [decode + "#L2755-L2789", "Scheduler.process_decode_queue"],
  prealloc: [decode + "#L1096-L1144", "DecodePreallocQueue.pop_preallocated"],
  pending: [decode + "#L2331-L2347", "DecodeTransferQueue.pop_transferred"],
  receiver: [decode + "#L2299-L2310", "DecodeTransferQueue._poll_with_metadata_gate"],
  admission: [vllm + "v1/core/sched/scheduler.py#L1069-L1131", "Scheduler.schedule"],
  blocks: [vllm + "v1/core/kv_cache_manager.py#L343-L382", "KVCacheManager.allocate_slots"],
  plan: [connector + "#L485-L541", "KVConnectorBase_V1.build_connector_meta"],
  load: [connector + "#L289-L370", "KVConnectorBase_V1.start_load_kv"],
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

// Every path ends vertically or horizontally. The arrow tip sits on the destination.
function Arrow({ path, tip, kind = "local" }: {
  path: string;
  tip: string;
  kind?: "local" | "ipc" | "kv";
}) {
  return (
    <g className={"svv-map-edge " + kind} aria-hidden="true">
      <path d={path} />
      <path transform={tip} d="M-4 -6 L0 0 L4 -6" />
    </g>
  );
}

function TopRow({ lang, transfer, isSgl }: View & { isSgl: boolean }) {
  const first = isSgl ? (transfer ? "queue" : "scheduler") : (transfer ? "admission" : "core");
  const other = isSgl ? (transfer ? "prealloc" : "policy") : (transfer ? "blocks" : "schedule");
  const right = isSgl ? (transfer ? m.allocate[lang] : "SchedulePolicy") : (transfer ? "KVCacheManager" : "Scheduler");
  return (
    <>
      <Module lang={lang} x={81} y={57} width={128} source={first}
        label={!isSgl && !transfer ? "EngineCore" : "Scheduler"} />
      <Arrow path="M145 57H187" tip="translate(187 57) rotate(-90)" />
      <Module lang={lang} x={265} y={57} width={156} source={other} label={right} />
    </>
  );
}

function Forward({ isSgl, lang }: { isSgl: boolean; lang: Locale }) {
  return (
    <>
      <Arrow path={isSgl ? "M81 75V108Q81 118 91 118H170Q180 118 180 128V167" :
        "M81 75V89Q81 99 91 99H170Q180 99 180 109V120"}
        tip={isSgl ? "translate(180 167)" : "translate(180 120)"} />
      <text x="192" y={isSgl ? 118 : 96}>{isSgl ? "ScheduleBatch" : "SchedulerOutput"}</text>
      {isSgl ? (
        <>
          <Module y={185} lang={lang} source="tp" label="TpModelWorker" />
          <Arrow path="M180 203V319" tip="translate(180 319)" />
          <text x="192" y="261">ForwardBatch</text>
          <Module y={337} lang={lang} source="runner" label="ModelRunner" />
        </>
      ) : (
        <>
          <Module y={138} lang={lang} source="executor" label="MultiprocExecutor" />
          <Arrow path="M180 156V241" tip="translate(180 241)" kind="ipc" />
          <text className="svv-map-rpc" x="192" y="190">RPC</text>
          <Module y={259} lang={lang} source="worker" label="Worker" />
          <Arrow path="M180 277V319" tip="translate(180 319)" />
          <Module y={337} lang={lang} source="gpu" label="GPUModelRunner" />
        </>
      )}
    </>
  );
}

function Transfer({ isSgl, lang }: { isSgl: boolean; lang: Locale }) {
  const kind = isSgl ? "local" : "ipc";
  return (
    <>
      <Arrow path="M81 75V88Q81 98 91 98H170Q180 98 180 108V120" tip="translate(180 120)" />
      <Module y={138} lang={lang} source={isSgl ? "pending" : "plan"}
        label={isSgl ? m.pending[lang] : "KV Connector"} />
      <Arrow path="M157 156V241" tip="translate(157 241)" kind={kind} />
      <Arrow path="M215 241V156" tip="translate(215 156) rotate(180)" kind={kind} />
      <text textAnchor="end" x="143" y="190">{isSgl ? "poll()" : m.plan[lang]}</text>
      <text x="229" y="190">{m.done[lang]}</text>
      <Module y={259} lang={lang} source={isSgl ? "receiver" : "load"}
        label={isSgl ? m.receiver[lang] : "KV Connector"} />
      <Arrow path="M180 329V277" tip="translate(180 277) rotate(180)" kind="kv" />
      <g className="svv-map-memory">
        <rect x="99" y="329" width="162" height="36" rx="7" />
        {[0, 1, 2].map(i => <rect key={i} x={116 + 9 * i} y="340" width="6" height="14" rx="1" />)}
        <text x="153" y="347">{m.prefill[lang]}</text>
      </g>
    </>
  );
}

function Diagram({ isSgl, lang, transfer }: View & { isSgl: boolean }) {
  const description = isSgl ? (transfer ? m.sglTransfer : m.sglForward) : (transfer ? m.vlTransfer : m.vlForward);
  const bottom = transfer ? 292 : 371;
  return (
    <div>
      <div className="svv-map-heading">
        <strong>{isSgl ? "SGLang" : "vLLM V1"}</strong>
        <span>{isSgl ? "0.5.20" : "0.29.0"}</span>
      </div>
      <svg viewBox="0 0 360 374" role="group" aria-label={description[lang]}>
        <Process top={3} bottom={isSgl ? bottom : 170} label={(isSgl ? m.rank : m.core)[lang]} />
        {!isSgl && <Process top={210} bottom={bottom} label={m.worker[lang]} />}
        <TopRow isSgl={isSgl} lang={lang} transfer={transfer} />
        {transfer ? <Transfer isSgl={isSgl} lang={lang} /> : <Forward isSgl={isSgl} lang={lang} />}
      </svg>
    </div>
  );
}

export default function ModuleMap({ lang = "zh" }: { lang?: Locale }) {
  const [transfer, setTransfer] = useState(false);
  return (
    <figure className="viz-stage svv-viz svv-map">
      <figcaption className="svv-line">
        <span className="viz-title">{m.title[lang]}</span>
        <span className="svv-switch" role="group" aria-label={m.title[lang]}>
          {[false, true].map(value => (
            <button key={String(value)} type="button" aria-pressed={value === transfer}
              onClick={() => setTransfer(value)}>{(value ? m.transfer : m.forward)[lang]}</button>
          ))}
        </span>
      </figcaption>
      <div className="svv-map-grid">
        <Diagram isSgl lang={lang} transfer={transfer} />
        <Diagram isSgl={false} lang={lang} transfer={transfer} />
      </div>
      <div className="svv-map-legend">
        <span>{m.local[lang]}</span>
        <span>{m.remote[lang]}</span>
        {transfer && <span>{m.kv[lang]}</span>}
        <small>{m.oneRank[lang]}</small>
      </div>
    </figure>
  );
}
