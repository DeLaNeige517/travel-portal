import {
  Fragment,
  memo,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type RefObject,
  type SyntheticEvent,
} from 'react';
import { trips, type PortalTrip } from '../data/registry';
import { getVisibleDisclosure } from '../motion/motionKit';
import type {
  InitialBookLayout,
  TripTheaterState,
  TripTransitionPhase,
} from '../motion/useTripTransition';
import { Icon } from './Icons';

type TripTheaterOverlayProps = {
  state: TripTheaterState;
  stageRef: RefObject<HTMLDivElement | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  coverLeafRef: RefObject<HTMLDivElement | null>;
  vellumLeafRef: RefObject<HTMLDivElement | null>;
  innerPageRef: RefObject<HTMLDivElement | null>;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  onFrameLoad: () => void;
  onAccelerateEnter: () => void;
  onClose: () => void;
};

type TheaterBookStageProps = {
  trip: PortalTrip;
  phase: TripTransitionPhase;
  stageHidden: boolean;
  isSlowLoading: boolean;
  frameReady: boolean;
  initialHref: string;
  initialBookLayout: InitialBookLayout | null;
  stageRef: RefObject<HTMLDivElement | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  coverLeafRef: RefObject<HTMLDivElement | null>;
  vellumLeafRef: RefObject<HTMLDivElement | null>;
  innerPageRef: RefObject<HTMLDivElement | null>;
  onAccelerateEnter: () => void;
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
 * Generates an undulating cartographic route SVG path passing smoothly through
 * each station coordinate for the left-page frontispiece plate.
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
 * Memoized 3D book stage subtree so staggered `iframeSrc` and `currentHref`
 * updates never reconcile or touch the 3D hardcover / frontispiece DOM nodes.
 */
const TheaterBookStage = memo(function TheaterBookStage({
  trip,
  phase,
  stageHidden,
  isSlowLoading,
  frameReady,
  initialHref,
  initialBookLayout,
  stageRef,
  bookRef,
  coverLeafRef,
  vellumLeafRef,
  innerPageRef,
  onAccelerateEnter,
}: TheaterBookStageProps) {
  const stops = useMemo(() => trip.atlas.stops.slice(0, 6), [trip]);
  const routeArc = useMemo(() => buildRouteArc(stops), [stops]);

  const titleLines = trip.catalog.coverDisplayLines;
  const visibleDisclosure = getVisibleDisclosure(trip.disclosure.badgeText);
  const geoStamp = formatGeoCoord(trip.atlas.coordinates.lat, trip.atlas.coordinates.lng);
  const archiveOrder = ARCHIVE_ORDER_BY_SLUG.get(trip.slug) ?? 1;
  const archiveNoLabel = `NO.${String(archiveOrder).padStart(2, '0')}`;
  const revisitVolumeLabel =
    trip.destinationVisitCount > 1 ? `同地第 ${trip.visitIndex} 卷` : null;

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

        {/* Illuminated Frontispiece — fixed full-viewport layout revealed via GPU clip-path */}
        <div
          className="bookInnerPage"
          onClick={phase === 'opening' ? onAccelerateEnter : undefined}
          ref={innerPageRef}
          style={initialInnerStyle}
        >
          <span aria-hidden="true" className="bookInnerAmbientWash" />
          <span aria-hidden="true" className="bookInnerFrame">
            <i className="bookCorner bookCornerTL" />
            <i className="bookCorner bookCornerTR" />
            <i className="bookCorner bookCornerBL" />
            <i className="bookCorner bookCornerBR" />
          </span>
          <span aria-hidden="true" className="bookSpreadGutter" />
          <span aria-hidden="true" className="bookInnerSpineShadow" />
          <span aria-hidden="true" className="bookPageCastShadow" />

          <div className="bookInnerBody">
            {/* Left Spread Page: Panoramic Illustration Plate + Self-Drawing Cartographic Route Arc */}
            <div className="bookSpreadLeft">
              <div className="bookInnerPlate">
                <img
                  alt=""
                  className="bookInnerPlateImg"
                  decoding="async"
                  src={trip.media.routePreview.src}
                  srcSet={trip.media.routePreview.srcSet}
                />
                <span aria-hidden="true" className="bookInnerPlateVignette" />
                <span className="bookInnerPlateMeta">
                  <span className="bookInnerPlateIndex">
                    <span>{archiveNoLabel}</span>
                    {revisitVolumeLabel && (
                      <span className="bookInnerRevisitPill">{revisitVolumeLabel}</span>
                    )}
                  </span>
                  <span className="bookInnerPlateDates">
                    <span>{trip.catalog.displayDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trip.catalog.durationLabel}</span>
                  </span>
                </span>
              </div>

              {/* Engraved Self-Drawing Route Arc & Cartographic Coordinates */}
              <div aria-hidden="true" className="bookRouteChart">
                <svg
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
                    return (
                      <g
                        className="bookRouteNode"
                        key={`${pt.x}-${pt.y}-${idx}`}
                        style={{ '--node-idx': idx } as CSSProperties}
                      >
                        {isEndpoint && (
                          <circle
                            className="bookRouteNodeHalo"
                            cx={pt.x}
                            cy={pt.y}
                            r="6.5"
                          />
                        )}
                        <circle
                          className={
                            isEndpoint ? 'bookRouteNodeDot isEndpoint' : 'bookRouteNodeDot'
                          }
                          cx={pt.x}
                          cy={pt.y}
                          r={isEndpoint ? '3.4' : '2.7'}
                        />
                      </g>
                    );
                  })}
                </svg>
                <div className="bookRouteMetaBar">
                  <span className="bookRouteGeo">
                    {geoStamp ?? `${trip.destination.region} · ${trip.destination.name}`}
                  </span>
                  <span className="bookRouteTelemetry">
                    {trip.catalog.durationLabel}
                    {stops.length > 0 ? ` · ${stops.length} 站` : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Spread Page: Vermilion Seal Stamp, Grand Title, Staggered Stops & Enter CTA */}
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

                <h2>{trip.catalog.localTitle}</h2>
                <p className="bookInnerSubtitle">{trip.catalog.subtitle}</p>

                <div aria-hidden="true" className="bookInnerRuleRow">
                  <span className="bookInnerInkRule" />
                  <span className="bookInnerDiamond" />
                  <span className="bookInnerInkRule" />
                </div>

                {stops.length > 0 ? (
                  <div aria-label="路线停靠点" className="bookInnerStops">
                    {stops.map((stop, idx) => (
                      <Fragment key={`${stop}-${idx}`}>
                        <span
                          className="bookInnerStopChip"
                          style={{ '--stop-idx': idx } as CSSProperties}
                        >
                          {stop}
                        </span>
                        {idx < stops.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="bookInnerStopArrow"
                            style={{ '--stop-idx': idx } as CSSProperties}
                          >
                            →
                          </span>
                        )}
                      </Fragment>
                    ))}
                  </div>
                ) : (
                  <p className="bookInnerRoute">{trip.catalog.compactRoute}</p>
                )}

                {visibleDisclosure && (
                  <span className="bookInnerNote">{visibleDisclosure}</span>
                )}

                {phase === 'opening' && (
                  <div className="bookInnerEnterRow">
                    <button
                      className="bookInnerEnterBtn"
                      onClick={(event) => {
                        event.stopPropagation();
                        onAccelerateEnter();
                      }}
                      type="button"
                    >
                      <Icon name="book" />
                      <span>
                        {isSlowLoading && !frameReady
                          ? '正在载入完整行笺…'
                          : '立即翻入正文'}
                      </span>
                      <Icon name="arrow" />
                    </button>
                    {isSlowLoading && !frameReady && (
                      <a
                        className="bookInnerDirectLink"
                        href={initialHref}
                        onClick={(event) => event.stopPropagation()}
                      >
                        独立打开原站 ↗
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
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
  coverLeafRef,
  vellumLeafRef,
  innerPageRef,
  iframeRef,
  onFrameLoad,
  onAccelerateEnter,
  onClose,
}: TripTheaterOverlayProps) {
  const returnBtnRef = useRef<HTMLButtonElement>(null);

  // Move focus into theater cleanly after the initial click-mount paint frame so `.focus()`
  // never forces a synchronous layout during frame 0 of the 3D flip.
  useEffect(() => {
    if (state.phase !== 'opening' && state.phase !== 'open') return;
    const timer = window.setTimeout(
      () => {
        returnBtnRef.current?.focus({ preventScroll: true });
      },
      state.phase === 'opening' ? 140 : 0
    );
    return () => window.clearTimeout(timer);
  }, [state.phase]);

  const trip = state.trip;

  if (state.phase === 'idle' || !trip) {
    return null;
  }

  const rootStyle = {
    '--trip-accent': trip.theme.accent,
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
      data-frame-visible={state.frameVisible ? 'true' : 'false'}
      data-phase={state.phase}
      data-scheme={trip.theme.colorScheme}
      data-veil-visible={state.veilVisible ? 'true' : 'false'}
      role="dialog"
      style={rootStyle}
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
        frameReady={state.frameReady}
        initialBookLayout={state.initialBookLayout}
        initialHref={state.initialHref}
        innerPageRef={innerPageRef}
        isSlowLoading={state.isSlowLoading}
        onAccelerateEnter={onAccelerateEnter}
        phase={state.phase}
        stageHidden={state.stageHidden}
        stageRef={stageRef}
        trip={trip}
        vellumLeafRef={vellumLeafRef}
      />

      {/* Single Unified Host-Owned Floating Return Pill (zero backdrop-filter overhead) */}
      <div className="tripReturnDock" data-position={trip.bridge.returnPillPosition}>
        <button
          aria-label="返回行笺地图册（快捷键 Escape）"
          className="tripReturnBtn"
          onClick={onClose}
          ref={returnBtnRef}
          type="button"
        >
          <span aria-hidden="true" className="tripReturnSeal">
            行
          </span>
          <Icon name="back" />
          <span>返回地图册</span>
        </button>
        {state.phase === 'open' && (
          <a
            aria-label={`在新窗口独立打开 ${trip.catalog.localTitle}`}
            className="tripStandaloneLink"
            href={state.currentHref || state.initialHref}
            rel="noreferrer"
            target="_blank"
            title="在新标签页独立打开"
          >
            <Icon name="external" />
          </a>
        )}
      </div>
    </div>
  );
}
