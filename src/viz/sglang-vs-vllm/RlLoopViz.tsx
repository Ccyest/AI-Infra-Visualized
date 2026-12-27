import { useState } from "react";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { RL, RL_STEPS } from "./strings";
import "./styles.css";

const EXPERTS = ["E1", "E2", "E5", "E7", "E8", "E11"];

export default function RlLoopViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(RL_STEPS.length - 1, 0.8);
  const [mode, setMode] = useState<"disagg" | "coloc">("disagg");
  const [r3On, setR3On] = useState<boolean>(true);

  const step = RL_STEPS[player.t];
  const t = player.t;
  const note = mode === "disagg" ? step.noteDisagg[lang] : step.noteColoc[lang];

  return (
    <VizStage
      title={RL.title[lang]}
      subtitle={RL.subtitle[lang]}
      player={player}
      lang={lang}
      className="svv-viz"
      headExtra={
        <div className="svv-rl-controls">
          <button
            type="button"
            className={`svv-pill${mode === "disagg" ? " active" : ""}`}
            onClick={() => setMode("disagg")}
          >
            {RL.modeDisagg[lang]}
          </button>
          <button
            type="button"
            className={`svv-pill${mode === "coloc" ? " active" : ""}`}
            onClick={() => setMode("coloc")}
          >
            {RL.modeColoc[lang]}
          </button>
          <button
            type="button"
            className={`svv-pill${r3On ? " accent-active" : ""}`}
            onClick={() => setR3On((v) => !v)}
          >
            {r3On ? RL.r3On[lang] : RL.r3Off[lang]}
          </button>
        </div>
      }
    >
      <div className="svv-callout" style={{ marginTop: 0, marginBottom: "0.7rem" }}>
        <b>{step.phase[lang]}</b>
      </div>

      <div className="svv-dual">
        {/* SGLang + Miles */}
        <div className="svv-lane sglang">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot sglang" />
              {RL.sglangHead[lang]}
            </span>
            <span className="svv-lane-meta">radixark/miles · THUDM/slime</span>
          </div>

          <div className="svv-rl-stage">
            <div className="svv-rl-boxes">
              <div className={`svv-rl-card${t === 0 || t === 3 ? " highlight-sg" : ""}`}>
                <b>{RL.rolloutSide[lang]}</b>
                <span>
                  {t === 0 && "TITO token IDs + zstd routed_experts"}
                  {t === 1 &&
                    (mode === "coloc"
                      ? "release_memory_occupation(tags=['kv','weights'])"
                      : "pause_generation (retract/keep clean)")}
                  {t === 2 &&
                    (mode === "coloc"
                      ? "update_weights_from_ipc (0-copy handle)"
                      : "RDMA target recv (target + MTP draft)")}
                  {t === 3 && "batch_invariant_ops · KL ≈ 1e-4"}
                </span>
              </div>

              <div className={`svv-rl-bridge${t === 2 ? " fast" : ""}`}>
                {t === 0 && "token IDs →"}
                {t === 1 && (mode === "coloc" ? "HBM tags" : "async step")}
                {t === 2 && (mode === "coloc" ? "← CUDA IPC" : "← P2P RDMA")}
                {t === 3 && (r3On ? "R3 exact" : "R3 off")}
              </div>

              <div className={`svv-rl-card${t === 1 || t === 2 ? " highlight-sg" : ""}`}>
                <b>{RL.trainerSide[lang]}</b>
                <span>
                  {t === 0 && "Buffer receives exact token & expert IDs"}
                  {t === 1 && "Megatron / FSDP policy gradient step"}
                  {t === 2 &&
                    (mode === "coloc"
                      ? "Export IPC tensor buckets in-place"
                      : "0-storage meta ModelReplica + weight_loader")}
                  {t === 3 &&
                    (r3On
                      ? "Replay recorded {E2, E7} gates in forward"
                      : "Recompute FP8/BF16 router → {E2, E8} flip")}
                </span>
              </div>
            </div>

            <div className="svv-expert-row">
              <span>{RL.routerTitle[lang]}</span>
              {EXPERTS.map((ex) => {
                const rolloutPicked = ex === "E2" || ex === "E7";
                const trainPicked = r3On
                  ? ex === "E2" || ex === "E7"
                  : ex === "E2" || ex === "E8";
                let cls = "";
                if (rolloutPicked && trainPicked) cls = "match";
                else if (rolloutPicked !== trainPicked) cls = "flip";
                return (
                  <span key={ex} className={`svv-expert-chip ${cls}`}>
                    {ex}
                    {ex === "E7" && !r3On ? " (drop)" : ""}
                    {ex === "E8" && !r3On ? " (flip)" : ""}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Standard / vLLM Ecosystem */}
        <div className="svv-lane vllm">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot vllm" />
              {RL.vllmHead[lang]}
            </span>
            <span className="svv-lane-meta">TRL · OpenRLHF · verl</span>
          </div>

          <div className="svv-rl-stage">
            <div className="svv-rl-boxes">
              <div className={`svv-rl-card${t === 0 || t === 3 ? " highlight-vl" : ""}`}>
                <b>{RL.rolloutSide[lang]}</b>
                <span>
                  {t === 0 && "Default GRPO sampler in HF TRL / OpenRLHF / verl"}
                  {t === 1 &&
                    (mode === "coloc"
                      ? "vLLM V1 sleep(level=1|2) via CuMemAllocator"
                      : "vLLM V1 pause_generation(mode='keep'|'wait')")}
                  {t === 2 &&
                    (mode === "coloc"
                      ? "verl 3D-HybridEngine in-memory reshard"
                      : "NCCL collective broadcast / Ray weight sync")}
                  {t === 3 && "vexact / standard BF16-FP8 importance clip"}
                </span>
              </div>

              <div className="svv-rl-bridge">
                {t === 0 && "OpenAI / Ray"}
                {t === 1 && (mode === "coloc" ? "CuMem sleep" : "Ray async")}
                {t === 2 && (mode === "coloc" ? "← HybridEngine" : "← NCCL bcast")}
                {t === 3 && "PPO clip"}
              </div>

              <div className={`svv-rl-card${t === 1 || t === 2 ? " highlight-vl" : ""}`}>
                <b>{RL.trainerSide[lang]}</b>
                <span>
                  {t === 0 && "Turn-by-turn text prompts risk retokenize drift"}
                  {t === 1 && "DeepSpeed / FSDP / Megatron backward"}
                  {t === 2 &&
                    (mode === "coloc"
                      ? "Wake up tags=['weights'] → reload KV"
                      : "Gather shards before cross-cluster broadcast")}
                  {t === 3 && "Broadest out-of-the-box RL recipe coverage"}
                </span>
              </div>
            </div>

            <div className="svv-kpi-strip">
              <span>
                {lang === "zh" ? (
                  <>
                    生态定位：<b>TRL / OpenRLHF 默认集成 vLLM</b>；<b>Miles / slime 深度共设计 SGLang</b>；<b>verl 双引擎一等支持</b>
                  </>
                ) : (
                  <>
                    Ecosystem split: <b>TRL & OpenRLHF default to vLLM</b>; <b>Miles/slime co-design with SGLang</b>; <b>verl supports both</b>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="svv-callout">{note}</div>
    </VizStage>
  );
}
