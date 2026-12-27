import { useState } from "react";
import VizStage from "../../components/core/VizStage";
import { useSimPlayer } from "../../components/core/useSimPlayer";
import type { Locale } from "../../lib/i18n";
import { ARCH, TOUCH, TOUCH_TASKS } from "./strings";
import "./styles.css";

export default function CodeTouchpointViz({ lang = "zh" }: { lang?: Locale }) {
  const player = useSimPlayer(0);
  const [taskId, setTaskId] = useState<string>(TOUCH_TASKS[0].id);

  const task = TOUCH_TASKS.find((t) => t.id === taskId) ?? TOUCH_TASKS[0];

  const badgeFor = (state: "edit" | "light-edit" | "untouched") => {
    if (state === "edit") return { cls: "edit", text: TOUCH.badgeEdit[lang] };
    if (state === "light-edit") return { cls: "light", text: TOUCH.badgeLight[lang] };
    return { cls: "skip", text: TOUCH.badgeUntouched[lang] };
  };

  return (
    <VizStage
      title={TOUCH.title[lang]}
      subtitle={TOUCH.subtitle[lang]}
      player={player}
      lang={lang}
      className="svv-viz"
    >
      <div className="svv-pills" role="tablist">
        {TOUCH_TASKS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === task.id}
            className={`svv-pill${item.id === task.id ? " active" : ""}`}
            onClick={() => setTaskId(item.id)}
          >
            {item.tab[lang]}
          </button>
        ))}
      </div>

      <div className="svv-callout" style={{ marginBottom: "0.7rem" }}>
        {task.summary[lang]}
      </div>

      <div className="svv-dual">
        <div className="svv-lane sglang">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot sglang" />
              {ARCH.sglangHead[lang]}
            </span>
          </div>

          <div className="svv-touch-list">
            {task.sglangLayers.map((layer) => {
              const b = badgeFor(layer.state);
              return (
                <div key={layer.file} className={`svv-touch-item ${layer.state}`}>
                  <span className={`svv-badge ${b.cls}`}>{b.text}</span>
                  <div>
                    <span className="svv-touch-file">{layer.file}</span>
                    <span className="svv-touch-desc">{layer.desc[lang]}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="svv-kpi-strip">
            <b>{task.sglangKpi[lang]}</b>
          </div>
        </div>

        <div className="svv-lane vllm">
          <div className="svv-lane-head">
            <span className="svv-lane-title">
              <span className="svv-dot vllm" />
              {ARCH.vllmHead[lang]}
            </span>
          </div>

          <div className="svv-touch-list">
            {task.vllmLayers.map((layer) => {
              const b = badgeFor(layer.state);
              return (
                <div key={layer.file} className={`svv-touch-item ${layer.state}`}>
                  <span className={`svv-badge ${b.cls}`}>{b.text}</span>
                  <div>
                    <span className="svv-touch-file">{layer.file}</span>
                    <span className="svv-touch-desc">{layer.desc[lang]}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="svv-kpi-strip">
            <b>{task.vllmKpi[lang]}</b>
          </div>
        </div>
      </div>
    </VizStage>
  );
}
