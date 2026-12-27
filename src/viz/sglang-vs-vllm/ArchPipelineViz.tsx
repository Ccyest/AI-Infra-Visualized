import { useState } from "react";
import Legend from "../../components/core/Legend";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { ARCH, ARCH_NODES, ARCH_STEPS } from "./strings";
import "./styles.css";

export default function ArchPipelineViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(ARCH_STEPS.length, 0.9);
  const [selectedId, setSelectedId] = useState<string>("sg-sched");

  const stepIdx = player.t === 0 ? 2 : player.t - 1;
  const activeStep = ARCH_STEPS[stepIdx];
  const sgNodes = ARCH_NODES.filter((n) => n.engine === "sglang");
  const vlNodes = ARCH_NODES.filter((n) => n.engine === "vllm");
  const inspected = ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[1];

  return (
    <VizStage
      title={ARCH.title[lang]}
      subtitle={ARCH.subtitle[lang]}
      player={player}
      lang={lang}
      className="svv-viz"
      footer={
        <Legend
          items={[
            {
              label: ARCH.legendSgCpu[lang],
              swatch: { background: "color-mix(in srgb, var(--series-1) 45%, var(--surface))" },
            },
            {
              label: ARCH.legendSgGpu[lang],
              swatch: { background: "color-mix(in srgb, var(--series-3) 50%, var(--surface))" },
            },
            {
              label: ARCH.legendVlCpu[lang],
              swatch: { background: "color-mix(in srgb, var(--series-2) 45%, var(--surface))" },
            },
            {
              label: ARCH.legendVlGpu[lang],
              swatch: { background: "color-mix(in srgb, var(--series-7) 50%, var(--surface))" },
            },
          ]}
        />
      }
    >
      <div className="svv-dual">
        {/* SGLang Lane */}
        <div className="svv-lane sglang">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot sglang" />
              {ARCH.sglangHead[lang]}
            </span>
            <span className="svv-lane-meta">{ARCH.sglangMeta[lang]}</span>
          </div>

          <div className="svv-pipe-chain">
            {sgNodes.map((node, idx) => {
              const isAct = activeStep.sgActive.includes(idx);
              const isSel = selectedId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`svv-node${isAct ? " active-sg" : ""}${isSel ? " selected" : ""}`}
                  onClick={() => setSelectedId(node.id)}
                >
                  <span className="svv-node-role">{node.role[lang]}</span>
                  <span className="svv-node-name">{node.name[lang]}</span>
                  <span className="svv-node-tag">{node.tag}</span>
                </button>
              );
            })}
          </div>

          <div className="svv-stream-box">
            <div className="svv-stream-row">
              <span>{ARCH.cpuRow[lang]}</span>
              <div className="svv-stream-track">
                {ARCH_STEPS.map((st, idx) => {
                  const state = idx < stepIdx ? "done" : idx === stepIdx ? "now" : "future";
                  return (
                    <span key={idx} className={`svv-slot cpu-sg ${state}`}>
                      {st.sgCpu}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="svv-stream-row">
              <span>{ARCH.gpuRow[lang]}</span>
              <div className="svv-stream-track">
                {ARCH_STEPS.map((st, idx) => {
                  const state = idx < stepIdx ? "done" : idx === stepIdx ? "now" : "future";
                  const activeGpu = idx >= 2;
                  return (
                    <span key={idx} className={`svv-slot ${activeGpu ? "gpu-sg" : ""} ${state}`}>
                      {st.sgGpu}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* vLLM V1 Lane */}
        <div className="svv-lane vllm">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot vllm" />
              {ARCH.vllmHead[lang]}
            </span>
            <span className="svv-lane-meta">{ARCH.vllmMeta[lang]}</span>
          </div>

          <div className="svv-pipe-chain">
            {vlNodes.map((node, idx) => {
              const isAct = activeStep.vlActive.includes(idx);
              const isSel = selectedId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`svv-node${isAct ? " active-vl" : ""}${isSel ? " selected" : ""}`}
                  onClick={() => setSelectedId(node.id)}
                >
                  <span className="svv-node-role">{node.role[lang]}</span>
                  <span className="svv-node-name">{node.name[lang]}</span>
                  <span className="svv-node-tag">{node.tag}</span>
                </button>
              );
            })}
          </div>

          <div className="svv-stream-box">
            <div className="svv-stream-row">
              <span>{ARCH.cpuRow[lang]}</span>
              <div className="svv-stream-track">
                {ARCH_STEPS.map((st, idx) => {
                  const state = idx < stepIdx ? "done" : idx === stepIdx ? "now" : "future";
                  return (
                    <span key={idx} className={`svv-slot cpu-vl ${state}`}>
                      {st.vlCpu}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="svv-stream-row">
              <span>{ARCH.gpuRow[lang]}</span>
              <div className="svv-stream-track">
                {ARCH_STEPS.map((st, idx) => {
                  const state = idx < stepIdx ? "done" : idx === stepIdx ? "now" : "future";
                  const activeGpu = idx >= 2;
                  return (
                    <span key={idx} className={`svv-slot ${activeGpu ? "gpu-vl" : ""} ${state}`}>
                      {st.vlGpu}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="svv-inspector">
        <div className="svv-inspector-head">
          <span>
            <b>
              {ARCH.inspectLabel[lang]} · {inspected.name[lang]}
            </b>
          </span>
          <span className="svv-inspector-path">{inspected.path}</span>
        </div>
        <div>{inspected.detail[lang]}</div>
      </div>

      <div className="svv-callout">{activeStep.note[lang]}</div>
    </VizStage>
  );
}
