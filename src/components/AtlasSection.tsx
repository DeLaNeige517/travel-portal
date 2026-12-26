import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import type { PortalConfig, PortalTrip } from '../data/registry';
import {
  ATLAS_VIEWBOX,
  buildAtlasClusters,
  buildAtlasRouteArcs,
  toAtlasSvgCoords,
  type AtlasPanelMode,
} from '../lib/atlasPanel';
import { isPlainPrimaryClick, prefetchTripDocument } from '../lib/tripNavigation';
import {
  getVisibleDisclosure,
  prefersReducedMotion,
  sampleQuadraticBezier,
} from '../motion/motionKit';
import { Icon } from './Icons';

type AtlasSectionProps = {
  portal: PortalConfig;
  orderedTrips: PortalTrip[];
  activeTrip: PortalTrip;
  panelMode: AtlasPanelMode;
  onShowOverview: () => void;
  onSelectTrip: (slug: string, showPostcard?: boolean) => void;
  onOpenTrip: (
    trip: PortalTrip,
    href: string,
    sourceEl: HTMLElement | null,
    triggerEl: HTMLElement | null
  ) => void;
};

export function AtlasSection({
  portal,
  orderedTrips,
  activeTrip,
  panelMode,
  onShowOverview,
  onSelectTrip,
  onOpenTrip,
}: AtlasSectionProps) {
  const stageRef = useRef<HTMLElement>(null);
  const postcardRef = useRef<HTMLDivElement>(null);
  const postcardRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(
    null
  );
  const timelineListRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasBookmarkMeasuredRef = useRef(false);
  const beaconGroupRef = useRef<SVGGElement>(null);
  const beaconTailRef = useRef<SVGCircleElement>(null);
  const beaconMidRef = useRef<SVGCircleElement>(null);
  const beaconHaloRef = useRef<SVGCircleElement>(null);
  const beaconCoreRef = useRef<SVGCircleElement>(null);
  const tiltRafRef = useRef<number>(0);
  const tiltStateRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0, gx: 50, gy: 45 });

  const [activeStopIdx, setActiveStopIdx] = useState<number>(0);
  const [bookmarkBar, setBookmarkBar] = useState<{
    y: number;
    height: number;
    ready: boolean;
    animated: boolean;
  }>({
    y: 0,
    height: 24,
    ready: false,
    animated: false,
  });

  useEffect(() => {
    setActiveStopIdx(0);
    postcardRectRef.current = null;
  }, [activeTrip.slug]);

  useEffect(() => {
    return () => {
      if (tiltRafRef.current) window.cancelAnimationFrame(tiltRafRef.current);
    };
  }, []);

  const atlasPoints = useMemo(
    () =>
      orderedTrips.map((trip) => ({
        id: trip.slug,
        destinationId: trip.destination.id,
        label: trip.atlas.label,
        x: trip.atlas.coordinates.x,
        y: trip.atlas.coordinates.y,
        labelAlign: trip.atlas.labelAlign,
      })),
    [orderedTrips]
  );

  const clusters = useMemo(() => buildAtlasClusters(atlasPoints), [atlasPoints]);
  const routeArcs = useMemo(() => buildAtlasRouteArcs(atlasPoints), [atlasPoints]);

  const tripsByYear = useMemo(() => {
    const groups = new Map<string, PortalTrip[]>();
    for (const trip of orderedTrips) {
      const year = trip.catalog.startDate.slice(0, 4);
      const bucket = groups.get(year);
      if (bucket) {
        bucket.push(trip);
      } else {
        groups.set(year, [trip]);
      }
    }
    return Array.from(groups.entries());
  }, [orderedTrips]);

  const activeCluster = useMemo(
    () => clusters.find((cluster) => cluster.memberIds.includes(activeTrip.slug)) ?? null,
    [activeTrip.slug, clusters]
  );

  const clusterMembers = useMemo(() => {
    if (!activeCluster || activeCluster.count < 2) return [];
    return activeCluster.memberIds
      .map((slug) => orderedTrips.find((trip) => trip.slug === slug))
      .filter((trip): trip is PortalTrip => Boolean(trip));
  }, [activeCluster, orderedTrips]);

  // Pure-GPU sliding vertical bookmark bar (snaps on mount/resize, glides on trip selection)
  useEffect(() => {
    const syncBookmark = (allowAnimate: boolean) => {
      const listEl = timelineListRef.current;
      const rowEl = rowRefs.current[activeTrip.slug];
      if (!listEl || !rowEl) return;
      const listRect = listEl.getBoundingClientRect();
      const rowRect = rowEl.getBoundingClientRect();
      const shouldAnimate = allowAnimate && hasBookmarkMeasuredRef.current;
      hasBookmarkMeasuredRef.current = true;
      setBookmarkBar({
        y: Math.round(rowRect.top - listRect.top + listEl.scrollTop + 8),
        height: Math.max(24, Math.round(rowRect.height - 16)),
        ready: true,
        animated: shouldAnimate,
      });
    };

    syncBookmark(true);
    const onResize = () => syncBookmark(false);
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && timelineListRef.current) {
      ro = new ResizeObserver(onResize);
      ro.observe(timelineListRef.current);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [activeTrip.slug, orderedTrips.length]);

  // Traveling luminous spark driven directly via SVG DOM refs inside rAF (0 React re-renders during flight)
  useEffect(() => {
    const hideBeacon = () => {
      if (beaconGroupRef.current) {
        beaconGroupRef.current.style.opacity = '0';
      }
    };

    if (panelMode !== 'overview' || prefersReducedMotion()) {
      hideBeacon();
      return;
    }

    const activeArc =
      routeArcs.find((arc) => arc.toId === activeTrip.slug) ??
      routeArcs.find((arc) => arc.fromId === activeTrip.slug);
    if (!activeArc) {
      hideBeacon();
      return;
    }

    const fromPt = atlasPoints.find((p) => p.id === activeArc.fromId);
    const toPt = atlasPoints.find((p) => p.id === activeArc.toId);
    if (!fromPt || !toPt) {
      hideBeacon();
      return;
    }

    const p0 = toAtlasSvgCoords(fromPt);
    const p1 = toAtlasSvgCoords(toPt);
    const reverse = activeArc.fromId === activeTrip.slug;
    const startPt = reverse ? { x: p1.cx, y: p1.cy } : { x: p0.cx, y: p0.cy };
    const endPt = reverse ? { x: p0.cx, y: p0.cy } : { x: p1.cx, y: p1.cy };
    const ctrl = { x: activeArc.midX, y: activeArc.midY };

    let rafId = 0;
    const startTime = performance.now();
    const duration = 760;

    const setCirclePos = (el: SVGCircleElement | null, pt: { x: number; y: number }) => {
      if (!el) return;
      el.setAttribute('cx', pt.x.toFixed(1));
      el.setAttribute('cy', pt.y.toFixed(1));
    };

    const tick = (now: number) => {
      const raw = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - raw, 3);
      const head = sampleQuadraticBezier(startPt, ctrl, endPt, eased);
      const mid = sampleQuadraticBezier(startPt, ctrl, endPt, Math.max(0, eased - 0.045));
      const tail = sampleQuadraticBezier(startPt, ctrl, endPt, Math.max(0, eased - 0.09));

      setCirclePos(beaconTailRef.current, tail);
      setCirclePos(beaconMidRef.current, mid);
      setCirclePos(beaconHaloRef.current, head);
      setCirclePos(beaconCoreRef.current, head);

      if (beaconGroupRef.current) {
        const fadeOut = raw > 0.85 ? (1 - raw) / 0.15 : 1;
        beaconGroupRef.current.style.opacity = raw < 0.995 ? fadeOut.toFixed(3) : '0';
      }

      if (raw < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      hideBeacon();
    };
  }, [activeTrip.slug, atlasPoints, panelMode, routeArcs]);

  // Subtle 3D perspective tilt (<= 3.5deg ceiling) + optical sheen on Postcard (rect cached on pointerenter)
  const runPostcardTilt = () => {
    const el = postcardRef.current;
    if (!el) {
      tiltRafRef.current = 0;
      return;
    }
    const s = tiltStateRef.current;
    s.cx += (s.tx - s.cx) * 0.14;
    s.cy += (s.ty - s.cy) * 0.14;
    el.style.setProperty('--atlas-tx', `${s.cx.toFixed(2)}deg`);
    el.style.setProperty('--atlas-ty', `${s.cy.toFixed(2)}deg`);
    el.style.setProperty('--atlas-gx', `${s.gx.toFixed(1)}%`);
    el.style.setProperty('--atlas-gy', `${s.gy.toFixed(1)}%`);

    if (Math.abs(s.tx - s.cx) > 0.03 || Math.abs(s.ty - s.cy) > 0.03) {
      tiltRafRef.current = window.requestAnimationFrame(runPostcardTilt);
    } else {
      tiltRafRef.current = 0;
    }
  };

  const handlePostcardEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      postcardRectRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
    }
  };

  const handlePostcardMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = postcardRectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
    tiltStateRef.current.tx = -ny * 6.4;
    tiltStateRef.current.ty = nx * 6.8;
    tiltStateRef.current.gx = (nx + 0.5) * 100;
    tiltStateRef.current.gy = (ny + 0.5) * 100;
    if (!tiltRafRef.current) {
      tiltRafRef.current = window.requestAnimationFrame(runPostcardTilt);
    }
  };

  const handlePostcardLeave = () => {
    postcardRectRef.current = null;
    tiltStateRef.current.tx = 0;
    tiltStateRef.current.ty = 0;
    if (!tiltRafRef.current && postcardRef.current) {
      tiltRafRef.current = window.requestAnimationFrame(runPostcardTilt);
    }
  };

  const primaryHref = activeTrip.links[0]?.href ?? activeTrip.mountPath;
  const visibleDisclosure = getVisibleDisclosure(activeTrip.disclosure.routePreviewText);
  const currentStopLabel = activeTrip.atlas.stops[activeStopIdx] ?? activeTrip.atlas.stops[0] ?? '';

  const handleOpenClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (activeTrip.siteMode !== 'mounted' || !isPlainPrimaryClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenTrip(activeTrip, primaryHref, stageRef.current, event.currentTarget);
  };

  return (
    <section className="atlasSection paperBand" id="atlas">
      <div className="sectionInner">
        <div className="sectionHeader" data-hairline-reveal>
          <div>
            <span className="sectionKicker">ROUTES & CHRONOLOGY</span>
            <h2>旅程地图与时间线</h2>
          </div>
          <p>按经纬落点与时间顺序回看每一次远行；同一目的地的多次重访自动聚合成卷。</p>
          <span aria-hidden="true" className="atlasStamp">
            行笺
            <br />
            地图册
          </span>
        </div>

        <div className="atlasLayout" id="timeline">
          <figure className="mapStage" ref={stageRef}>
            <div className="mapStageToolbar">
              <button
                aria-controls="atlas-panel-visual"
                aria-pressed={panelMode === 'overview'}
                className="mapModeBtn"
                onClick={onShowOverview}
                type="button"
              >
                <Icon name="compass" />
                <span>{panelMode === 'overview' ? '总览地图' : '返回总览地图'}</span>
              </button>
            </div>

            {panelMode === 'overview' ? (
              <div className="atlasVisualLayer" id="atlas-panel-visual" key="overview">
                <img
                  alt={portal.media.overviewMap.alt}
                  decoding="async"
                  height={portal.media.overviewMap.height}
                  loading="lazy"
                  sizes="(max-width: 640px) calc(100vw - 36px), (max-width: 1020px) calc(100vw - 48px), 860px"
                  src={portal.media.overviewMap.src}
                  srcSet={portal.media.overviewMap.srcSet}
                  width={portal.media.overviewMap.width}
                />

                <svg
                  aria-hidden="true"
                  className="atlasSvgOverlay"
                  preserveAspectRatio="none"
                  viewBox={`0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`}
                >
                  {routeArcs.map((arc) => {
                    const isConnected =
                      arc.fromId === activeTrip.slug || arc.toId === activeTrip.slug;
                    const dashStyle = {
                      strokeDasharray: arc.length,
                      strokeDashoffset: isConnected ? 0 : arc.length,
                      opacity: isConnected ? 1 : 0,
                    };
                    return (
                      <g key={arc.id}>
                        <path className="atlasArcBase" d={arc.d} />
                        <path className="atlasArcHalo" d={arc.d} style={dashStyle} />
                        <path className="atlasArcActive" d={arc.d} style={dashStyle} />
                      </g>
                    );
                  })}
                  <g className="atlasBeaconGroup" ref={beaconGroupRef}>
                    <circle className="atlasBeaconTail" cx={0} cy={0} r={3} ref={beaconTailRef} />
                    <circle className="atlasBeaconMid" cx={0} cy={0} r={5} ref={beaconMidRef} />
                    <circle className="atlasBeaconHalo" cx={0} cy={0} r={12} ref={beaconHaloRef} />
                    <circle className="atlasBeaconCore" cx={0} cy={0} r={4.5} ref={beaconCoreRef} />
                  </g>
                </svg>

                {clusters.map((cluster, index) => {
                  const isActive = cluster.memberIds.includes(activeTrip.slug);
                  const targetSlug = isActive
                    ? activeTrip.slug
                    : cluster.memberIds[cluster.memberIds.length - 1];
                  const firstTrip = orderedTrips.find((t) => t.slug === targetSlug);

                  return (
                    <div
                      className={`atlasMarkerAnchor${isActive ? ' isActive' : ''}`}
                      data-align={cluster.labelAlign}
                      key={cluster.id}
                      style={
                        {
                          left: `${cluster.x}%`,
                          top: `${cluster.y}%`,
                          '--pin-accent': firstTrip?.theme.accent ?? 'var(--atlas-pine)',
                        } as CSSProperties
                      }
                    >
                      {isActive && (
                        <>
                          <span
                            aria-hidden="true"
                            className="atlasPinRipple"
                            key={`ripple-${activeTrip.slug}`}
                          />
                          <span
                            aria-hidden="true"
                            className="atlasPinRippleOuter"
                            key={`ripple-outer-${activeTrip.slug}`}
                          />
                        </>
                      )}
                      <button
                        aria-label={
                          cluster.count > 1
                            ? `查看${cluster.label}（共 ${cluster.count} 卷）`
                            : `查看${cluster.label}旅程`
                        }
                        aria-pressed={isActive}
                        className="atlasPinBtn"
                        onClick={() => onSelectTrip(targetSlug, true)}
                        type="button"
                      >
                        {index + 1}
                      </button>
                      <span aria-hidden="true" className="atlasPinLabel">
                        {cluster.label}
                        {cluster.count > 1 && (
                          <span className="atlasClusterCount">{cluster.count} 卷</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                aria-live="polite"
                className="atlasPostcard"
                id="atlas-panel-visual"
                key={activeTrip.slug}
                onPointerEnter={handlePostcardEnter}
                onPointerLeave={handlePostcardLeave}
                onPointerMove={handlePostcardMove}
                ref={postcardRef}
                style={
                  {
                    '--trip-accent': activeTrip.theme.accent,
                    '--trip-surface': activeTrip.theme.surface,
                    '--iris-x': `${activeTrip.atlas.coordinates.x}%`,
                    '--iris-y': `${activeTrip.atlas.coordinates.y}%`,
                  } as CSSProperties
                }
              >
                <img
                  alt={activeTrip.media.routePreview.alt}
                  className="atlasPostcardImage"
                  decoding="async"
                  height={activeTrip.media.routePreview.height}
                  sizes="(max-width: 640px) calc(100vw - 36px), (max-width: 1020px) calc(100vw - 48px), 860px"
                  src={activeTrip.media.routePreview.src}
                  srcSet={activeTrip.media.routePreview.srcSet}
                  width={activeTrip.media.routePreview.width}
                />
                <span aria-hidden="true" className="atlasPostcardScrim" />
                <span aria-hidden="true" className="atlasPostcardGlint" />

                {clusterMembers.length > 1 && (
                  <div
                    aria-label={`${activeTrip.destination.name}同地重访卷册切换`}
                    className="atlasEditionSwitcher"
                    role="group"
                  >
                    {clusterMembers.map((member) => (
                      <button
                        aria-pressed={member.slug === activeTrip.slug}
                        className={`atlasEditionTab${member.slug === activeTrip.slug ? ' isActive' : ''}`}
                        key={member.slug}
                        onClick={() => onSelectTrip(member.slug, true)}
                        type="button"
                      >
                        {member.catalog.startDate.slice(0, 7).replace('-', '.')} ·{' '}
                        {member.catalog.theme}
                      </button>
                    ))}
                  </div>
                )}

                <div className="atlasPostcardCopy">
                  <span className="atlasPostcardDate">
                    {activeTrip.catalog.displayDate} · {activeTrip.destination.name}
                    {activeTrip.destinationVisitCount > 1
                      ? ` · 同地第 ${activeTrip.visitIndex} 卷`
                      : ''}
                    {currentStopLabel ? ` · 停靠「${currentStopLabel}」` : ''}
                  </span>
                  <h3>{activeTrip.catalog.localTitle}</h3>
                  <p>{activeTrip.catalog.summary}</p>
                  <div className="atlasPostcardFoot">
                    <a
                      className="atlasPostcardCta"
                      href={primaryHref}
                      onClick={handleOpenClick}
                      onFocus={() => prefetchTripDocument(primaryHref)}
                      onMouseEnter={() => prefetchTripDocument(primaryHref)}
                      rel={activeTrip.siteMode === 'external' ? 'noreferrer' : undefined}
                      target={activeTrip.siteMode === 'external' ? '_blank' : undefined}
                    >
                      <span>翻开此卷</span>
                      <Icon name="arrow" />
                    </a>
                    {visibleDisclosure && (
                      <span className="atlasDisclosureBadge">{visibleDisclosure}</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </figure>

          <div className="timelineColumn">
            <div
              aria-label="按年份排列的旅程时间线"
              className="timelineScroll"
              ref={timelineListRef}
              role="list"
            >
              {bookmarkBar.ready && (
                <span
                  aria-hidden="true"
                  className={`timelineActiveBookmark${bookmarkBar.animated ? ' isAnimated' : ''}`}
                  style={{
                    transform: `translate3d(0, ${bookmarkBar.y}px, 0) scaleY(${bookmarkBar.height})`,
                  }}
                />
              )}

              {tripsByYear.map(([year, yearTrips]) => (
                <div className="timelineYearGroup" key={year}>
                  <div className="timelineYearHeading">{year}</div>
                  {yearTrips.map((trip) => {
                    const globalIdx = orderedTrips.findIndex((item) => item.slug === trip.slug);
                    const isActive = trip.slug === activeTrip.slug;
                    return (
                      <button
                        aria-pressed={isActive}
                        className={`timelineRow${isActive ? ' isActive' : ''}`}
                        key={trip.slug}
                        onClick={() => onSelectTrip(trip.slug, true)}
                        ref={(el) => {
                          rowRefs.current[trip.slug] = el;
                        }}
                        type="button"
                      >
                        <span className="timelineIndex">{globalIdx + 1}</span>
                        <span className="timelineText">
                          <strong>{trip.atlas.timelineTitle}</strong>
                          <span>
                            {trip.catalog.displayDate} · {trip.catalog.theme}
                          </span>
                        </span>
                        <span className="timelineRegion">{trip.atlas.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <article aria-live="polite" className="atlasSelectedCard">
              <div className="atlasSelectedBody" key={activeTrip.slug}>
                <div className="atlasSelectedHeader">
                  <h3>{activeTrip.catalog.localTitle}</h3>
                  <span>{activeTrip.catalog.durationLabel}</span>
                </div>
                <p>{activeTrip.catalog.summary}</p>
                <div aria-label="主要停靠点（可点击高亮）" className="atlasSelectedStops" role="group">
                  {activeTrip.atlas.stops.map((stop, idx) => {
                    const isStopActive = idx === activeStopIdx;
                    return (
                      <button
                        aria-pressed={isStopActive}
                        className={`atlasStopChip${isStopActive ? ' isActive' : ''}`}
                        key={`${activeTrip.slug}-stop-${idx}`}
                        onClick={() => setActiveStopIdx(idx)}
                        onMouseEnter={() => setActiveStopIdx(idx)}
                        type="button"
                      >
                        <span className="atlasStopOrdinal">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{stop}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="atlasSelectedMeta">
                  {visibleDisclosure ? (
                    <small className="atlasSelectedDisclosure">{visibleDisclosure}</small>
                  ) : (
                    <small className="atlasSelectedRouteMeta">
                      第 {activeStopIdx + 1}/{activeTrip.atlas.stops.length} 站 · {currentStopLabel}
                    </small>
                  )}
                  <a
                    className="atlasSelectedOpen"
                    href={primaryHref}
                    onClick={handleOpenClick}
                    onFocus={() => prefetchTripDocument(primaryHref)}
                    onMouseEnter={() => prefetchTripDocument(primaryHref)}
                    rel={activeTrip.siteMode === 'external' ? 'noreferrer' : undefined}
                    target={activeTrip.siteMode === 'external' ? '_blank' : undefined}
                  >
                    <span>进入旅程</span>
                    <Icon name="arrow" />
                  </a>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
