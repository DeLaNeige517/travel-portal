import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { PortalTrip } from '../data/registry';
import { isPlainPrimaryClick, prefetchTripDocument } from '../lib/tripNavigation';
import { prefersReducedMotion } from '../motion/motionKit';
import {
  REST_CARD_HOVER_POSE,
  sampleCardHoverPose,
  stepCardHoverPose,
  type CardHoverPose,
} from '../motion/shelfPhysics';
import { Icon, type IconName } from './Icons';

type JourneyFolioCardProps = {
  trip: PortalTrip;
  index: number;
  total: number;
  displayMode: 'stage' | 'grid';
  isStageActive: boolean;
  isSelected: boolean;
  isMorphSource: boolean;
  isReturned: boolean;
  shouldSuppressClick?: () => boolean;
  onFocusStageCard?: (index: number) => void;
  registerSlotRef?: (slug: string, el: HTMLElement | null) => void;
  onOpenTrip: (
    trip: PortalTrip,
    href: string,
    sourceEl: HTMLElement | null,
    triggerEl: HTMLElement | null
  ) => void;
};

function mapLinkIcon(icon: PortalTrip['links'][number]['icon']): IconName {
  return icon as IconName;
}

function writeHoverPoseVars(card: HTMLElement, pose: CardHoverPose) {
  card.style.setProperty('--tilt-x', `${pose.tiltX.toFixed(2)}deg`);
  card.style.setProperty('--tilt-y', `${pose.tiltY.toFixed(2)}deg`);
  card.style.setProperty('--hover-y', `${pose.liftY.toFixed(2)}px`);
  card.style.setProperty('--hover-z', `${pose.liftZ.toFixed(2)}px`);
  card.style.setProperty('--glint-x', `${pose.glintX.toFixed(1)}%`);
  card.style.setProperty('--glint-y', `${pose.glintY.toFixed(1)}%`);
  card.style.setProperty('--foil-x', `${pose.foilX.toFixed(2)}%`);
  card.style.setProperty('--foil-tilt', `${pose.foilTiltDeg.toFixed(2)}deg`);
  card.style.setProperty('--parallax-x', `${pose.parallaxX.toFixed(2)}px`);
  card.style.setProperty('--parallax-y', `${pose.parallaxY.toFixed(2)}px`);
  card.style.setProperty('--shadow-x', `${pose.shadowX.toFixed(2)}px`);
  card.style.setProperty('--shadow-y', `${pose.shadowY.toFixed(2)}px`);
}

export function JourneyFolioCard({
  trip,
  index,
  total,
  displayMode,
  isStageActive,
  isSelected,
  isMorphSource,
  isReturned,
  shouldSuppressClick,
  onFocusStageCard,
  registerSlotRef,
  onOpenTrip,
}: JourneyFolioCardProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const slotRectRef = useRef<DOMRect | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const tiltRafRef = useRef<number>(0);
  const lastTiltTimeRef = useRef<number>(0);
  const isHoveringRef = useRef<boolean>(false);
  const currentPoseRef = useRef<CardHoverPose>({ ...REST_CARD_HOVER_POSE });
  const targetPoseRef = useRef<CardHoverPose>({ ...REST_CARD_HOVER_POSE });

  const [primaryLink, ...deepLinks] = trip.links;
  const isInteractiveCenter = displayMode === 'grid' || isStageActive;

  const stopHoverLoopAndReset = useCallback(() => {
    if (tiltRafRef.current) {
      window.cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = 0;
    }
    isHoveringRef.current = false;
    slotRectRef.current = null;
    currentPoseRef.current = { ...REST_CARD_HOVER_POSE };
    targetPoseRef.current = { ...REST_CARD_HOVER_POSE };
    if (cardRef.current) {
      writeHoverPoseVars(cardRef.current, REST_CARD_HOVER_POSE);
    }
  }, []);

  useEffect(() => {
    registerSlotRef?.(trip.slug, slotRef.current);
    return () => registerSlotRef?.(trip.slug, null);
  }, [registerSlotRef, trip.slug]);

  // Reset hover pose immediately whenever card leaves center focus or enters theater morph
  useEffect(() => {
    if (!isInteractiveCenter || isMorphSource) {
      stopHoverLoopAndReset();
    }
  }, [isInteractiveCenter, isMorphSource, stopHoverLoopAndReset]);

  // Invalidate cached bounding rect cleanly on resize or scroll (zero layout reads in rAF!)
  useEffect(() => {
    if (!isInteractiveCenter) return;
    const slotEl = slotRef.current;
    const invalidateRect = () => {
      slotRectRef.current = null;
    };

    let ro: ResizeObserver | null = null;
    if (slotEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(invalidateRect);
      ro.observe(slotEl);
    }
    window.addEventListener('scroll', invalidateRect, { passive: true });
    window.addEventListener('resize', invalidateRect, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', invalidateRect);
      window.removeEventListener('resize', invalidateRect);
    };
  }, [isInteractiveCenter]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
      if (tiltRafRef.current) window.cancelAnimationFrame(tiltRafRef.current);
    };
  }, []);

  const schedulePrefetch = (href: string) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      prefetchTripDocument(href);
      hoverTimerRef.current = null;
    }, 80);
  };

  const cancelPrefetch = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const runTiltLoop = useCallback((now: number) => {
    const card = cardRef.current;
    if (!card) {
      tiltRafRef.current = 0;
      return;
    }

    const dtSec = lastTiltTimeRef.current > 0 ? (now - lastTiltTimeRef.current) / 1000 : 0.016;
    lastTiltTimeRef.current = now;

    const { pose, settled } = stepCardHoverPose(
      currentPoseRef.current,
      targetPoseRef.current,
      dtSec,
      !isHoveringRef.current
    );
    currentPoseRef.current = pose;
    writeHoverPoseVars(card, pose);

    if (!settled) {
      tiltRafRef.current = window.requestAnimationFrame(runTiltLoop);
    } else {
      tiltRafRef.current = 0;
      lastTiltTimeRef.current = 0;
    }
  }, []);

  const ensureTiltLoop = useCallback(() => {
    if (!tiltRafRef.current) {
      lastTiltTimeRef.current = performance.now();
      tiltRafRef.current = window.requestAnimationFrame(runTiltLoop);
    }
  }, [runTiltLoop]);

  const updatePointerTarget = useCallback(
    (clientX: number, clientY: number) => {
      const rect =
        slotRectRef.current ??
        slotRef.current?.getBoundingClientRect() ??
        cardRef.current?.getBoundingClientRect() ??
        null;
      slotRectRef.current = rect;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;

      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;
      targetPoseRef.current = sampleCardHoverPose(nx, ny);
      ensureTiltLoop();
    },
    [ensureTiltLoop]
  );

  const handleCoverPointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    schedulePrefetch(primaryLink.href);
    if (!isInteractiveCenter || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    isHoveringRef.current = true;
    // Measure flat slot rect ONCE on pointerenter — zero layout reads inside rAF!
    slotRectRef.current =
      slotRef.current?.getBoundingClientRect() ??
      cardRef.current?.getBoundingClientRect() ??
      null;
    updatePointerTarget(event.clientX, event.clientY);
  };

  const handleCoverPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isInteractiveCenter || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    if (!isHoveringRef.current) {
      isHoveringRef.current = true;
    }
    updatePointerTarget(event.clientX, event.clientY);
  };

  const handleCoverPointerLeave = () => {
    cancelPrefetch();
    isHoveringRef.current = false;
    slotRectRef.current = null;
    targetPoseRef.current = { ...REST_CARD_HOVER_POSE };
    if (cardRef.current && !prefersReducedMotion()) {
      ensureTiltLoop();
    }
  };

  const handlePrimaryClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (shouldSuppressClick?.()) {
      event.preventDefault();
      return;
    }

    // In 3D Stage mode, clicking a flanking side book glides it smoothly to center focus first!
    if (displayMode === 'stage' && !isStageActive) {
      event.preventDefault();
      onFocusStageCard?.(index);
      return;
    }

    if (trip.siteMode !== 'mounted' || !isPlainPrimaryClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenTrip(trip, primaryLink.href, cardRef.current, event.currentTarget);
  };

  const handleDeepLinkClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.stopPropagation();
    if (shouldSuppressClick?.()) {
      event.preventDefault();
      return;
    }
    if (displayMode === 'stage' && !isStageActive) {
      event.preventDefault();
      onFocusStageCard?.(index);
      return;
    }
    if (trip.siteMode !== 'mounted' || !isPlainPrimaryClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenTrip(trip, href, cardRef.current, event.currentTarget);
  };

  const titleLines = trip.catalog.coverDisplayLines;

  return (
    <div
      className={[
        'folioCardSlot',
        displayMode === 'stage' ? 'isStageSlot' : 'isGridSlot',
        isStageActive ? 'isStageActive' : 'isStageFlank',
      ].join(' ')}
      data-index={index}
      data-interactive={displayMode === 'stage' ? 'true' : undefined}
      data-slug={trip.slug}
      ref={slotRef}
    >
      <article
        aria-label={`第 ${index + 1} 卷，共 ${total} 卷：${trip.catalog.localTitle}`}
        className={[
          'folioCard',
          isSelected ? 'isActiveFocus' : '',
          isInteractiveCenter ? 'isCenterBook' : 'isFlankBook',
          isMorphSource ? 'isMorphSource' : '',
          isReturned ? 'isReturned' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-scheme={trip.theme.colorScheme}
        data-slug={trip.slug}
        id={`journey-${trip.id}`}
        ref={cardRef}
        style={
          {
            '--trip-accent': trip.theme.accent,
            '--trip-surface': trip.theme.surface,
            '--trip-ink': trip.theme.ink,
          } as CSSProperties
        }
      >
        {/* Pure GPU directional elevation shadow responding dynamically to pointer tilt */}
        <span aria-hidden="true" className="folioGroundShadow" />

        {/* 3D Cream Layered Page-Edge Stack along the right rim */}
        <span aria-hidden="true" className="folioPageEdges" />

        {/* Archival inner frontispiece leaf sliver revealed as the hardcover swings ajar */}
        <span aria-hidden="true" className="folioInnerPeek" />

        {/* Front Hardcover Board (only hit-testable layer so preserve-3d parents never intercept!) */}
        <div
          className="folioBookCover"
          onPointerEnter={handleCoverPointerEnter}
          onPointerLeave={handleCoverPointerLeave}
          onPointerMove={handleCoverPointerMove}
        >
          <img
            alt={trip.media.cover.alt}
            className="folioCoverImage"
            decoding="async"
            draggable={false}
            height={trip.media.cover.height}
            loading={index < 2 ? 'eager' : 'lazy'}
            sizes="(max-width: 820px) 78vw, (max-width: 1280px) 38vw, 340px"
            src={trip.media.cover.src}
            srcSet={trip.media.cover.srcSet}
            width={trip.media.cover.width}
          />
          <div aria-hidden="true" className="folioScrim" />
          <div aria-hidden="true" className="folioGlint" />
          <div aria-hidden="true" className="folioSwipeSheen" />
          <div aria-hidden="true" className="folioSpine" />

          {/* Whole-Book Interactive Primary Link (Buttonless Design!) */}
          <a
            aria-label={
              isInteractiveCenter
                ? `翻开《${trip.catalog.localTitle}》扉页总览`
                : `切换至第 ${index + 1} 卷《${trip.catalog.localTitle}》`
            }
            className="folioCoverTrigger"
            draggable={false}
            href={primaryLink.href}
            onClick={handlePrimaryClick}
            onFocus={(event) => {
              prefetchTripDocument(primaryLink.href);
              if (
                displayMode === 'stage' &&
                !isStageActive &&
                event.currentTarget.matches(':focus-visible')
              ) {
                onFocusStageCard?.(index);
              }
            }}
            rel={trip.siteMode === 'external' ? 'noreferrer' : undefined}
            target={trip.siteMode === 'external' ? '_blank' : undefined}
          />

          <div className="folioHead">
            <div className="folioTitleBlock">
              {(trip.destinationVisitCount > 1 || trip.catalog.editionLabel) && (
                <div className="folioBadgesRow">
                  {trip.destinationVisitCount > 1 && (
                    <span className="folioVolumeBadge">同地第 {trip.visitIndex} 卷</span>
                  )}
                  {trip.catalog.editionLabel && (
                    <span className="folioEditionPill">{trip.catalog.editionLabel}</span>
                  )}
                </div>
              )}
              <span className="folioSubtitle">{trip.catalog.subtitle}</span>
              <h3 className="folioTitle">
                {titleLines && titleLines.length > 0
                  ? titleLines.map((line, lineIdx) => (
                      <Fragment key={line}>
                        {line}
                        {lineIdx < titleLines.length - 1 && <br />}
                      </Fragment>
                    ))
                  : trip.catalog.title}
              </h3>
              {trip.catalog.localTitle !== trip.catalog.title && (
                <p className="folioLocalSub">{trip.catalog.localTitle}</p>
              )}
            </div>
            <span className="folioStamp">{trip.catalog.theme}</span>
          </div>

          <div className="folioFoot">
            <span aria-hidden="true" className="folioOpenHint">
              {isInteractiveCenter ? '轻点展卷 ↗' : '移至展台'}
            </span>

            <div className="folioMetaRow">
              <Icon name="calendar" />
              <span className="folioMetaText">
                {trip.catalog.displayDate} · {trip.catalog.durationLabel}
              </span>
            </div>

            <div className="folioRoute">{trip.catalog.compactRoute}</div>

            {deepLinks.length > 0 && (
              <div className="folioDeepLinks" data-count={deepLinks.length}>
                {deepLinks.map((link) => (
                  <a
                    className="folioDeepLink"
                    draggable={false}
                    href={link.href}
                    key={link.label}
                    onClick={(event) => handleDeepLinkClick(event, link.href)}
                    onFocus={() => prefetchTripDocument(link.href)}
                    rel={trip.siteMode === 'external' ? 'noreferrer' : undefined}
                    tabIndex={isInteractiveCenter ? 0 : -1}
                    target={trip.siteMode === 'external' ? '_blank' : undefined}
                  >
                    <Icon name={mapLinkIcon(link.icon)} />
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
