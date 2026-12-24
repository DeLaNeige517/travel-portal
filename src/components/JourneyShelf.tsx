import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PortalFacets, PortalTrip } from '../data/registry';
import type { JourneySortOrder } from '../lib/journeyFilters';
import { animateFlipElements, getScrollBehavior } from '../motion/motionKit';
import { Icon } from './Icons';
import { JourneyFolioCard } from './JourneyFolioCard';

type JourneyShelfProps = {
  trips: PortalTrip[];
  totalTripCount: number;
  facets: PortalFacets;
  selectedRegion: string;
  selectedTheme: string;
  query: string;
  sortOrder: JourneySortOrder;
  activeTripSlug: string;
  morphSourceSlug: string | null;
  returnedSlug: string | null;
  onSelectRegion: (region: string) => void;
  onSelectTheme: (theme: string) => void;
  onQueryChange: (query: string) => void;
  onToggleSortOrder: () => void;
  onResetFilters: () => void;
  onOpenTrip: (
    trip: PortalTrip,
    href: string,
    sourceEl: HTMLElement | null,
    triggerEl: HTMLElement | null
  ) => void;
};

type SlidingFilterRailProps = {
  ariaLabel: string;
  items: Array<{ value: string; label: string; count?: number }>;
  activeValue: string;
  onSelect: (value: string) => void;
};

function SlidingFilterRail({ ariaLabel, items, activeValue, onSelect }: SlidingFilterRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [slider, setSlider] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    const syncSlider = () => {
      const rail = railRef.current;
      const activeBtn = btnRefs.current[activeValue];
      if (!rail || !activeBtn) return;
      setSlider({
        x: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true,
      });
    };

    syncSlider();
    window.addEventListener('resize', syncSlider);
    return () => window.removeEventListener('resize', syncSlider);
  }, [activeValue, items.length]);

  return (
    <div aria-label={ariaLabel} className="filterRailWrap" ref={railRef} role="group">
      {slider.ready && (
        <span
          aria-hidden="true"
          className="filterPillSlider"
          style={{
            width: `${slider.width}px`,
            transform: `translate3d(${slider.x}px, 0, 0)`,
          }}
        />
      )}
      {items.map((item) => {
        const isActive = item.value === activeValue;
        return (
          <button
            aria-pressed={isActive}
            className={`filterChip${isActive ? ' isActive' : ''}`}
            key={item.value}
            onClick={() => onSelect(item.value)}
            ref={(el) => {
              btnRefs.current[item.value] = el;
            }}
            type="button"
          >
            {item.label}
            {item.count !== undefined && item.count > 1 ? ` (${item.count})` : ''}
          </button>
        );
      })}
    </div>
  );
}

const INITIAL_DESKTOP_LIMIT = 6;

export function JourneyShelf({
  trips,
  totalTripCount,
  facets,
  selectedRegion,
  selectedTheme,
  query,
  sortOrder,
  activeTripSlug,
  morphSourceSlug,
  returnedSlug,
  onSelectRegion,
  onSelectTheme,
  onQueryChange,
  onToggleSortOrder,
  onResetFilters,
  onOpenTrip,
}: JourneyShelfProps) {
  const shelfRef = useRef<HTMLDivElement>(null);
  const slotMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const [activeSlide, setActiveSlide] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const visibleTrips = showAll ? trips : trips.slice(0, INITIAL_DESKTOP_LIMIT);
  const hiddenCount = Math.max(0, trips.length - visibleTrips.length);
  const layoutKey = visibleTrips.map((trip) => trip.slug).join('|');

  const registerSlotRef = useCallback((slug: string, el: HTMLElement | null) => {
    if (el) {
      slotMapRef.current.set(slug, el);
    } else {
      slotMapRef.current.delete(slug);
    }
  }, []);

  const captureCurrentRects = useCallback(() => {
    const nextMap = new Map<string, DOMRect>();
    slotMapRef.current.forEach((el, slug) => {
      nextMap.set(slug, el.getBoundingClientRect());
    });
    prevRectsRef.current = nextMap;
  }, []);

  // FLIP Grid Reflow whenever filtering, searching, or sorting reorders visible books!
  useLayoutEffect(() => {
    if (prevRectsRef.current.size > 0) {
      const entries = visibleTrips
        .map((trip) => {
          const el = slotMapRef.current.get(trip.slug);
          return el ? { key: trip.slug, el } : null;
        })
        .filter((item): item is { key: string; el: HTMLElement } => Boolean(item));
      animateFlipElements(entries, prevRectsRef.current);
      prevRectsRef.current = new Map();
    }
  }, [layoutKey, visibleTrips]);

  const regionItems = [
    { value: '全部', label: '全部地区' },
    ...facets.regions.map((item) => ({
      value: item.label,
      label: item.label,
      count: item.count,
    })),
  ];

  const themeItems = [
    { value: '全部', label: '全部主题' },
    ...facets.themes.map((item) => ({
      value: item.label,
      label: item.label,
      count: item.count,
    })),
  ];

  const hasActiveFilter =
    selectedRegion !== '全部' || selectedTheme !== '全部' || query.trim().length > 0;

  useEffect(() => {
    const shelf = shelfRef.current;
    if (!shelf) return;

    const onScroll = () => {
      const cards = Array.from(shelf.querySelectorAll<HTMLElement>('.folioCardSlot'));
      if (cards.length === 0) return;
      const center = shelf.scrollLeft + shelf.clientWidth / 2;
      let nearest = 0;
      let minDist = Number.POSITIVE_INFINITY;
      cards.forEach((card, idx) => {
        const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
        if (dist < minDist) {
          minDist = dist;
          nearest = idx;
        }
      });
      setActiveSlide(nearest);
    };

    shelf.addEventListener('scroll', onScroll, { passive: true });
    return () => shelf.removeEventListener('scroll', onScroll);
  }, [visibleTrips.length]);

  const scrollToSlide = (index: number) => {
    const shelf = shelfRef.current;
    const card = shelf?.querySelectorAll<HTMLElement>('.folioCardSlot')[index];
    if (!shelf || !card) return;
    shelf.scrollTo({
      left: card.offsetLeft - (shelf.clientWidth - card.offsetWidth) / 2,
      behavior: getScrollBehavior(),
    });
    setActiveSlide(index);
  };

  return (
    <section className="journeySection paperBandElevated" id="journeys">
      <div className="sectionInner">
        <div className="sectionHeader" data-hairline-reveal>
          <div>
            <span className="sectionKicker">FEATURED FOLIOS</span>
            <h2>精选旅程卷册</h2>
          </div>
          <p>每一卷都是一座独立排版的旅行站点——支持同地多主题重访，轻点书封即可展卷。</p>
          <span className="tabular" style={{ color: 'var(--ink-muted)', fontSize: '14px' }}>
            共收录 <strong style={{ color: 'var(--ink-primary)' }}>{totalTripCount}</strong> 卷
          </span>
        </div>

        <div className="journeyToolbar">
          <div className="journeyToolbarRow">
            <div className="facetCluster">
              <span className="facetLabel">目的地</span>
              <SlidingFilterRail
                activeValue={selectedRegion}
                ariaLabel="按地区筛选旅程"
                items={regionItems}
                onSelect={(val) => {
                  captureCurrentRects();
                  onSelectRegion(val);
                }}
              />
            </div>

            <div className="toolbarUtilities">
              <button
                aria-label={`当前排序：${sortOrder === 'asc' ? '时间正序' : '最新优先'}，点击切换`}
                className="sortToggle"
                onClick={() => {
                  captureCurrentRects();
                  onToggleSortOrder();
                }}
                type="button"
              >
                <Icon name="sort" />
                <span>{sortOrder === 'asc' ? '时间正序' : '最新优先'}</span>
              </button>

              <label className="searchField">
                <Icon name="search" />
                <input
                  aria-label="搜索旅程、城市、主题或日期"
                  onChange={(event) => {
                    captureCurrentRects();
                    onQueryChange(event.target.value);
                  }}
                  placeholder="搜索城市、主题或日期"
                  type="search"
                  value={query}
                />
                {query && (
                  <button
                    aria-label="清空搜索关键词"
                    className="searchClearBtn"
                    onClick={() => {
                      captureCurrentRects();
                      onQueryChange('');
                    }}
                    type="button"
                  >
                    <Icon name="close" />
                  </button>
                )}
              </label>
            </div>
          </div>

          <div className="journeyToolbarRow">
            <div className="facetCluster">
              <span className="facetLabel">主题</span>
              <SlidingFilterRail
                activeValue={selectedTheme}
                ariaLabel="按主题筛选旅程"
                items={themeItems}
                onSelect={(val) => {
                  captureCurrentRects();
                  onSelectTheme(val);
                }}
              />
            </div>
          </div>
        </div>

        {hasActiveFilter && (
          <div aria-live="polite" className="activeFilterBanner">
            <span>
              当前筛选：
              {selectedRegion !== '全部' ? ` 地区「${selectedRegion}」` : ''}
              {selectedTheme !== '全部' ? ` 主题「${selectedTheme}」` : ''}
              {query.trim() ? ` 关键词「${query.trim()}」` : ''} · 匹配{' '}
              <strong className="tabular">{trips.length}</strong> 卷
            </span>
            <button
              onClick={() => {
                captureCurrentRects();
                onResetFilters();
              }}
              type="button"
            >
              重置全部
            </button>
          </div>
        )}

        {visibleTrips.length > 0 ? (
          <>
            <div
              aria-label="精选旅程书架"
              className="journeyShelf"
              data-count={visibleTrips.length}
              ref={shelfRef}
              role="region"
            >
              {visibleTrips.map((trip, index) => (
                <JourneyFolioCard
                  index={index}
                  isMorphSource={morphSourceSlug === trip.slug}
                  isReturned={returnedSlug === trip.slug}
                  isSelected={activeTripSlug === trip.slug}
                  key={trip.slug}
                  onOpenTrip={onOpenTrip}
                  registerSlotRef={registerSlotRef}
                  total={visibleTrips.length}
                  trip={trip}
                />
              ))}
            </div>

            {visibleTrips.length > 1 && (
              <div className="journeyCarouselMeta">
                <span>左右滑动翻阅</span>
                <div aria-label="切换旅程卷册" className="journeyDots">
                  {visibleTrips.map((trip, idx) => (
                    <button
                      aria-label={`查看第 ${idx + 1} 卷：${trip.catalog.localTitle}`}
                      aria-pressed={idx === activeSlide}
                      className={idx === activeSlide ? 'isActive' : ''}
                      key={trip.slug}
                      onClick={() => scrollToSlide(idx)}
                      type="button"
                    />
                  ))}
                </div>
                <span aria-live="polite" className="journeyCounter">
                  <strong>{String(activeSlide + 1).padStart(2, '0')}</strong> /{' '}
                  {String(visibleTrips.length).padStart(2, '0')}
                </span>
              </div>
            )}

            {hiddenCount > 0 && (
              <div className="shelfExpandBar">
                <button
                  className="shelfExpandBtn"
                  onClick={() => setShowAll(true)}
                  type="button"
                >
                  展开其余 {hiddenCount} 卷旅程
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="journeyEmptyState">
            <p style={{ margin: 0 }}>当前筛选条件下暂无匹配的旅程卷册。</p>
            <button
              onClick={() => {
                captureCurrentRects();
                onResetFilters();
              }}
              type="button"
            >
              查看全部 {totalTripCount} 卷旅程
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
