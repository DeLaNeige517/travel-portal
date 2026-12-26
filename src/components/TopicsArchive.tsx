import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { PortalTopicConfig, PortalTrip } from '../data/registry';
import { isPlainPrimaryClick, prefetchTripDocument } from '../lib/tripNavigation';
import { getVisibleDisclosure, prefersReducedMotion } from '../motion/motionKit';
import { Icon } from './Icons';

type TopicsArchiveProps = {
  topics: PortalTopicConfig[];
  trips: PortalTrip[];
  compactView: 'list' | 'grid';
  onChangeCompactView: (view: 'list' | 'grid') => void;
  onSelectTopic: (topic: PortalTopicConfig) => void;
  onOpenTrip: (
    trip: PortalTrip,
    href: string,
    sourceEl: HTMLElement | null,
    triggerEl: HTMLElement | null
  ) => void;
};

export function TopicsArchive({
  topics,
  trips,
  compactView,
  onChangeCompactView,
  onSelectTopic,
  onOpenTrip,
}: TopicsArchiveProps) {
  const [previewSlug, setPreviewSlug] = useState<string>(trips[0]?.slug ?? '');
  const [previousPreviewSlug, setPreviousPreviewSlug] = useState<string | null>(null);
  const ledgerListRef = useRef<HTMLDivElement>(null);
  const ledgerRowRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hasIndicatorMeasuredRef = useRef(false);
  const tileRectRef = useRef<WeakMap<HTMLElement, { left: number; top: number; width: number; height: number }>>(
    new WeakMap()
  );
  const [rowIndicator, setRowIndicator] = useState<{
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

  const previewTrip = trips.find((trip) => trip.slug === previewSlug) ?? trips[0];
  const previousPreviewTrip =
    previousPreviewSlug && previousPreviewSlug !== previewTrip?.slug
      ? trips.find((trip) => trip.slug === previousPreviewSlug) ?? null
      : null;

  const selectPreviewTrip = (nextSlug: string) => {
    if (nextSlug === previewSlug) return;
    setPreviousPreviewSlug(previewSlug);
    setPreviewSlug(nextSlug);
  };

  // Pure-GPU gliding vertical indicator bar (snaps cleanly on mount/resize, glides on row change)
  useEffect(() => {
    if (compactView !== 'list' || !previewTrip) return;
    const syncBar = (allowAnimate: boolean) => {
      const row = ledgerRowRefs.current[previewTrip.slug];
      if (!row) return;
      const shouldAnimate = allowAnimate && hasIndicatorMeasuredRef.current;
      hasIndicatorMeasuredRef.current = true;
      setRowIndicator({
        y: row.offsetTop + 10,
        height: Math.max(24, row.offsetHeight - 20),
        ready: true,
        animated: shouldAnimate,
      });
    };

    syncBar(true);
    const onResize = () => syncBar(false);
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && ledgerListRef.current) {
      ro = new ResizeObserver(onResize);
      ro.observe(ledgerListRef.current);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [compactView, previewTrip, trips.length]);

  const handleTopicPointerEnter = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      tileRectRef.current.set(event.currentTarget, {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
    }
  };

  const handleTopicPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    let rect = tileRectRef.current.get(event.currentTarget);
    if (!rect) {
      const r = event.currentTarget.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      rect = { left: r.left, top: r.top, width: r.width, height: r.height };
      tileRectRef.current.set(event.currentTarget, rect);
    }
    const nx = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
    const mx = (nx + 0.5) * 100;
    const my = (ny + 0.5) * 100;
    event.currentTarget.style.setProperty('--mx', `${mx.toFixed(1)}%`);
    event.currentTarget.style.setProperty('--my', `${my.toFixed(1)}%`);
    event.currentTarget.style.setProperty('--tile-tx', `${(-ny * 6.8).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--tile-ty', `${(nx * 6.8).toFixed(2)}deg`);
  };

  const handleTopicPointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
    tileRectRef.current.delete(event.currentTarget);
    event.currentTarget.style.setProperty('--tile-tx', '0deg');
    event.currentTarget.style.setProperty('--tile-ty', '0deg');
  };

  const handleTripClick = (
    event: MouseEvent<HTMLAnchorElement>,
    trip: PortalTrip,
    href: string
  ) => {
    if (trip.siteMode !== 'mounted' || !isPlainPrimaryClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenTrip(trip, href, event.currentTarget, event.currentTarget);
  };

  const previewDisclosure = getVisibleDisclosure(previewTrip?.disclosure.routePreviewText);

  return (
    <section className="archiveSection paperBand" id="topics">
      <div className="sectionInner">
        <div className="subSectionHeader" data-hairline-reveal>
          <div>
            <span className="sectionKicker">TRAVEL THEMES</span>
            <h2>主题入口</h2>
          </div>
        </div>

        <div className="topicRail">
          {topics.map((topic) => (
            <button
              className="topicTile"
              key={topic.label}
              onClick={() => onSelectTopic(topic)}
              onPointerEnter={handleTopicPointerEnter}
              onPointerLeave={handleTopicPointerLeave}
              onPointerMove={handleTopicPointerMove}
              type="button"
            >
              <img
                alt=""
                decoding="async"
                height={topic.imageHeight}
                loading="lazy"
                sizes="(max-width: 640px) 46vw, 240px"
                src={topic.image}
                srcSet={topic.imageSrcSet}
                width={topic.imageWidth}
              />
              <span aria-hidden="true" className="topicScrim" />
              <span aria-hidden="true" className="topicSheen" />
              <span className="topicContent">
                <Icon name={topic.icon} />
                <strong>{topic.label}</strong>
                <small>{topic.description}</small>
                <Icon className="topicArrow" name="arrow" />
              </span>
            </button>
          ))}
        </div>

        <div className="subSectionHeader" data-hairline-reveal>
          <div>
            <span className="sectionKicker">MASTER LEDGER</span>
            <h2>全部行笺名录</h2>
          </div>

          <div
            aria-label="切换名录视图"
            className="viewToggleGroup"
            data-view={compactView}
            role="group"
          >
            <span aria-hidden="true" className="viewToggleSlider" />
            <button
              aria-label="名录列表视图"
              aria-pressed={compactView === 'list'}
              className={`viewToggleBtn${compactView === 'list' ? ' isActive' : ''}`}
              onClick={() => onChangeCompactView('list')}
              type="button"
            >
              <Icon name="list" />
              <span>名录</span>
            </button>
            <button
              aria-label="缩略网格视图"
              aria-pressed={compactView === 'grid'}
              className={`viewToggleBtn${compactView === 'grid' ? ' isActive' : ''}`}
              onClick={() => onChangeCompactView('grid')}
              type="button"
            >
              <Icon name="grid" />
              <span>网格</span>
            </button>
          </div>
        </div>

        {compactView === 'list' ? (
          <div className="ledgerSplit">
            <div className="ledgerList" ref={ledgerListRef}>
              {rowIndicator.ready && (
                <span
                  aria-hidden="true"
                  className={`ledgerActiveIndicator${rowIndicator.animated ? ' isAnimated' : ''}`}
                  style={{
                    transform: `translate3d(0, ${rowIndicator.y}px, 0) scaleY(${rowIndicator.height})`,
                  }}
                />
              )}

              {trips.map((trip, index) => {
                const primaryHref = trip.links[0]?.href ?? trip.mountPath;
                const isPreviewed = previewTrip?.slug === trip.slug;
                return (
                  <a
                    className={`ledgerRow${isPreviewed ? ' isPreviewed' : ''}`}
                    draggable={false}
                    href={primaryHref}
                    key={trip.slug}
                    onClick={(event) => handleTripClick(event, trip, primaryHref)}
                    onFocus={() => {
                      selectPreviewTrip(trip.slug);
                      prefetchTripDocument(primaryHref);
                    }}
                    onMouseEnter={() => {
                      selectPreviewTrip(trip.slug);
                      prefetchTripDocument(primaryHref);
                    }}
                    ref={(el) => {
                      ledgerRowRefs.current[trip.slug] = el;
                    }}
                    rel={trip.siteMode === 'external' ? 'noreferrer' : undefined}
                    target={trip.siteMode === 'external' ? '_blank' : undefined}
                  >
                    <span className="ledgerNum">{String(index + 1).padStart(2, '0')}</span>
                    <span className="ledgerMain">
                      <strong>{trip.catalog.localTitle}</strong>
                      <small>{trip.catalog.compactRoute}</small>
                    </span>
                    <span className="ledgerTags">
                      {trip.destinationVisitCount > 1 && (
                        <span className="ledgerVolumeTag">同地第 {trip.visitIndex} 卷</span>
                      )}
                      <span className="ledgerTag">
                        {trip.destination.name} · {trip.catalog.theme}
                      </span>
                    </span>
                    <span className="ledgerDate">{trip.catalog.displayDate}</span>
                    <Icon name="arrow" />
                  </a>
                );
              })}
            </div>

            {previewTrip && (
              <a
                aria-label={`展卷阅读《${previewTrip.catalog.localTitle}》`}
                className="ledgerPreviewPlate"
                href={previewTrip.links[0]?.href ?? previewTrip.mountPath}
                onClick={(event) =>
                  handleTripClick(
                    event,
                    previewTrip,
                    previewTrip.links[0]?.href ?? previewTrip.mountPath
                  )
                }
                onFocus={() =>
                  prefetchTripDocument(previewTrip.links[0]?.href ?? previewTrip.mountPath)
                }
                onMouseEnter={() =>
                  prefetchTripDocument(previewTrip.links[0]?.href ?? previewTrip.mountPath)
                }
                rel={previewTrip.siteMode === 'external' ? 'noreferrer' : undefined}
                target={previewTrip.siteMode === 'external' ? '_blank' : undefined}
              >
                <div className="ledgerPreviewMedia">
                  {previousPreviewTrip && (
                    <img
                      alt=""
                      className="ledgerPreviewUnder"
                      decoding="async"
                      sizes="290px"
                      src={previousPreviewTrip.media.cover.src}
                      srcSet={previousPreviewTrip.media.cover.srcSet}
                    />
                  )}
                  <img
                    alt=""
                    className="ledgerPreviewTop"
                    decoding="async"
                    key={previewTrip.slug}
                    sizes="290px"
                    src={previewTrip.media.cover.src}
                    srcSet={previewTrip.media.cover.srcSet}
                  />
                  <span aria-hidden="true" className="ledgerPreviewCue">
                    轻点展卷 ↗
                  </span>
                </div>
                <div className="ledgerPreviewBody">
                  <strong>{previewTrip.catalog.localTitle}</strong>
                  <span>
                    {previewTrip.catalog.displayDate} · {previewTrip.catalog.durationLabel}
                  </span>
                  {previewDisclosure && (
                    <small className="ledgerPreviewDisclosure">{previewDisclosure}</small>
                  )}
                </div>
              </a>
            )}
          </div>
        ) : (
          <div className="ledgerGrid">
            {trips.map((trip) => {
              const primaryHref = trip.links[0]?.href ?? trip.mountPath;
              return (
                <a
                  className="ledgerGridCard"
                  href={primaryHref}
                  key={trip.slug}
                  onClick={(event) => handleTripClick(event, trip, primaryHref)}
                  onFocus={() => prefetchTripDocument(primaryHref)}
                  onMouseEnter={() => prefetchTripDocument(primaryHref)}
                  rel={trip.siteMode === 'external' ? 'noreferrer' : undefined}
                  target={trip.siteMode === 'external' ? '_blank' : undefined}
                >
                  <img
                    alt=""
                    decoding="async"
                    height={trip.media.routePreview.height}
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, 360px"
                    src={trip.media.routePreview.src}
                    srcSet={trip.media.routePreview.srcSet}
                    width={trip.media.routePreview.width}
                  />
                  <span>
                    {trip.catalog.displayDate} · {trip.destination.name}
                    {trip.destinationVisitCount > 1 ? ` · 第 ${trip.visitIndex} 卷` : ''}
                  </span>
                  <strong>{trip.catalog.localTitle}</strong>
                  <small>{trip.catalog.compactRoute}</small>
                </a>
              );
            })}
          </div>
        )}

        <div className="futureHorizon">
          <span aria-hidden="true" className="futureHorizonIcon">
            +
          </span>
          <span>未来的行程与重访卷册，正在路上</span>
        </div>
      </div>
    </section>
  );
}
