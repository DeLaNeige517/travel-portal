import { Fragment, useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { getVisibleDisclosure } from '../motion/motionKit';
import type { TripTheaterState } from '../motion/useTripTransition';
import { Icon } from './Icons';

type TripTheaterOverlayProps = {
  state: TripTheaterState;
  stageRef: RefObject<HTMLDivElement | null>;
  bookRef: RefObject<HTMLDivElement | null>;
  coverLeafRef: RefObject<HTMLDivElement | null>;
  innerPageRef: RefObject<HTMLDivElement | null>;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  onFrameLoad: () => void;
  onClose: () => void;
};

export function TripTheaterOverlay({
  state,
  stageRef,
  bookRef,
  coverLeafRef,
  innerPageRef,
  iframeRef,
  onFrameLoad,
  onClose,
}: TripTheaterOverlayProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const returnBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (state.phase === 'opening') {
      cancelBtnRef.current?.focus({ preventScroll: true });
    } else if (state.phase === 'open') {
      returnBtnRef.current?.focus({ preventScroll: true });
    }
  }, [state.phase]);

  if (state.phase === 'idle' || !state.trip) {
    return null;
  }

  const { trip } = state;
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

  const titleLines = trip.catalog.coverDisplayLines;
  const visibleDisclosure = getVisibleDisclosure(trip.disclosure.badgeText);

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
          onLoad={onFrameLoad}
          ref={iframeRef}
          src={state.initialHref}
          title={trip.catalog.localTitle}
        />
      </div>

      {/* 3D Hardcover Book-Opening & Illuminated Endpaper Unfurl Stage */}
      <div className="theaterBookStage" ref={stageRef}>
        <button
          aria-label="取消展开并返回行笺地图册"
          className="tripVeilCancelBtn"
          onClick={onClose}
          ref={cancelBtnRef}
          type="button"
        >
          <Icon name="close" />
          <span>返回地图册</span>
        </button>

        <div className="theaterBook3d" ref={bookRef}>
          {/* Illuminated Inner Title Page / Endpaper revealed underneath the swinging hardcover */}
          <div className="bookInnerPage" ref={innerPageRef}>
            <span aria-hidden="true" className="bookInnerFrame" />
            <span aria-hidden="true" className="bookInnerSpineShadow" />
            <span aria-hidden="true" className="bookPageCastShadow" />
            <div className="bookInnerBody">
              <span className="bookInnerKicker">
                {trip.catalog.displayDate} · {trip.destination.name}
                {trip.catalog.editionLabel ? ` · ${trip.catalog.editionLabel}` : ''}
              </span>
              <h2>{trip.catalog.localTitle}</h2>
              <p className="bookInnerSubtitle">{trip.catalog.subtitle}</p>
              <span aria-hidden="true" className="bookInnerInkRule" />
              <p className="bookInnerRoute">{trip.catalog.compactRoute}</p>
              {visibleDisclosure && (
                <span className="bookInnerNote">{visibleDisclosure}</span>
              )}
              {state.isSlowLoading && (
                <div aria-live="polite" className="bookInnerLoading">
                  <Icon name="book" />
                  <span>正在展卷…</span>
                </div>
              )}
            </div>
          </div>

          {/* 3D Layered Cream Page Block on Right & Bottom Edges */}
          <span aria-hidden="true" className="bookRightPageThickness" />
          <span aria-hidden="true" className="bookBottomPageThickness" />

          {/* 3D Front Hardcover Leaf (true 4mm board slab with front, inside EX LIBRIS, and fore/top/bottom board edges) */}
          <div aria-hidden="true" className="bookFrontLeaf" ref={coverLeafRef}>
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
              <span className="bookInsideExLibris">行笺地图册 · EX LIBRIS</span>
              <span aria-hidden="true" className="bookInsideLightOverlay" />
            </div>
          </div>
        </div>
      </div>

      {/* Host-Owned Adaptive Floating Return Pill (Embedded Mode) */}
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
      </div>
    </div>
  );
}
