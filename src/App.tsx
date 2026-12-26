import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AtlasSection } from './components/AtlasSection';
import { Footer } from './components/Footer';
import { HeroStage } from './components/HeroStage';
import { JourneyShelf } from './components/JourneyShelf';
import { Masthead, type NavSectionId } from './components/Masthead';
import { journeys, toJourney } from './data/journeys';
import {
  getDefaultFeaturedTrip,
  getPortalTelemetry,
  portalConfig,
  portalFacets,
  portalTopics,
  trips,
  type PortalTopicConfig,
  type PortalTrip,
} from './data/registry';
import { atlasPanelReducer } from './lib/atlasPanel';
import { filterJourneysByFacets, type JourneySortOrder } from './lib/journeyFilters';
import { scheduleIdleTask } from './lib/mediaPreloader';
import { getScrollBehavior } from './motion/motionKit';
import { useTripTransition } from './motion/useTripTransition';

type TripTheaterComponent =
  typeof import('./components/TripTheaterOverlay').TripTheaterOverlay;
type QuickAtlasComponent = typeof import('./components/QuickAtlasModal').QuickAtlasModal;

let LoadedTripTheater: TripTheaterComponent | null = null;
let tripTheaterPromise: Promise<{ default: TripTheaterComponent }> | null = null;

export function preloadTripTheater() {
  if (!tripTheaterPromise) {
    tripTheaterPromise = import('./components/TripTheaterOverlay').then((m) => {
      LoadedTripTheater = m.TripTheaterOverlay;
      return { default: m.TripTheaterOverlay };
    });
  }
  return tripTheaterPromise;
}

let LoadedQuickAtlas: QuickAtlasComponent | null = null;
let quickAtlasPromise: Promise<{ default: QuickAtlasComponent }> | null = null;

function preloadQuickAtlas() {
  if (!quickAtlasPromise) {
    quickAtlasPromise = import('./components/QuickAtlasModal').then((m) => {
      LoadedQuickAtlas = m.QuickAtlasModal;
      return { default: m.QuickAtlasModal };
    });
  }
  return quickAtlasPromise;
}

const CinematicSection = lazy(() =>
  import('./components/CinematicSection').then((m) => ({ default: m.CinematicSection }))
);
const TopicsArchive = lazy(() =>
  import('./components/TopicsArchive').then((m) => ({ default: m.TopicsArchive }))
);
const LazyQuickAtlasModal = lazy(preloadQuickAtlas);
const LazyTripTheaterOverlay = lazy(preloadTripTheater);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function App() {
  const defaultTrip = getDefaultFeaturedTrip();
  const telemetry = useMemo(() => getPortalTelemetry(), []);

  const [activeTripSlug, setActiveTripSlug] = useState<string>(defaultTrip.slug);
  const [atlasPanelMode, dispatchAtlasMode] = useReducer(atlasPanelReducer, 'overview');
  const [selectedRegion, setSelectedRegion] = useState<string>('全部');
  const [selectedTheme, setSelectedTheme] = useState<string>('全部');
  const [query, setQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<JourneySortOrder>('asc');
  const [compactView, setCompactView] = useState<'list' | 'grid'>('list');
  const [activeNavSection, setActiveNavSection] = useState<NavSectionId>('journeys');
  const [isQuickIndexOpen, setIsQuickIndexOpen] = useState(false);

  const quickIndexTriggerRef = useRef<HTMLElement | null>(null);
  const pendingQuickIndexFocusRef = useRef<HTMLElement | null>(null);
  const portalContentRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const {
    state: theaterState,
    stageRef,
    bookRef,
    spreadLeafRef,
    coverLeafRef,
    vellumLeafRef,
    innerPageRef,
    iframeRef,
    openTrip,
    closeTrip,
    enterSubSite,
    markFrameReady,
  } = useTripTransition();

  const isTheaterOpen = theaterState.phase !== 'idle';
  const isAnyOverlayOpen = isTheaterOpen || isQuickIndexOpen;

  const warmTripTheater = useCallback(() => {
    void preloadTripTheater();
  }, []);

  // Preload TripTheaterOverlay chunk during first-paint idle so first book-open is instant
  useEffect(() => {
    return scheduleIdleTask(() => {
      void preloadTripTheater();
    }, 1800);
  }, []);

  // Apply `inert` to background portal whenever Theater or Quick Atlas Modal is open,
  // and deterministically restore QuickAtlasModal trigger focus right after `inert` clears.
  useEffect(() => {
    const el = portalContentRef.current as (HTMLDivElement & { inert: boolean }) | null;
    if (!el) return;
    el.inert = isAnyOverlayOpen;

    if (isAnyOverlayOpen) return;
    const pendingTrigger = pendingQuickIndexFocusRef.current;
    if (!pendingTrigger) return;
    pendingQuickIndexFocusRef.current = null;

    if (!pendingTrigger.isConnected || typeof pendingTrigger.focus !== 'function') return;
    pendingTrigger.focus({ preventScroll: true });
    if (document.activeElement === pendingTrigger) return;

    const raf = window.requestAnimationFrame(() => {
      if (!el.inert && pendingTrigger.isConnected) {
        pendingTrigger.focus({ preventScroll: true });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isAnyOverlayOpen]);

  // Keep body scroll locked while Quick Atlas Modal is open (Theater manages its own lock).
  useEffect(() => {
    if (!isQuickIndexOpen) return;
    document.documentElement.classList.add('is-overlay-locked');
    return () => {
      if (!isTheaterOpen) {
        document.documentElement.classList.remove('is-overlay-locked');
      }
    };
  }, [isQuickIndexOpen, isTheaterOpen]);

  // Scroll-triggered decorative hairline rule draw (tracks lazy sections seamlessly; NEVER hides text!)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observed = new WeakSet<HTMLElement>();

    const observer = reduced
      ? null
      : new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('isEntered');
                observer?.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.15 }
        );

    const bindHeaders = () => {
      const headers = Array.from(document.querySelectorAll<HTMLElement>('[data-hairline-reveal]'));
      headers.forEach((el) => {
        if (observed.has(el)) return;
        observed.add(el);
        if (reduced) {
          el.classList.add('isEntered');
        } else {
          observer?.observe(el);
        }
      });
    };

    bindHeaders();

    const mainEl = mainRef.current;
    const mutationObserver =
      mainEl && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            bindHeaders();
            const filmsEl = document.getElementById('films');
            const topicsEl = document.getElementById('topics');
            if (
              filmsEl &&
              topicsEl &&
              filmsEl.getAttribute('aria-busy') !== 'true' &&
              topicsEl.getAttribute('aria-busy') !== 'true'
            ) {
              mutationObserver?.disconnect();
            }
          })
        : null;

    if (mainEl && mutationObserver) {
      mutationObserver.observe(mainEl, { childList: true });
    }

    return () => {
      observer?.disconnect();
      mutationObserver?.disconnect();
    };
  }, []);

  const orderedTrips = useMemo(
    () => [...trips].sort((a, b) => a.catalog.startDate.localeCompare(b.catalog.startDate)),
    []
  );

  const filteredTrips = useMemo(() => {
    const matchedJourneys = filterJourneysByFacets(journeys, {
      region: selectedRegion,
      theme: selectedTheme,
      query,
      order: sortOrder,
    });
    const tripBySlug = new Map(trips.map((trip) => [trip.slug, trip]));
    return matchedJourneys
      .map((journey) => tripBySlug.get(journey.slug))
      .filter((trip): trip is PortalTrip => Boolean(trip));
  }, [query, selectedRegion, selectedTheme, sortOrder]);

  const activeTrip = useMemo(
    () => orderedTrips.find((trip) => trip.slug === activeTripSlug) ?? orderedTrips[0],
    [activeTripSlug, orderedTrips]
  );

  // Sync Masthead active section pill with viewport scroll position (re-binds when lazy sections hydrate)
  useEffect(() => {
    const sectionIds: NavSectionId[] = ['journeys', 'atlas', 'films', 'topics'];
    const observed = new Set<HTMLElement>();

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveNavSection(visible.target.id as NavSectionId);
        }
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    const syncSections = () => {
      const currentNodes = new Set(
        sectionIds
          .map((id) => document.getElementById(id))
          .filter((el): el is HTMLElement => Boolean(el))
      );

      observed.forEach((node) => {
        if (!currentNodes.has(node)) {
          observer.unobserve(node);
          observed.delete(node);
        }
      });

      currentNodes.forEach((node) => {
        if (!observed.has(node)) {
          observer.observe(node);
          observed.add(node);
        }
      });
    };

    syncSections();

    const mainEl = mainRef.current;
    const mutationObserver =
      mainEl && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            syncSections();
            const filmsEl = document.getElementById('films');
            const topicsEl = document.getElementById('topics');
            if (
              filmsEl &&
              topicsEl &&
              filmsEl.getAttribute('aria-busy') !== 'true' &&
              topicsEl.getAttribute('aria-busy') !== 'true'
            ) {
              mutationObserver?.disconnect();
            }
          })
        : null;

    if (mainEl && mutationObserver) {
      mutationObserver.observe(mainEl, { childList: true });
    }

    return () => {
      observer.disconnect();
      mutationObserver?.disconnect();
    };
  }, []);

  // Global keyboard shortcuts: ⌘K / Ctrl+K, and `/` (ignored inside inputs or active Theater!)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTheaterOpen) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (isQuickIndexOpen) {
          pendingQuickIndexFocusRef.current = quickIndexTriggerRef.current;
          setIsQuickIndexOpen(false);
          return;
        }
        quickIndexTriggerRef.current = document.activeElement as HTMLElement | null;
        void preloadQuickAtlas();
        setIsQuickIndexOpen(true);
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        event.preventDefault();
        quickIndexTriggerRef.current = document.activeElement as HTMLElement | null;
        void preloadQuickAtlas();
        setIsQuickIndexOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isQuickIndexOpen, isTheaterOpen]);

  const scrollToSection = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: getScrollBehavior(),
      block: 'start',
    });
  }, []);

  const handleOpenTrip = useCallback(
    (
      trip: PortalTrip,
      href: string,
      sourceEl: HTMLElement | null,
      triggerEl: HTMLElement | null
    ) => {
      setActiveTripSlug(trip.slug);
      const primaryHref = trip.links[0]?.href ?? trip.mountPath;
      const mode = href !== primaryHref ? 'direct' : 'overview';
      if (LoadedTripTheater) {
        void openTrip(trip, { href, sourceEl, triggerEl, mode });
        return;
      }
      void preloadTripTheater().then(() => {
        void openTrip(trip, { href, sourceEl, triggerEl, mode });
      });
    },
    [openTrip]
  );

  const handleCloseQuickIndex = useCallback(() => {
    pendingQuickIndexFocusRef.current = quickIndexTriggerRef.current;
    setIsQuickIndexOpen(false);
  }, []);

  const handleQuickIndexSelect = useCallback(
    (trip: PortalTrip, href: string) => {
      pendingQuickIndexFocusRef.current = null;
      setIsQuickIndexOpen(false);
      setActiveTripSlug(trip.slug);
      const cardEl = document.querySelector<HTMLElement>(`.folioCard[data-slug="${trip.slug}"]`);
      const primaryHref = trip.links[0]?.href ?? trip.mountPath;
      const mode = href !== primaryHref ? 'direct' : 'overview';
      const launch = () => {
        void openTrip(trip, {
          href,
          sourceEl: cardEl,
          triggerEl: quickIndexTriggerRef.current,
          mode,
        });
      };
      if (LoadedTripTheater) {
        launch();
        return;
      }
      void preloadTripTheater().then(launch);
    },
    [openTrip]
  );

  const handleSelectHeroTrip = useCallback(
    (trip: PortalTrip) => {
      setActiveTripSlug(trip.slug);
      dispatchAtlasMode({ type: 'showJourney' });
      scrollToSection('atlas');
    },
    [scrollToSection]
  );

  const handleSelectAtlasTrip = useCallback((slug: string, showPostcard = true) => {
    setActiveTripSlug(slug);
    if (showPostcard) {
      dispatchAtlasMode({ type: 'showJourney' });
    }
  }, []);

  const handleSelectTopic = useCallback(
    (topic: PortalTopicConfig) => {
      setSelectedRegion('全部');
      const filterKey = topic.filterKey;
      const matchesThemeFacet = portalFacets.themes.some(
        (item) => item.label === filterKey || item.label.includes(filterKey)
      );
      if (filterKey === '全部') {
        setSelectedTheme('全部');
        setQuery('');
      } else if (matchesThemeFacet) {
        const matched = portalFacets.themes.find(
          (item) => item.label === filterKey || item.label.includes(filterKey)
        );
        setSelectedTheme(matched?.label ?? filterKey);
        setQuery('');
      } else {
        const anyMatch = trips.some((trip) => toJourney(trip).tags.includes(filterKey));
        if (anyMatch) {
          setSelectedTheme(filterKey);
          setQuery('');
        } else {
          setSelectedTheme('全部');
          setQuery(filterKey);
        }
      }
      scrollToSection('journeys');
    },
    [scrollToSection]
  );

  const handleResetFilters = useCallback(() => {
    setSelectedRegion('全部');
    setSelectedTheme('全部');
    setQuery('');
  }, []);

  return (
    <div className="appShell">
      <div className="portalContent" ref={portalContentRef}>
        <a className="skipLink" href="#journeys">
          跳至精选旅程卷册
        </a>

        <Masthead
          activeSection={activeNavSection}
          brandName={portalConfig.brand.name}
          onNavigateSection={(id) => {
            setActiveNavSection(id);
            scrollToSection(id);
          }}
          onOpenQuickIndex={(trigger) => {
            quickIndexTriggerRef.current = trigger;
            void preloadQuickAtlas();
            setIsQuickIndexOpen(true);
          }}
          sealChar={portalConfig.brand.seal}
        />

        <main ref={mainRef}>
          <HeroStage
            onBrowseJourneys={() => scrollToSection('journeys')}
            onOpenAtlas={() => scrollToSection('atlas')}
            onOpenHeroTrip={handleOpenTrip}
            onSelectHeroTrip={handleSelectHeroTrip}
            portal={portalConfig}
            telemetry={telemetry}
            trips={orderedTrips}
          />

          <div
            onFocusCapture={warmTripTheater}
            onMouseEnter={warmTripTheater}
            onPointerDownCapture={warmTripTheater}
          >
            <JourneyShelf
              activeTripSlug={activeTripSlug}
              facets={portalFacets}
              morphSourceSlug={theaterState.sourceSlug}
              onOpenTrip={handleOpenTrip}
              onQueryChange={setQuery}
              onResetFilters={handleResetFilters}
              onSelectRegion={setSelectedRegion}
              onSelectTheme={setSelectedTheme}
              onToggleSortOrder={() =>
                setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
              }
              query={query}
              returnedSlug={theaterState.returnedSlug}
              selectedRegion={selectedRegion}
              selectedTheme={selectedTheme}
              sortOrder={sortOrder}
              totalTripCount={orderedTrips.length}
              trips={filteredTrips}
            />
          </div>

          <AtlasSection
            activeTrip={activeTrip}
            onOpenTrip={handleOpenTrip}
            onSelectTrip={handleSelectAtlasTrip}
            onShowOverview={() => dispatchAtlasMode({ type: 'showOverview' })}
            orderedTrips={orderedTrips}
            panelMode={atlasPanelMode}
            portal={portalConfig}
          />

          <Suspense
            fallback={
              <section
                aria-busy="true"
                aria-label="银幕行笺加载中"
                className="cinemaSection cinemaSectionFallback"
                id="films"
              />
            }
          >
            <CinematicSection isTheaterOpen={isTheaterOpen} onOpenTrip={handleOpenTrip} />
          </Suspense>

          <Suspense
            fallback={
              <section
                aria-busy="true"
                aria-label="主题入口与行笺名录加载中"
                className="archiveSection paperBand archiveSectionFallback"
                id="topics"
              />
            }
          >
            <TopicsArchive
              compactView={compactView}
              onChangeCompactView={setCompactView}
              onOpenTrip={handleOpenTrip}
              onSelectTopic={handleSelectTopic}
              topics={portalTopics}
              trips={filteredTrips.length > 0 ? filteredTrips : orderedTrips}
            />
          </Suspense>
        </main>

        <Footer
          brandName={portalConfig.brand.name}
          brandSubtitle={portalConfig.brand.englishTitle}
          sealChar={portalConfig.brand.seal}
          tagline={portalConfig.brand.colophon}
        />
      </div>

      {isQuickIndexOpen &&
        (LoadedQuickAtlas ? (
          <LoadedQuickAtlas
            isOpen={isQuickIndexOpen}
            onClose={handleCloseQuickIndex}
            onSelectEntry={handleQuickIndexSelect}
            trips={orderedTrips}
          />
        ) : (
          <Suspense fallback={null}>
            <LazyQuickAtlasModal
              isOpen={isQuickIndexOpen}
              onClose={handleCloseQuickIndex}
              onSelectEntry={handleQuickIndexSelect}
              trips={orderedTrips}
            />
          </Suspense>
        ))}

      {isTheaterOpen &&
        (LoadedTripTheater ? (
          <LoadedTripTheater
            bookRef={bookRef}
            coverLeafRef={coverLeafRef}
            iframeRef={iframeRef}
            innerPageRef={innerPageRef}
            onClose={() => void closeTrip()}
            onEnterSubSite={(target) => void enterSubSite(target)}
            onFrameLoad={markFrameReady}
            spreadLeafRef={spreadLeafRef}
            stageRef={stageRef}
            state={theaterState}
            vellumLeafRef={vellumLeafRef}
          />
        ) : (
          <Suspense fallback={null}>
            <LazyTripTheaterOverlay
              bookRef={bookRef}
              coverLeafRef={coverLeafRef}
              iframeRef={iframeRef}
              innerPageRef={innerPageRef}
              onClose={() => void closeTrip()}
              onEnterSubSite={(target) => void enterSubSite(target)}
              onFrameLoad={markFrameReady}
              spreadLeafRef={spreadLeafRef}
              stageRef={stageRef}
              state={theaterState}
              vellumLeafRef={vellumLeafRef}
            />
          </Suspense>
        ))}
    </div>
  );
}

export default App;
