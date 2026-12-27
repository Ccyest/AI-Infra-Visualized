import { useEffect, useState } from "react";
import type { Locale } from "../../lib/i18n";
import { withBase } from "../../lib/paths";
import { C, Stage, tone } from "./parts";
import { ARCH } from "./strings";
import "./styles.css";

/* 模型全貌:展示 MiniMax-M4 Technical Report Figure 3 官方架构原图(含点击放大预览),
   下方配有 5 个可点击展开/收起的模块说明框;展开或悬停某个模块时,原图对应区域联动高亮。 */

type ModuleId = keyof typeof ARCH.modules;

const MODULE_ORDER: ModuleId[] = ["input", "backbone", "msa2", "lookahead", "draft"];

const COLOR: Record<ModuleId, string> = {
  input: C.vision,
  backbone: C.moe,
  msa2: C.main,
  lookahead: C.index,
  draft: "var(--series-5)",
};

/* Figure 3 (2248 × 1551) 内各模块的百分比框,仅在悬停或展开对应卡片时浮现柔和描边 */
const FIG_REGIONS: Record<ModuleId, { x: number; y: number; w: number; h: number }[]> = {
  input: [{ x: 1.2, y: 82.2, w: 22.6, h: 16.3 }],
  backbone: [
    { x: 1.3, y: 15.8, w: 22.0, h: 66.0 },
    { x: 25.6, y: 7.0, w: 73.0, h: 33.2 },
  ],
  msa2: [{ x: 25.6, y: 41.3, w: 73.0, h: 56.8 }],
  lookahead: [
    { x: 8.8, y: 31.2, w: 13.4, h: 39.2 },
    { x: 65.8, y: 49.5, w: 31.2, h: 48.2 },
  ],
  draft: [{ x: 7.6, y: 3.4, w: 10.2, h: 12.2 }],
};

export default function ArchViz({ lang = "zh" }: { lang?: Locale }) {
  const [openIds, setOpenIds] = useState<ModuleId[]>([]);
  const [focusId, setFocusId] = useState<ModuleId | null>(null);
  const [hoverId, setHoverId] = useState<ModuleId | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  const figSrc = withBase("/figures/minimax-m4-arch-fig3.png");
  const allExpanded = openIds.length === MODULE_ORDER.length;
  const highlightedId = hoverId ?? (focusId && openIds.includes(focusId) ? focusId : openIds[openIds.length - 1] ?? null);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen]);

  const toggleModule = (id: ModuleId) => {
    setOpenIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id);
        if (focusId === id) setFocusId(next[next.length - 1] ?? null);
        return next;
      }
      setFocusId(id);
      return [...prev, id];
    });
  };

  const toggleAll = () => {
    if (allExpanded) {
      setOpenIds([]);
      setFocusId(null);
    } else {
      setOpenIds([...MODULE_ORDER]);
      setFocusId( null );
    }
  };

  return (
    <Stage title={ARCH.title[lang]} subtitle={ARCH.subtitle[lang]}>
      <div className="m4-stats">
        {ARCH.stats.map((stat) => (
          <span className="m4-stat" key={stat.value}>
            <b>{stat.value}</b>
            {stat.label[lang]}
          </span>
        ))}
      </div>

      <div className="m4-paper-wrap">
        <button
          type="button"
          className="m4-paper-btn"
          onClick={() => setZoomOpen(true)}
          aria-label={ARCH.zoomHint[lang]}
        >
          <span className="m4-paper-canvas">
            <img
              src={figSrc}
              width={2248}
              height={1551}
              alt={ARCH.figAlt[lang]}
              loading="lazy"
              decoding="async"
              className="m4-paper-img"
            />
            {highlightedId && !allExpanded &&
              FIG_REGIONS[highlightedId].map((rect, idx) => (
                <span
                  key={`${highlightedId}-${idx}`}
                  className="m4-paper-region"
                  style={{
                    ...tone(COLOR[highlightedId]),
                    left: `${rect.x}%`,
                    top: `${rect.y}%`,
                    width: `${rect.w}%`,
                    height: `${rect.h}%`,
                  }}
                  aria-hidden="true"
                />
              ))}
          </span>
        </button>

        <div className="m4-paper-caption">
          <span>
            {ARCH.sourcePrefix[lang]}
            <a href={ARCH.sourceUrl} target="_blank" rel="noopener noreferrer">
              {ARCH.sourceLink[lang]}
            </a>
          </span>
          <button type="button" className="m4-zoom-link" onClick={() => setZoomOpen(true)}>
            <svg width={13} height={13} viewBox="0 0 16 16" aria-hidden="true">
              <circle cx={6.8} cy={6.8} r={5.2} fill="none" stroke="currentColor" strokeWidth={1.6} />
              <line x1={10.7} y1={10.7} x2={14.5} y2={14.5} stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
              <line x1={6.8} y1={4.5} x2={6.8} y2={9.1} stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />
              <line x1={4.5} y1={6.8} x2={9.1} y2={6.8} stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />
            </svg>
            {ARCH.zoomHint[lang]}
          </button>
        </div>
      </div>

      <div className="m4-guide-bar">
        <span className="m4-guide-hint">{ARCH.guideHeading[lang]}</span>
        <button type="button" className="viz-btn m4-guide-toggle" onClick={toggleAll}>
          {allExpanded ? ARCH.collapseAll[lang] : ARCH.expandAll[lang]}
        </button>
      </div>

      <div className="m4-arch-cards">
        {MODULE_ORDER.map((id, index) => {
          const mod = ARCH.modules[id];
          const isOpen = openIds.includes(id);
          return (
            <div
              key={id}
              className={`m4-arch-card${isOpen ? " is-open" : ""}`}
              style={tone(COLOR[id])}
              onMouseEnter={() => setHoverId(id)}
              onMouseLeave={() => setHoverId((cur) => (cur === id ? null : cur))}
            >
              <button
                type="button"
                className="m4-arch-card-head"
                aria-expanded={isOpen}
                onClick={() => toggleModule(id)}
              >
                <span className="m4-arch-idx" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="m4-arch-main">
                  <span className="m4-arch-name">{mod.name[lang]}</span>
                  <span className="m4-arch-spec">{mod.spec[lang]}</span>
                </span>
                <span className="m4-arch-loc">{mod.loc[lang]}</span>
                <svg
                  className="m4-arch-chev"
                  width={14}
                  height={14}
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                >
                  <polyline
                    points="3.2,5.2 7,9 10.8,5.2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {isOpen && (
                <div className="m4-arch-card-body">
                  <div className="m4-arch-row">
                    <span className="m4-arch-tag">{ARCH.fieldLabels.what[lang]}</span>
                    <p>{mod.what[lang]}</p>
                  </div>
                  <div className="m4-arch-row">
                    <span className="m4-arch-tag">{ARCH.fieldLabels.why[lang]}</span>
                    <p>{mod.why[lang]}</p>
                  </div>
                  <div className="m4-arch-row">
                    <span className="m4-arch-tag">{ARCH.fieldLabels.flow[lang]}</span>
                    <p>{mod.flow[lang]}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {zoomOpen && (
        <div
          className="m4-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={ARCH.title[lang]}
          onClick={() => setZoomOpen(false)}
        >
          <div className="m4-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <div className="m4-lightbox-bar">
              <span>{ARCH.sourceLink[lang]}</span>
              <button type="button" className="viz-btn" onClick={() => setZoomOpen(false)}>
                {ARCH.zoomClose[lang]}
              </button>
            </div>
            <div className="m4-lightbox-scroll">
              <img
                src={figSrc}
                width={2248}
                height={1551}
                alt={ARCH.figAlt[lang]}
                className="m4-lightbox-img"
              />
            </div>
          </div>
        </div>
      )}
    </Stage>
  );
}
