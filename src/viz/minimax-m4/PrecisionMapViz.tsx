import { useState } from "react";
import type { Locale } from "../../lib/i18n";
import { Seg, Stage, tone } from "./parts";
import { PREC } from "./strings";
import "./styles.css";

/* 各模块用什么精度(report 2.4.2 与 3.1)。按精度筛选时,匹配项高亮,其余条目变淡。 */

type Precision = "FP4" | "FP8" | "BF16" | "FP16";
type Filter = Precision | "all";
type GroupId = keyof typeof PREC.groups;
type ItemId = keyof typeof PREC.items;

const COLOR: Record<Precision, string> = {
  FP4: "var(--series-2)",
  FP8: "var(--series-1)",
  BF16: "var(--series-3)",
  FP16: "var(--series-4)",
};

const GROUPS: { id: GroupId; items: [ItemId, Precision][] }[] = [
  { id: "index", items: [["indexQk", "FP4"], ["indexScore", "BF16"], ["indexTopk", "FP16"]] },
  { id: "main", items: [["mainQkv", "FP8"], ["mainProj", "FP8"]] },
  { id: "moe", items: [["moeRouted", "FP4"], ["moeShared", "FP8"]] },
  { id: "train", items: [["trainGemm", "BF16"]] },
];

const COUNTS: Record<Precision, number> = {
  FP4: GROUPS.flatMap((g) => g.items).filter(([, p]) => p === "FP4").length,
  FP8: GROUPS.flatMap((g) => g.items).filter(([, p]) => p === "FP8").length,
  BF16: GROUPS.flatMap((g) => g.items).filter(([, p]) => p === "BF16").length,
  FP16: GROUPS.flatMap((g) => g.items).filter(([, p]) => p === "FP16").length,
};

const FILTERS: Filter[] = ["all", "FP4", "FP8", "BF16", "FP16"];

export default function PrecisionMapViz({ lang = "zh" }: { lang?: Locale }) {
  const [filter, setFilter] = useState<Filter>("all");

  return (
    <Stage title={PREC.title[lang]} subtitle={PREC.subtitle[lang]}>
      <div className="m4-controls">
        <Seg
          label={PREC.filterLabel[lang]}
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((value) => ({
            value,
            label: value === "all" ? PREC.all[lang] : `${value} (${COUNTS[value]})`,
          }))}
        />
      </div>
      <div className="m4-prec">
        {GROUPS.map((group) => (
          <section className="m4-prec-group" key={group.id}>
            <h4>{PREC.groups[group.id][lang]}</h4>
            {group.items.map(([item, precision]) => {
              const isMatch = filter !== "all" && filter === precision;
              const isDim = filter !== "all" && filter !== precision;
              return (
                <div
                  className={`m4-prec-item${isMatch ? " is-match" : ""}${isDim ? " is-dim" : ""}`}
                  style={tone(COLOR[precision])}
                  key={item}
                >
                  <span>{PREC.items[item][lang]}</span>
                  <span className="m4-chip" style={tone(COLOR[precision])}>
                    {precision}
                  </span>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </Stage>
  );
}
