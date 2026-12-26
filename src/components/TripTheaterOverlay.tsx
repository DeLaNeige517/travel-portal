import {
  Fragment,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
  type SyntheticEvent,
} from 'react';
import { trips, type PortalTrip } from '../data/registry';
import { prefetchTripDocument } from '../lib/tripNavigation';
import { getVisibleDisclosure } from '../motion/motionKit';
import type {
  EnterSubSiteTarget,
  InitialBookLayout,
  TripTheaterState,
  TripTransitionPhase,
} from '../motion/useTripTransition';
import { Icon, type IconName } from './Icons';

type TripTheaterOverlayProps = {
  state: TripTheaterState;
  stageRef: RefObject<HTMLDivElement | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  spreadLeafRef: RefObject<HTMLDivElement | null>;
  coverLeafRef: RefObject<HTMLDivElement | null>;
  vellumLeafRef: RefObject<HTMLDivElement | null>;
  innerPageRef: RefObject<HTMLDivElement | null>;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  onFrameLoad: () => void;
  onEnterSubSite: (target?: EnterSubSiteTarget) => void;
  onClose: () => void;
};

type TheaterBookStageProps = {
  trip: PortalTrip;
  phase: TripTransitionPhase;
  stageHidden: boolean;
  waitingForFrame: boolean;
  isSlowLoading: boolean;
  pendingChapterLabel: string | null;
  initialHref: string;
  initialBookLayout: InitialBookLayout | null;
  stageRef: RefObject<HTMLDivElement | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  spreadLeafRef: RefObject<HTMLDivElement | null>;
  coverLeafRef: RefObject<HTMLDivElement | null>;
  vellumLeafRef: RefObject<HTMLDivElement | null>;
  innerPageRef: RefObject<HTMLDivElement | null>;
  onEnterSubSite: (target?: EnterSubSiteTarget) => void;
};

type RoutePoint = {
  x: number;
  y: number;
  label: string;
};

const ARCHIVE_ORDER_BY_SLUG = new Map<string, number>(
  [...trips]
    .sort((a, b) => a.catalog.startDate.localeCompare(b.catalog.startDate))
    .map((item, idx) => [item.slug, idx + 1])
);

function formatGeoCoord(lat?: number, lng?: number): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns} · ${Math.abs(lng).toFixed(2)}°${ew}`;
}

/**
 * Generates an undulating engraved cartographic route SVG curve passing smoothly
 * through each station coordinate for the left-page frontispiece plate.
 */
function buildRouteArc(stops: string[]): { points: RoutePoint[]; pathD: string } {
  const count = Math.max(2, Math.min(stops.length || 2, 6));
  const xStart = 20;
  const xEnd = 340;
  const points: RoutePoint[] = [];

  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const x = xStart + t * (xEnd - xStart);
    const y = 40 - Math.sin(t * Math.PI) * 20 + Math.sin(t * Math.PI * 2) * 4.5;
    points.push({
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      label: stops[i] ?? '',
    });
  }

  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 2)];
    const dx = (p1.x - p0.x) / 3;
    const cp1y = p0.y + (p1.y - prev.y) * 0.22;
    const cp2y = p1.y - (next.y - p0.y) * 0.22;
    pathD += ` C ${(p0.x + dx).toFixed(1)} ${cp1y.toFixed(1)}, ${(p1.x - dx).toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x} ${p1.y}`;
  }

  return { points, pathD };
}

/**
 * Memoized 3D book & resting Editorial Overview Spread subtree so background
 * `iframeSrc` and `frameReady` pre-warm updates never disturb the active book DOM.
 */
const TheaterBookStage = memo(function TheaterBookStage({
  trip,
  phase,
  stageHidden,
  waitingForFrame,
  isSlowLoading,
  pendingChapterLabel,
  initialHref,
  initialBookLayout,
  stageRef,
  bookRef,
  spreadLeafRef,
  coverLeafRef,
  vellumLeafRef,
  innerPageRef,
  onEnterSubSite,
}: TheaterBookStageProps) {
  const [hoveredStopIdx, setHoveredStopIdx] = useState<number | null>(null);

  useEffect(() => {
    setHoveredStopIdx(null);
  }, [trip.slug]);

  const stops = useMemo(() => trip.atlas.stops.slice(0, 6), [trip]);
  const routeArc = useMemo(() => buildRouteArc(stops), [stops]);
  const chapterLinks = useMemo(() => trip.links.slice(1), [trip]);
  const themeTags = useMemo(() => trip.catalog.themes.slice(0, 4), [trip]);
  const primaryHref = trip.links[0]?.href ?? initialHref;
  const firstStop = stops[0] ?? '';
  const lastStop = stops.length > 1 ? stops[stops.length - 1] : '';
  const midStopsSummary = stops.length > 2 ? stops.slice(1, -1).join(' · ') : '';

  const titleLines = trip.catalog.coverDisplayLines;
  const visibleDisclosure = getVisibleDisclosure(trip.disclosure.badgeText);
  const geoStamp = formatGeoCoord(trip.atlas.coordinates.lat, trip.atlas.coordinates.lng);
  const archiveOrder = ARCHIVE_ORDER_BY_SLUG.get(trip.slug) ?? 1;
  const archiveNoLabel = `NO.${String(archiveOrder).padStart(2, '0')}`;
  const tripYear = trip.catalog.startDate.slice(0, 4);
  const revisitVolumeLabel =
    trip.destinationVisitCount > 1 ? `同地第 ${trip.visitIndex} 卷` : null;

  const activeStopInfo =
    hoveredStopIdx !== null && stops[hoveredStopIdx]
      ? `${String(hoveredStopIdx + 1).padStart(2, '0')} / ${String(stops.length).padStart(2, '0')} · ${stops[hoveredStopIdx]}`
      : null;

  const initialInnerStyle: CSSProperties | undefined = initialBookLayout
    ? { clipPath: initialBookLayout.initialClipPath }
    : undefined;

  const initialCoverStyle: CSSProperties | undefined = initialBookLayout
    ? {
        width: `${initialBookLayout.coverWidth}px`,
        height: `${initialBookLayout.coverHeight}px`,
        borderRadius: `${initialBookLayout.startRadius}px`,
        transform: initialBookLayout.initialCoverTransform,
      }
    : undefined;

  const initialVellumStyle: CSSProperties | undefined = initialBookLayout
    ? {
        width: `${Math.max(1, initialBookLayout.coverWidth - 4)}px`,
        height: `${Math.max(1, initialBookLayout.coverHeight - 4)}px`,
        borderRadius: `0 ${Math.max(0, initialBookLayout.startRadius - 2)}px ${Math.max(0, initialBookLayout.startRadius - 2)}px 0`,
      }
    : undefined;

  const primaryCtaLabel = waitingForFrame
    ? pendingChapterLabel
      ? `正在翻至「${pendingChapterLabel}」…`
      : '正在展卷进入…'
    : '翻开完整行笺';

  return (
    <div
      aria-hidden={stageHidden ? 'true' : undefined}
      className="theaterBookStage"
      hidden={stageHidden}
      ref={stageRef}
    >
      <div className="theaterBook3d" ref={bookRef}>
        {/* Quarter-res pure GPU Elevation Shadow scaled 4x on GPU (zero box-shadow repaint) */}
        <span aria-hidden="true" className="bookDropShadow" />

        {/* Stage 2 Under-Page Cast Shadow gliding cleanly over the pre-painted live sub-site */}
        <span aria-hidden="true" className="bookTurnUnderShadow" />

        {/* Stage 2 Turning Folio Wrapper — flat in Stage 1/Preview/Close, rotates Y around left spine in Stage 2 */}
        <div className="bookSpreadLeaf" ref={spreadLeafRef}>
          {/* Illuminated Two-Page Editorial Overview Spread */}
          <div className="bookInnerPage" ref={innerPageRef} style={initialInnerStyle}>
            <span aria-hidden="true" className="bookInnerAmbientWash" />
            <span aria-hidden="true" className="bookInnerFrame">
              <i className="bookCorner bookCornerTL" />
              <i className="bookCorner bookCornerTR" />
              <i className="bookCorner bookCornerBL" />
              <i className="bookCorner bookCornerBR" />
            </span>

            {/* Archival Running Folio Header inside top framing margin */}
            <header aria-hidden="true" className="bookFolioHeader">
              <span className="bookFolioHeaderLeft">行笺地图册 · FOLIO OVERVIEW</span>
              <span className="bookFolioHeaderRight">
                {archiveNoLabel} · {trip.destination.region} · {tripYear}
              </span>
            </header>

            <span aria-hidden="true" className="bookSpreadGutter" />
            <span aria-hidden="true" className="bookInnerSpineShadow" />
            <span aria-hidden="true" className="bookPageCastShadow" />

            <div className="bookInnerScroll">
              <div className="bookInnerBody">
              {/* LEFT PAGE (Verso): Archival Mast Bar, Framed Editorial Plate & Self-Drawing Route Chart */}
              <div className="bookSpreadLeft">
                <div className="bookPlateMast">
                  <div className="bookPlateMastLeft">
                    <span className="bookArchiveNo">{archiveNoLabel}</span>
                    {revisitVolumeLabel && (
                      <span className="bookRevisitPill">{revisitVolumeLabel}</span>
                    )}
                    <span className="bookThemeTag">{trip.catalog.theme}</span>
                  </div>
                  <div className="bookPlateDates">
                    <span>{trip.catalog.displayDate}</span>
                    <span aria-hidden="true" className="bookPlateDateSep">
                      ·
                    </span>
                    <span>{trip.catalog.durationLabel}</span>
                  </div>
                </div>

                <figure className="bookInnerPlate">
                  <div className="bookInnerPlateMat">
                    <img
                      alt={trip.media.routePreview.alt}
                      className="bookInnerPlateImg"
                      decoding="async"
                      height={trip.media.routePreview.height}
                      src={trip.media.routePreview.src}
                      srcSet={trip.media.routePreview.srcSet}
                      width={trip.media.routePreview.width}
                    />
                    <span aria-hidden="true" className="bookInnerPlateVignette" />
                  </div>
                </figure>

                {/* Engraved Self-Drawing Cartographic Route Arc & Live Station Telemetry */}
                <div className="bookRouteChart">
                  <svg
                    aria-hidden="true"
                    className="bookRouteSvg"
                    fill="none"
                    preserveAspectRatio="xMidYMid meet"
                    viewBox="0 0 360 56"
                  >
                    <line
                      className="bookRouteBaseline"
                      x1="12"
                      x2="348"
                      y1="44"
                      y2="44"
                    />
                    <path className="bookRouteTrack" d={routeArc.pathD} />
                    <path
                      className="bookRouteArcPath"
                      d={routeArc.pathD}
                      pathLength={100}
                    />
                    {routeArc.points.map((pt, idx) => {
                      const isEndpoint = idx === 0 || idx === routeArc.points.length - 1;
                      const isHighlighted = hoveredStopIdx === idx;
                      return (
                        <g
                          className={`bookRouteNode${isHighlighted ? ' isHighlighted' : ''}`}
                          key={`${pt.x}-${pt.y}-${idx}`}
                          onMouseEnter={() => setHoveredStopIdx(idx)}
                          onMouseLeave={() => setHoveredStopIdx(null)}
                          style={{ '--node-idx': idx } as CSSProperties}
                        >
                          <circle className="bookRouteNodeHit" cx={pt.x} cy={pt.y} r="12" />
                          {(isEndpoint || isHighlighted) && (
                            <circle
                              className={`bookRouteNodeHalo${isHighlighted ? ' isHighlighted' : ''}`}
                              cx={pt.x}
                              cy={pt.y}
                              r={isHighlighted ? '8.5' : '6.5'}
                            />
                          )}
                          <circle
                            className={
                              isEndpoint || isHighlighted
                                ? 'bookRouteNodeDot isEndpoint'
                                : 'bookRouteNodeDot'
                            }
                            cx={pt.x}
                            cy={pt.y}
                            r={isHighlighted ? '4.2' : isEndpoint ? '3.4' : '2.7'}
                          />
                        </g>
                      );
                    })}
                  </svg>
                    {stops.length >= 2 && (
                      <div className="bookRouteLegend">
                        <span className="bookRouteEndpoint">起 · {firstStop}</span>
                        {midStopsSummary && (
                          <span className="bookRouteWaypoints">
                            {hoveredStopIdx !== null && stops[hoveredStopIdx]
                              ? `聚焦 · ${stops[hoveredStopIdx]}`
                              : midStopsSummary}
                          </span>
                        )}
                        <span className="bookRouteEndpoint">终 · {lastStop}</span>
                      </div>
                    )}
                    <div className="bookRouteMetaBar">
                      <span className="bookRouteGeo">
                        {activeStopInfo ??
                          geoStamp ??
                          `${trip.destination.region} · ${trip.destination.name}`}
                      </span>
                      <span className="bookRouteTelemetry">
                        {trip.catalog.durationLabel}
                        {stops.length > 0 ? ` · ${stops.length} 处停靠` : ''}
                      </span>
                    </div>
                </div>
              </div>

              {/* RIGHT PAGE (Recto): Seal, Title, Summary, Stops, Chapter Jump Pills & Tactile CTA */}
              <div className="bookSpreadRight">
                <div className="bookInnerEditorial">
                  <div className="bookInnerMetaRow">
                    <span aria-hidden="true" className="bookInnerSeal">
                      行
                    </span>
                    <span className="bookInnerKicker">
                      <span>
                        {trip.destination.name}
                        {trip.catalog.editionLabel ? ` · ${trip.catalog.editionLabel}` : ''}
                      </span>
                    </span>
                  </div>

                  <h2 className="bookInnerTitle">{trip.catalog.localTitle}</h2>
                  <p className="bookInnerSubtitle">{trip.catalog.subtitle}</p>

                  {themeTags.length > 1 && (
                    <div aria-label="旅程主题关键词" className="bookInnerThemes">
                      {themeTags.map((tag, idx) => (
                        <Fragment key={`${trip.slug}-theme-${tag}`}>
                          <span className="bookInnerThemeItem">{tag}</span>
                          {idx < themeTags.length - 1 && (
                            <span aria-hidden="true" className="bookInnerThemeDot">
                              /
                            </span>
                          )}
                        </Fragment>
                      ))}
                    </div>
                  )}

                  <div aria-hidden="true" className="bookInnerRuleRow">
                    <span className="bookInnerInkRule" />
                    <span className="bookInnerDiamond" />
                    <span className="bookInnerInkRule" />
                  </div>

                  {/* Rich Editorial Trip Summary */}
                  <p className="bookInnerSummary">{trip.catalog.summary}</p>

                  {/* Curated Route Stops Itinerary (synced with left SVG cartographic nodes) */}
                  {stops.length > 0 ? (
                    <div aria-label="路线停靠点" className="bookInnerStops">
                      {stops.map((stop, idx) => {
                        const isHighlighted = hoveredStopIdx === idx;
                        return (
                          <span
                            className={`bookInnerStopChip${isHighlighted ? ' isHighlighted' : ''}`}
                            key={`${stop}-${idx}`}
                            onMouseEnter={() => setHoveredStopIdx(idx)}
                            onMouseLeave={() => setHoveredStopIdx(null)}
                            style={{ '--stop-idx': idx } as CSSProperties}
                          >
                            <span aria-hidden="true" className="bookStopOrdinal">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{stop}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="bookInnerRoute">{trip.catalog.compactRoute}</p>
                  )}

                  {/* Interactive Chapter / Section Deep-Link Jump Pills */}
                  {chapterLinks.length > 0 && (
                    <div className="bookChapterSection">
                      <span className="bookChapterHeading">直达行笺章节</span>
                      <div
                        aria-label="行笺章节快捷入口"
                        className="bookChapterPills"
                        role="group"
                      >
                        {chapterLinks.map((link) => {
                          const isPendingThis =
                            waitingForFrame && pendingChapterLabel === link.label;
                          return (
                            <button
                              className={`bookChapterPill${isPendingThis ? ' isLoading' : ''}`}
                              key={`${trip.slug}-ch-${link.label}`}
                              onClick={() =>
                                onEnterSubSite({ href: link.href, label: link.label })
                              }
                              onFocus={() => prefetchTripDocument(link.href)}
                              onMouseEnter={() => prefetchTripDocument(link.href)}
                              type="button"
                            >
                              <Icon name={link.icon as IconName} />
                              <span>{link.label}</span>
                              <Icon className="bookChapterArrow" name="arrow" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {visibleDisclosure && (
                    <span className="bookInnerNote">{visibleDisclosure}</span>
                  )}

                  {/* Unmistakable Tactile Primary CTA & Subtle Keyboard Cue */}
                  <div className="bookInnerActionArea">
                    <div className="bookInnerEnterRow">
                      <button
                        className="bookInnerEnterBtn"
                        onClick={() => onEnterSubSite({ href: primaryHref })}
                        type="button"
                      >
                        <Icon name="book" />
                        <span>{primaryCtaLabel}</span>
                        <Icon className="bookEnterArrow" name="arrow" />
                      </button>
                      {isSlowLoading && (
                        <a className="bookInnerDirectLink" href={initialHref}>
                          直接打开原站 ↗
                        </a>
                      )}
                    </div>
                    <p aria-hidden="true" className="bookKeyCue">
                      <span>
                        <kbd>Enter</kbd> 翻入正文
                      </span>
                      <span className="bookKeyCueSep">·</span>
                      <span>
                        <kbd>Esc</kbd> 合卷返回
                      </span>
                    </p>
                  </div>
                </div>
              </div>
              </div>
            </div>

            {/* Stage 2 Pure-GPU Paper Sheen, Fold Shading & Fore-Edge Highlight */}
            <span aria-hidden="true" className="bookTurnSheen" />
            <span aria-hidden="true" className="bookTurnFoldShade" />
            <span aria-hidden="true" className="bookTurnEdgeRim" />
          </div>
        </div>

        {/* 3D Layered Cream Page Block on Right & Bottom Edges (GPU transform only) */}
        <span aria-hidden="true" className="bookRightPageThickness" />
        <span aria-hidden="true" className="bookBottomPageThickness" />

        {/* Translucent Warm Washi / Tracing-Paper Guard Flyleaf trailing behind hardcover */}
        <div
          aria-hidden="true"
          className="bookVellumLeaf"
          ref={vellumLeafRef}
          style={initialVellumStyle}
        >
          <span className="bookVellumTexture" />
          <span className="bookVellumSheen" />
          <span className="bookVellumEdge" />
          <span className="bookVellumMark">
            <svg fill="none" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="currentColor"
                strokeDasharray="2 4"
                strokeWidth="0.9"
              />
              <circle cx="40" cy="40" r="23" stroke="currentColor" strokeWidth="0.8" />
              <path
                d="M40 8v64M8 40h64"
                opacity="0.55"
                stroke="currentColor"
                strokeWidth="0.75"
              />
              <polygon fill="currentColor" opacity="0.48" points="40,16 44,40 40,46 36,40" />
            </svg>
          </span>
        </div>

        {/* 3D Front Hardcover Leaf (rigid 4mm board slab with isotropic GPU transform) */}
        <div
          aria-hidden="true"
          className="bookFrontLeaf"
          ref={coverLeafRef}
          style={initialCoverStyle}
        >
          <span className="bookFrontEdgeFore" />
          <span className="bookFrontEdgeTop" />
          <span className="bookFrontEdgeBottom" />
          <div className="bookFrontFace">
            <img
              alt=""
              className="bookFrontCoverImg"
              decoding="async"
              src={trip.media.cover.src}
              srcSet={trip.media.cover.srcSet}
            />
            <span className="bookFrontScrim" />
            <span className="bookFrontSpine" />
            <div className="bookFrontHead">
              <div>
                <span className="bookFrontSubtitle">{trip.catalog.subtitle}</span>
                <strong className="bookFrontTitle">
                  {titleLines && titleLines.length > 0
                    ? titleLines.map((line, idx) => (
                        <Fragment key={line}>
                          {line}
                          {idx < titleLines.length - 1 && <br />}
                        </Fragment>
                      ))
                    : trip.catalog.title}
                </strong>
              </div>
              <span className="bookFrontStamp">{trip.catalog.theme}</span>
            </div>
            <span aria-hidden="true" className="bookFrontLightOverlay" />
          </div>
          <div className="bookInsideCover">
            <span className="bookInsideCrease" />
            <div className="bookInsideExLibrisCard">
              <span className="bookInsideSeal">行</span>
              <span className="bookInsideExLibris">行笺地图册 · EX LIBRIS</span>
              <strong className="bookInsideBookName">{trip.catalog.localTitle}</strong>
              <span className="bookInsideCoords">
                {geoStamp ?? `${trip.destination.name} · ${trip.catalog.displayDate}`}
              </span>
            </div>
            <span aria-hidden="true" className="bookInsideLightOverlay" />
          </div>
        </div>
      </div>
    </div>
  );
});

export function TripTheaterOverlay({
  state,
  stageRef,
  bookRef,
  spreadLeafRef,
  coverLeafRef,
  vellumLeafRef,
  innerPageRef,
  iframeRef,
  onFrameLoad,
  onEnterSubSite,
  onClose,
}: TripTheaterOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Move focus cleanly ONLY AFTER Stage 1 or Stage 2 settles (NEVER mid-flip!):
  // - In `preview`: focus dialog container so Enter turns page, Tab walks controls, Esc closes.
  // - In `open`: hand focus directly into the live same-origin iframe so keyboard scrolling
  //   (PageDown / ArrowDown / Space) & sub-site Escape priority work immediately!
  useEffect(() => {
    if (state.phase === 'preview') {
      const raf = window.requestAnimationFrame(() => {
        dialogRef.current?.focus({ preventScroll: true });
      });
      return () => window.cancelAnimationFrame(raf);
    }

    if (state.phase === 'open') {
      const raf = window.requestAnimationFrame(() => {
        const iframe = iframeRef.current;
        if (!iframe) return;
        iframe.focus({ preventScroll: true });
        try {
          iframe.contentWindow?.focus();
        } catch {
          // Ignore focus restriction if contentWindow is unavailable
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }

    return undefined;
  }, [iframeRef, state.phase]);

  const trip = state.trip;

  if (state.phase === 'idle' || !trip) {
    return null;
  }

  const rootStyle = {
    '--trip-accent': trip.theme.accent,
    '--trip-accent-soft': trip.theme.accentSoft,
    '--trip-surface': trip.theme.surface,
    '--trip-ink': trip.theme.ink,
    ...(trip.bridge.mobileOffsetBottom !== undefined
      ? { '--pill-mobile-bottom': `${trip.bridge.mobileOffsetBottom}px` }
      : {}),
    ...(trip.bridge.mobileOffsetTop !== undefined
      ? { '--pill-mobile-top': `${trip.bridge.mobileOffsetTop}px` }
      : {}),
  } as CSSProperties;

  const handleFrameLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
    if (!state.iframeSrc) return;
    if (!event.currentTarget.getAttribute('src')) return;
    onFrameLoad();
  };

  return (
    <div
      aria-label={`${trip.catalog.localTitle} 旅程阅读舞台`}
      aria-modal="true"
      className="tripTheaterRoot"
      data-frame-ready={state.frameReady ? 'true' : 'false'}
      data-frame-visible={state.frameVisible ? 'true' : 'false'}
      data-phase={state.phase}
      data-scheme={trip.theme.colorScheme}
      data-veil-visible={state.veilVisible ? 'true' : 'false'}
      ref={dialogRef}
      role="dialog"
      style={rootStyle}
      tabIndex={-1}
    >
      <div aria-hidden="true" className="tripTheaterScrim" />

      <div className="tripStageFrameWrap">
        <iframe
          className="tripStageFrame"
          onLoad={handleFrameLoad}
          ref={iframeRef}
          src={state.iframeSrc || undefined}
          title={trip.catalog.localTitle}
        />
      </div>

      <TheaterBookStage
        bookRef={bookRef}
        coverLeafRef={coverLeafRef}
        initialBookLayout={state.initialBookLayout}
        initialHref={state.initialHref}
        innerPageRef={innerPageRef}
        isSlowLoading={state.isSlowLoading}
        onEnterSubSite={onEnterSubSite}
        pendingChapterLabel={state.pendingChapterLabel}
        phase={state.phase}
        spreadLeafRef={spreadLeafRef}
        stageHidden={state.stageHidden}
        stageRef={stageRef}
        trip={trip}
        vellumLeafRef={vellumLeafRef}
        waitingForFrame={state.phase === 'turning' && !state.frameReady}
      />

      {/* Single Clean Host-Owned Floating Return Pill (zero backdrop-filter overhead) */}
      <div className="tripReturnDock" data-position={trip.bridge.returnPillPosition}>
        <button
          aria-label="返回行笺地图册（快捷键 Escape）"
          className="tripReturnBtn"
          onClick={onClose}
          type="button"
        >
          <span aria-hidden="true" className="tripReturnSeal">
            行
          </span>
          <Icon name="back" />
          <span>返回地图册</span>
        </button>
      </div>
    </div>
  );
}
