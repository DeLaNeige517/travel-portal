import { Fragment, useEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import type { PortalTrip } from '../data/registry';
import { isPlainPrimaryClick, prefetchTripDocument } from '../lib/tripNavigation';
import { prefersReducedMotion } from '../motion/motionKit';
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
  const cardRectRef = useRef<DOMRect | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const tiltRafRef = useRef<number>(0);
  const tiltStateRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0, gx: 50, gy: 35 });

  const [primaryLink, ...deepLinks] = trip.links;
  const isInteractiveCenter = displayMode === 'grid' || isStageActive;

  useEffect(() => {
    registerSlotRef?.(trip.slug, slotRef.current);
    return () => registerSlotRef?.(trip.slug, null);
  }, [registerSlotRef, trip.slug]);

  useEffect(() => {
    if (!isInteractiveCenter && cardRef.current) {
      cardRectRef.current = null;
      tiltStateRef.current.tx = 0;
      tiltStateRef.current.ty = 0;
      tiltStateRef.current.cx = 0;
      tiltStateRef.current.cy = 0;
      cardRef.current.style.setProperty('--tilt-x', '0deg');
      cardRef.current.style.setProperty('--tilt-y', '0deg');
    }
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

  const runTiltLoop = () => {
    const card = cardRef.current;
    if (!card) {
      tiltRafRef.current = 0;
      return;
    }
    const state = tiltStateRef.current;
    state.cx += (state.tx - state.cx) * 0.16;
    state.cy += (state.ty - state.cy) * 0.16;

    card.style.setProperty('--tilt-x', `${state.cx.toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${state.cy.toFixed(2)}deg`);
    card.style.setProperty('--glint-x', `${state.gx.toFixed(1)}%`);
    card.style.setProperty('--glint-y', `${state.gy.toFixed(1)}%`);

    if (Math.abs(state.tx - state.cx) > 0.04 || Math.abs(state.ty - state.cy) > 0.04) {
      tiltRafRef.current = window.requestAnimationFrame(runTiltLoop);
    } else {
      tiltRafRef.current = 0;
    }
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLElement>) => {
    schedulePrefetch(primaryLink.href);
    if (!isInteractiveCenter || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    if (cardRef.current) {
      cardRectRef.current = cardRef.current.getBoundingClientRect();
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!isInteractiveCenter || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const card = cardRef.current;
    if (!card) return;
    const rect = cardRectRef.current ?? card.getBoundingClientRect();
    cardRectRef.current = rect;
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    tiltStateRef.current.tx = -ny * 7.2;
    tiltStateRef.current.ty = nx * 8.6;
    tiltStateRef.current.gx = (nx + 0.5) * 100;
    tiltStateRef.current.gy = (ny + 0.5) * 100;

    if (!tiltRafRef.current) {
      tiltRafRef.current = window.requestAnimationFrame(runTiltLoop);
    }
  };

  const handlePointerLeave = () => {
    cancelPrefetch();
    cardRectRef.current = null;
    tiltStateRef.current.tx = 0;
    tiltStateRef.current.ty = 0;
    if (!tiltRafRef.current && cardRef.current) {
      tiltRafRef.current = window.requestAnimationFrame(runTiltLoop);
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
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        ref={cardRef}
        style={
          {
            '--trip-accent': trip.theme.accent,
            '--trip-surface': trip.theme.surface,
            '--trip-ink': trip.theme.ink,
          } as CSSProperties
        }
      >
        {/* 3D Cream Layered Page-Edge Stack along the right rim */}
        <span aria-hidden="true" className="folioPageEdges" />

        {/* Front Hardcover Board (subtly swings ajar on center hover!) */}
        <div className="folioBookCover">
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
                ? `翻开《${trip.catalog.localTitle}》完整旅程`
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
