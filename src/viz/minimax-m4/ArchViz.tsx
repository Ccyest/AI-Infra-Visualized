import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { Locale } from "../../lib/i18n";
import { withBase } from "../../lib/paths";
import { C, Stage, tone } from "./parts";
import { ARCH } from "./strings";
import "./styles.css";

/* 模型全貌:在 MiniMax-M4 Technical Report Figure 3 原图上直接预划分 6 个不同颜色的可点击热区,
   点击任意区域即在避开该区域的位置弹出详细说明浮层(窄屏自动落于图下方),不再在图下方罗列折叠行。 */

type ZoneId = keyof typeof ARCH.zones;

interface ZoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex?: number;
  showBadge?: boolean;
  badgeStyle?: CSSProperties;
}

const COLOR: Record<ZoneId, string> = {
  input: C.vision,
  backbone: C.moe,
  lookahead: C.io,
  main: C.main,
  index: C.index,
  draft: "var(--series-5)",
};

const ZONE_ORDER: ZoneId[] = ["input", "backbone", "lookahead", "main", "index", "draft"];

/* Figure 3 (2248 × 1551) 上常驻划分的 6 个色块区域与角标位置(全部落在原图留白处,零遮挡文字) */
const ZONE_RECTS: Record<ZoneId, ZoneRect[]> = {
  input: [
    {
      x: 1.1,
      y: 82.8,
      w: 23.2,
      h: 15.6,
      showBadge: true,
      badgeStyle: { left: "3px", top: "-11px" },
    },
  ],
  backbone: [
    {
      x: 1.3,
      y: 15.9,
      w: 22.1,
      h: 65.9,
      zIndex: 1,
    },
    {
      x: 25.7,
      y: 7.2,
      w: 72.9,
      h: 32.8,
      zIndex: 1,
      showBadge: true,
      badgeStyle: { left: "8px", top: "6px" },
    },
  ],
  lookahead: [
    {
      x: 17.3,
      y: 29.8,
      w: 5.4,
      h: 41.6,
      zIndex: 4,
      showBadge: true,
      badgeStyle: { left: "-1px", top: "-21px" },
    },
  ],
  main: [
    {
      x: 26.8,
      y: 42.8,
      w: 37.8,
      h: 53.9,
      zIndex: 2,
      showBadge: true,
      badgeStyle: { left: "6px", top: "6px" },
    },
  ],
  index: [
    {
      x: 65.8,
      y: 49.4,
      w: 31.2,
      h: 47.3,
      zIndex: 2,
      showBadge: true,
      badgeStyle: { left: "6px", top: "-23px" },
    },
  ],
  draft: [
    {
      x: 1.5,
      y: 3.8,
      w: 21.7,
      h: 11.2,
      zIndex: 2,
      showBadge: true,
      badgeStyle: { left: "3px", top: "-11px" },
    },
  ],
};

/* 桌面端弹出卡片停靠在被点击区域的对侧空白区,保证当前点击的图块 100% 不被遮挡 */
const POPOVER_POS: Record<ZoneId, CSSProperties> = {
  input: { left: "26.2%", bottom: "3.2%" },
  backbone: { left: "26.8%", bottom: "3.2%" },
  lookahead: { left: "27.8%", top: "9.0%" },
  main: { left: "65.6%", top: "7.4%", width: "33.2%" },
  index: { left: "26.2%", bottom: "3.2%" },
  draft: { left: "27.8%", top: "7.6%" },
};

export default function ArchViz({ lang = "zh" }: { lang?: Locale }) {
  const [activeId, setActiveId] = useState<ZoneId | null>(null);
  const [hoverId, setHoverId] = useState<ZoneId | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  const figSrc = withBase("/figures/minimax-m4-arch-fig3.png");

  useEffect(() => {
    if (!zoomOpen && !activeId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (zoomOpen) setZoomOpen(false);
        else setActiveId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen, activeId]);

  const toggleZone = (id: ZoneId) => {
    setActiveId((cur) => (cur === id ? null : id));
  };

  const activeZone = activeId ? ARCH.zones[activeId] : null;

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
        <div
          className={`m4-paper-frame${activeId ? " has-selection" : ""}`}
          onClick={() => setActiveId(null)}
        >
          <div className="m4-paper-canvas">
            <img
              src={figSrc}
              width={2248}
              height={1551}
              alt={ARCH.figAlt[lang]}
              loading="lazy"
              decoding="async"
              className="m4-paper-img"
            />

            {ZONE_ORDER.map((id, idx) => {
              const zone = ARCH.zones[id];
              const isSelected = activeId === id;
              const isHovered = hoverId === id;
              return ZONE_RECTS[id].map((rect, rIdx) => (
                <button
                  key={`${id}-${rIdx}`}
                  type="button"
                  className={`m4-zone-hit${isSelected ? " is-active" : ""}${isHovered ? " is-hover" : ""}`}
                  style={{
                    ...tone(COLOR[id]),
                    left: `${rect.x}%`,
                    top: `${rect.y}%`,
                    width: `${rect.w}%`,
                    height: `${rect.h}%`,
                    zIndex: rect.zIndex ?? 2,
                  }}
                  aria-pressed={isSelected}
                  aria-label={zone.name[lang]}
                  onMouseEnter={() => setHoverId(id)}
                  onMouseLeave={() => setHoverId((cur) => (cur === id ? null : cur))}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleZone(id);
                  }}
                >
                  {rect.showBadge && (
                    <span className="m4-zone-badge" style={rect.badgeStyle}>
                      <span className="m4-zone-badge-num">{idx + 1}</span>
                      <span className="m4-zone-badge-txt">{zone.badge[lang].slice(2)}</span>
                    </span>
                  )}
                </button>
              ));
            })}

            {activeId && activeZone && (
              <div
                className="m4-zone-popover m4-zone-popover-desktop"
                style={{ ...tone(COLOR[activeId]), ...POPOVER_POS[activeId] }}
                role="region"
                aria-label={activeZone.name[lang]}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="m4-pop-head">
                  <div className="m4-pop-titles">
                    <span className="m4-pop-name">{activeZone.name[lang]}</span>
                    <span className="m4-pop-spec">{activeZone.spec[lang]}</span>
                  </div>
                  <button
                    type="button"
                    className="m4-pop-close"
                    aria-label={ARCH.cardClose[lang]}
                    onClick={() => setActiveId(null)}
                  >
                    ×
                  </button>
                </div>
                <div className="m4-pop-body">
                  <div className="m4-pop-row">
                    <span className="m4-arch-tag">{ARCH.fieldLabels.what[lang]}</span>
                    <p>{activeZone.what[lang]}</p>
                  </div>
                  <div className="m4-pop-row">
                    <span className="m4-arch-tag">{ARCH.fieldLabels.why[lang]}</span>
                    <p>{activeZone.why[lang]}</p>
                  </div>
                  <div className="m4-pop-row">
                    <span className="m4-arch-tag">{ARCH.fieldLabels.flow[lang]}</span>
                    <p>{activeZone.flow[lang]}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {activeId && activeZone && (
          <div
            className="m4-zone-popover m4-zone-popover-mobile"
            style={tone(COLOR[activeId])}
            role="region"
            aria-label={activeZone.name[lang]}
          >
            <div className="m4-pop-head">
              <div className="m4-pop-titles">
                <span className="m4-pop-name">{activeZone.name[lang]}</span>
                <span className="m4-pop-spec">{activeZone.spec[lang]}</span>
              </div>
              <button
                type="button"
                className="m4-pop-close"
                aria-label={ARCH.cardClose[lang]}
                onClick={() => setActiveId(null)}
              >
                ×
              </button>
            </div>
            <div className="m4-pop-body">
              <div className="m4-pop-row">
                <span className="m4-arch-tag">{ARCH.fieldLabels.what[lang]}</span>
                <p>{activeZone.what[lang]}</p>
              </div>
              <div className="m4-pop-row">
                <span className="m4-arch-tag">{ARCH.fieldLabels.why[lang]}</span>
                <p>{activeZone.why[lang]}</p>
              </div>
              <div className="m4-pop-row">
                <span className="m4-arch-tag">{ARCH.fieldLabels.flow[lang]}</span>
                <p>{activeZone.flow[lang]}</p>
              </div>
            </div>
          </div>
        )}

        <div className="m4-paper-caption">
          <span>
            {ARCH.sourcePrefix[lang]}
            <a href={ARCH.sourceUrl} target="_blank" rel="noopener noreferrer">
              {ARCH.sourceLink[lang]}
            </a>
            {" · "}
            <span className="m4-click-hint">{ARCH.clickHint[lang]}</span>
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
