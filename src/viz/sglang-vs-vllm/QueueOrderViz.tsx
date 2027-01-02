import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { QUEUE as labels } from "./strings";
import "./QueueOrderViz.css";

const arrivals = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"];
const ids = ["A", "B", "C"] as const;
type Id = (typeof ids)[number];

// All three requests are waiting. The cache window covers the entire queue.
// Stable sort keeps arrival order when the policy has no further tie-breaker.
function rankRequests(arrival: string, warm: Id) {
  const requests = ids.map(id => ({
    id,
    online: Number(id !== "A"),
    cached: id === "A" ? 100_000 : id === warm ? 50_000 : 0,
  })).sort((a, b) => arrival.indexOf(a.id) - arrival.indexOf(b.id));

  return [
    { engine: "SGLang", rule: labels.combined, order: [...requests].sort(
      (a, b) => b.online - a.online || b.cached - a.cached,
    ) },
    { engine: "vLLM", rule: labels.priority, order: [...requests].sort(
      (a, b) => b.online - a.online,
    ) },
    { engine: "vLLM", rule: labels.window, order: [...requests].sort(
      (a, b) => b.cached - a.cached,
    ) },
  ];
}

export default function QueueOrderViz({ lang = "zh" }: { lang?: Locale }) {
  const [arrival, setArrival] = useState("ABC");
  const [warm, setWarm] = useState<Id>("C");
  const rows = rankRequests(arrival, warm);

  return (
    <figure className="viz-stage svv-queue">
      <figcaption className="viz-head">
        <span className="viz-title">{labels.title[lang]}</span>
        <label>
          {labels.arrival[lang]}
          <select value={arrival} onChange={event => setArrival(event.target.value)}>
            {arrivals.map(value => <option key={value} value={value}>{[...value].join(" → ")}</option>)}
          </select>
        </label>
        <span role="group" aria-label={labels.warm[lang]}>
          {labels.warm[lang]}
          {(["B", "C"] as const).map(id => (
            <button key={id} type="button" aria-pressed={warm === id} onClick={() => setWarm(id)}>{id}</button>
          ))}
        </span>
      </figcaption>
      <table>
        <thead>
          <tr>
            <th scope="col">{labels.policy[lang]}</th>
            <th scope="col">{labels.order[lang]}</th>
          </tr>
        </thead>
        <tbody aria-live="polite">
          {rows.map(({ engine, rule, order }) => (
            <tr key={rule.en}>
              <th scope="row">{engine} <span>{rule[lang]}</span></th>
              <td>
                <div className="svv-queue-track" role="img"
                  aria-label={order.map(r => r.id + " (" + r.cached + ")").join(" → ")}>
                  {ids.map((id, start) => {
                    const index = order.findIndex(r => r.id === id);
                    const { cached, online } = order[index];
                    return (
                      <div key={id} style={{ transform: "translateX(" + (index - start) * 100 + "%)" }}>
                        <span className={online ? "online" : undefined}>
                          <b>{id}</b> {cached ? cached / 1000 + "k" : 0}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="viz-subtitle">{labels.key[lang]}</div>
    </figure>
  );
}
