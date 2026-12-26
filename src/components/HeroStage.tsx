import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import type { PortalConfig, PortalTrip } from '../data/registry';
import { isPlainPrimaryClick, prefetchTripDocument } from '../lib/tripNavigation';
import { countTo, prefersReducedMotion } from '../motion/motionKit';
import { Icon } from './Icons';

type HeroStageProps = {
  portal: PortalConfig;
  trips: PortalTrip[];
  telemetry: {
    tripCount: number;
    destinationCount: number;
    placeCount: number;
    clipCount: number;
  };
  onBrowseJourneys: () => void;
  onOpenAtlas: () => void;
  onSelectHeroTrip: (trip: PortalTrip) => void;
  onOpenHeroTrip: (
    trip: PortalTrip,
    href: string,
    sourceEl: HTMLElement | null,
    triggerEl: HTMLElement | null
  ) => void;
};

export function HeroStage({
  portal,
  trips,
  telemetry,
  onBrowseJourneys,
  onOpenAtlas,
  onSelectHeroTrip,
  onOpenHeroTrip,
}: HeroStageProps) {
  const heroRef = useRef<HTMLElement>(null);
  const compassRef = useRef<HTMLDivElement>(null);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [counts, setCounts] = useState(() =>
    prefersReducedMotion()
      ? telemetry
      : { tripCount: 0, destinationCount: 0, placeCount: 0, clipCount: 0 }
  );

  // Show up to 5 configured hero pins so the map stays airy even at 20+ trips.
  const heroPinTrips = useMemo(
    () => trips.filter((trip) => trip.atlas.heroPin !== undefined).slice(0, 5),
    [trips]
  );

  const hoveredTrip = useMemo(
    () => heroPinTrips.find((trip) => trip.slug === hoveredSlug) ?? null,
    [heroPinTrips, hoveredSlug]
  );

  // Smooth first-paint count-up for Hero telemetry figures
  useEffect(() => {
    const stops = [
      countTo(0, telemetry.tripCount, 520, (v) => setCounts((prev) => ({ ...prev, tripCount: v }))),
      countTo(0, telemetry.destinationCount, 580, (v) =>
        setCounts((prev) => ({ ...prev, destinationCount: v }))
      ),
      countTo(0, telemetry.placeCount, 680, (v) => setCounts((prev) => ({ ...prev, placeCount: v }))),
      countTo(0, telemetry.clipCount, 640, (v) => setCounts((prev) => ({ ...prev, clipCount: v }))),
    ];
    return () => stops.forEach((cancel) => cancel());
  }, [telemetry]);

  // Pointer-driven multi-layer cartographic parallax + live brass compass rose bearing + scroll depth glide
  // All geometry cached via ResizeObserver & pointerenter (zero layout reads inside rAF or pointermove!)
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || prefersReducedMotion()) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let targetAngle = -18;
    let currentAngle = -18;
    let rafId = 0;

    const geom = {
      left: 0,
      docTop: 0,
      width: 1,
      height: 1,
      compassDocX: 0,
      compassDocY: 0,
      hasCompass: false,
    };

    const syncGeom = () => {
      const rect = hero.getBoundingClientRect();
      geom.left = rect.left;
      geom.docTop = rect.top + window.scrollY;
      geom.width = Math.max(1, rect.width);
      geom.height = Math.max(1, rect.height);
      const compassEl = compassRef.current;
      if (compassEl) {
        const cRect = compassEl.getBoundingClientRect();
        geom.hasCompass = cRect.width > 0 && cRect.height > 0;
        geom.compassDocX = cRect.left + cRect.width / 2;
        geom.compassDocY = cRect.top + window.scrollY + cRect.height / 2;
      }
    };

    const stepParallax = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      // Shortest-angle delta so the magnetic needle never whips 360deg backwards
      const angleDiff = ((((targetAngle - currentAngle) % 360) + 540) % 360) - 180;
      currentAngle += angleDiff * 0.12;

      hero.style.setProperty('--px', currentX.toFixed(4));
      hero.style.setProperty('--py', currentY.toFixed(4));
      hero.style.setProperty('--compass-deg', `${currentAngle.toFixed(2)}deg`);

      if (
        Math.abs(targetX - currentX) > 0.001 ||
        Math.abs(targetY - currentY) > 0.001 ||
        Math.abs(angleDiff) > 0.08
      ) {
        rafId = window.requestAnimationFrame(stepParallax);
      } else {
        rafId = 0;
      }
    };

    const scheduleParallax = () => {
      if (!rafId) rafId = window.requestAnimationFrame(stepParallax);
    };

    const onPointerEnter = () => {
      if (!finePointer) return;
      syncGeom();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer) return;
      const viewTop = geom.docTop - window.scrollY;
      targetX = ((event.clientX - geom.left) / geom.width - 0.5) * 2;
      targetY = ((event.clientY - viewTop) / geom.height - 0.5) * 2;

      if (geom.hasCompass) {
        const cy = geom.compassDocY - window.scrollY;
        const rad = Math.atan2(event.clientY - cy, event.clientX - geom.compassDocX);
        // Needle points north at 0deg, so add 90deg offset from +X axis
        targetAngle = (rad * 180) / Math.PI + 90;
      }
      scheduleParallax();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      targetAngle = -18;
      scheduleParallax();
    };

    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        const progress = Math.min(1, Math.max(0, (window.scrollY - geom.docTop) / geom.height));
        hero.style.setProperty('--hero-scroll', progress.toFixed(4));
      });
    };

    syncGeom();
    onScroll();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncGeom);
      ro.observe(hero);
    }

    hero.addEventListener('pointerenter', onPointerEnter, { passive: true });
    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncGeom, { passive: true });

    return () => {
      hero.removeEventListener('pointerenter', onPointerEnter);
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncGeom);
      ro?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
    };
  }, []);

  // Compute live glowing SVG rhumb-line arc purely over the illustrated map half
  const activeRhumbArc = useMemo(() => {
    if (!hoveredTrip?.atlas.heroPin) return null;
    const hoveredIdx = heroPinTrips.findIndex((trip) => trip.slug === hoveredTrip.slug);
    const neighborTrip =
      heroPinTrips.length > 1
        ? heroPinTrips[hoveredIdx > 0 ? hoveredIdx - 1 : 1]
        : null;

    const startX = neighborTrip?.atlas.heroPin ? neighborTrip.atlas.heroPin.x * 10 : 620;
    const startY = neighborTrip?.atlas.heroPin ? neighborTrip.atlas.heroPin.y * 6 : 450;
    const endX = hoveredTrip.atlas.heroPin.x * 10;
    const endY = hoveredTrip.atlas.heroPin.y * 6;
    const dist = Math.hypot(endX - startX, endY - startY);
    const arcLift = Math.min(110, Math.max(46, dist * 0.28));
    const ctrlX = (startX + endX) / 2;
    const ctrlY = Math.max(44, Math.min(startY, endY) - arcLift);
    const length = Math.round(
      Math.hypot(ctrlX - startX, ctrlY - startY) + Math.hypot(endX - ctrlX, endY - ctrlY)
    );
    return {
      d: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`,
      length,
      accent: hoveredTrip.theme.accent,
      startX,
      startY,
      endX,
      endY,
    };
  }, [heroPinTrips, hoveredTrip]);

  const handleStampClick = (event: MouseEvent<HTMLAnchorElement>, trip: PortalTrip) => {
    const primaryHref = trip.links[0]?.href ?? trip.mountPath;
    if (trip.siteMode !== 'mounted' || !isPlainPrimaryClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenHeroTrip(trip, primaryHref, event.currentTarget, event.currentTarget);
  };

  return (
    <section className="heroStage" id="top" ref={heroRef}>
      <div aria-hidden="true" className="heroBackdrop" />
      <div aria-hidden="true" className="heroVignette" />
      <div aria-hidden="true" className="heroPlateFrame" />

      {/* Live Pointer-Tracking Brass Compass Rose Watermark (pure vector geometry, zero sub-12px text nodes) */}
      <div aria-hidden="true" className="heroCompassRose" ref={compassRef}>
        <svg fill="none" viewBox="0 0 112 112">
          <circle cx="56" cy="56" r="50" stroke="currentColor" strokeDasharray="2 4" strokeWidth="1" opacity="0.52" />
          <circle cx="56" cy="56" r="42" stroke="currentColor" strokeWidth="1.2" opacity="0.72" />
          <circle cx="56" cy="56" r="14" stroke="currentColor" strokeWidth="0.9" opacity="0.35" />
          <path d="M56 10v7M56 95v7M10 56h7M95 56h7" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
          <path d="M23.5 23.5l5 5M83.5 83.5l5 5M88.5 23.5l-5 5M28.5 83.5l-5 5" stroke="currentColor" strokeWidth="0.9" opacity="0.45" />
          {/* Cardinal geometric engraved pointers (North vermilion chevron + E/S/W brass diamonds) */}
          <polygon points="56,16 59.5,24 56,22.2 52.5,24" fill="#a82b1d" opacity="0.9" />
          <polygon points="94,56 89,58.5 87.5,56 89,53.5" fill="currentColor" opacity="0.7" />
          <polygon points="56,94 58.5,89 56,87.5 53.5,89" fill="currentColor" opacity="0.7" />
          <polygon points="18,56 23,58.5 24.5,56 23,53.5" fill="currentColor" opacity="0.7" />
          <g className="heroCompassNeedle">
            <polygon points="56,24 60.5,56 56,62 51.5,56" fill="#a82b1d" />
            <polygon points="56,88 60.5,56 56,50 51.5,56" fill="currentColor" opacity="0.6" />
            <circle cx="56" cy="56" r="3.4" fill="#fcf8f0" stroke="#a82b1d" strokeWidth="1.4" />
          </g>
        </svg>
      </div>

      {/* Live Glowing Rhumb Arc SVG Overlay on Hero Pin Hover/Focus */}
      <svg
        aria-hidden="true"
        className="heroRhumbSvg"
        preserveAspectRatio="none"
        viewBox="0 0 1000 600"
      >
        {activeRhumbArc && (
          <g key={hoveredTrip?.slug}>
            <path
              className="heroRhumbGlow"
              d={activeRhumbArc.d}
              style={{ stroke: activeRhumbArc.accent }}
            />
            <path
              className="heroRhumbStroke"
              d={activeRhumbArc.d}
              style={
                {
                  stroke: activeRhumbArc.accent,
                  '--rhumb-len': activeRhumbArc.length,
                } as CSSProperties
              }
            />
            <circle
              className="heroRhumbOrigin"
              cx={activeRhumbArc.startX}
              cy={activeRhumbArc.startY}
              r={4.5}
              style={{ fill: activeRhumbArc.accent }}
            />
          </g>
        )}
      </svg>

      <div className="heroMain sectionInner">
        <div className="heroCopy">
          <span className="sectionKicker">{portal.brand.eyebrow}</span>
          <h1 className="heroTitleMask">
            <span className="heroTitleReveal">{portal.brand.name}</span>
          </h1>
          <div className="heroSubCopy">
            <p className="heroSubtitle">{portal.brand.englishTitle}</p>
            <p className="heroLede">{portal.brand.lede}</p>
          </div>
          <div className="heroActions">
            <a
              className="btnPrimary"
              draggable={false}
              href="#journeys"
              onClick={(event) => {
                event.preventDefault();
                onBrowseJourneys();
              }}
            >
              翻开卷册 <Icon name="arrow" />
            </a>
            <button className="btnSecondary" onClick={onOpenAtlas} type="button">
              <Icon name="map" /> 查看地图
            </button>
          </div>
        </div>
      </div>

      {heroPinTrips.length > 0 && (
        <div aria-label="旅程地标快捷入口" className="heroPinsLayer">
          {heroPinTrips.map((trip) => {
            const pin = trip.atlas.heroPin!;
            const isHovered = hoveredSlug === trip.slug;
            const primaryHref = trip.links[0]?.href ?? trip.mountPath;
            return (
              <div
                className={`heroPinAnchor${isHovered ? ' isHovered' : ''}`}
                key={trip.slug}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setHoveredSlug((prev) => (prev === trip.slug ? null : prev));
                  }
                }}
                onFocus={() => {
                  setHoveredSlug(trip.slug);
                  prefetchTripDocument(primaryHref);
                }}
                onMouseEnter={() => {
                  setHoveredSlug(trip.slug);
                  prefetchTripDocument(primaryHref);
                }}
                onMouseLeave={() => setHoveredSlug((prev) => (prev === trip.slug ? null : prev))}
                style={
                  {
                    left: `${pin.x}%`,
                    top: `${pin.y}%`,
                    '--pin-accent': trip.theme.accent,
                  } as CSSProperties
                }
              >
                {/* Interactive Clickable Postage-Stamp Polaroid Card (direct 3D book-open!) */}
                <a
                  aria-label={`直接展卷《${trip.catalog.localTitle}》`}
                  className="heroPinStampCard"
                  draggable={false}
                  href={primaryHref}
                  onClick={(event) => handleStampClick(event, trip)}
                  rel={trip.siteMode === 'external' ? 'noreferrer' : undefined}
                  target={trip.siteMode === 'external' ? '_blank' : undefined}
                >
                  <img
                    alt=""
                    decoding="async"
                    height={68}
                    loading="lazy"
                    sizes="(max-width: 980px) 1px, 160px"
                    src={trip.media.cover.src}
                    srcSet={trip.media.cover.srcSet}
                    width={54}
                  />
                  <span className="heroPinStampInfo">
                    <small>{trip.catalog.displayDate}</small>
                    <strong>{trip.catalog.editionLabel ?? trip.catalog.localTitle}</strong>
                    <em>轻点直达此卷 ↗</em>
                  </span>
                </a>

                <button
                  aria-label={`在地图上查看${trip.atlas.label}：${trip.catalog.localTitle}`}
                  className={`heroPinBtn${isHovered ? ' isHovered' : ''}`}
                  onClick={() => onSelectHeroTrip(trip)}
                  type="button"
                >
                  <span aria-hidden="true" className="heroPinDot" />
                  <span>{trip.atlas.label}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="heroFooterBar">
        <div className="sectionInner heroFooterInner">
          <div aria-label="地图册收录概览" className="heroTelemetry">
            <span className="heroTelemetryItem">
              已装订 <strong>{counts.tripCount}</strong> 卷行笺
            </span>
            <span aria-hidden="true" className="heroTelemetryDivider" />
            <span className="heroTelemetryItem">
              <strong>{counts.destinationCount}</strong> 处目的地
            </span>
            <span aria-hidden="true" className="heroTelemetryDivider" />
            <span className="heroTelemetryItem">
              <strong>{counts.placeCount}</strong> 处停靠点
            </span>
            <span aria-hidden="true" className="heroTelemetryDivider" />
            <span className="heroTelemetryItem">
              <strong>{counts.clipCount}</strong> 幕光影
            </span>
          </div>
          <a
            aria-label="向下翻阅精选卷册"
            className="heroDownCue"
            draggable={false}
            href="#journeys"
            onClick={(event) => {
              event.preventDefault();
              onBrowseJourneys();
            }}
          >
            <span>向下翻阅</span>
            <Icon name="arrow" />
          </a>
        </div>
      </div>
    </section>
  );
}
