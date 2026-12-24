import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AtlasSection } from './components/AtlasSection';
import { CinematicSection } from './components/CinematicSection';
import { Footer } from './components/Footer';
import { HeroStage } from './components/HeroStage';
import { JourneyShelf } from './components/JourneyShelf';
import { Masthead, type NavSectionId } from './components/Masthead';
import { QuickAtlasModal } from './components/QuickAtlasModal';
import { TopicsArchive } from './components/TopicsArchive';
import { TripTheaterOverlay } from './components/TripTheaterOverlay';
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
import { getScrollBehavior } from './motion/motionKit';
import { useTripTransition } from './motion/useTripTransition';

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
  const portalContentRef = useRef<HTMLDivElement>(null);

  const {
    state: theaterState,
    stageRef,
    bookRef,
    coverLeafRef,
    innerPageRef,
    iframeRef,
    openTrip,
    closeTrip,
    markFrameReady,
  } = useTripTransition();

  const isTheaterOpen = theaterState.phase !== 'idle';
  const isAnyOverlayOpen = isTheaterOpen || isQuickIndexOpen;

  // Apply `inert` to background portal whenever Theater or Quick Atlas Modal is open.
  useEffect(() => {
    const el = portalContentRef.current as (HTMLDivElement & { inert: boolean }) | null;
    if (!el) return;
    el.inert = isAnyOverlayOpen;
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

  // Scroll-triggered decorative hairline rule draw (NEVER hides text at opacity: 0!)
  useEffect(() => {
    const headers = Array.from(document.querySelectorAll<HTMLElement>('[data-hairline-reveal]'));
    if (headers.length === 0) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      headers.forEach((el) => el.classList.add('isEntered'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('isEntered');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    headers.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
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

  // Sync Masthead active section pill with viewport scroll position
  useEffect(() => {
    const sectionIds: NavSectionId[] = ['journeys', 'atlas', 'films', 'topics'];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (sections.length === 0) return;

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

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Global keyboard shortcuts: ⌘K / Ctrl+K, and `/` (ignored inside inputs or active Theater!)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTheaterOpen) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        quickIndexTriggerRef.current = document.activeElement as HTMLElement | null;
        setIsQuickIndexOpen((prev) => !prev);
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
        setIsQuickIndexOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTheaterOpen]);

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
      void openTrip(trip, { href, sourceEl, triggerEl });
    },
    [openTrip]
  );

  const handleCloseQuickIndex = useCallback(() => {
    setIsQuickIndexOpen(false);
    const trigger = quickIndexTriggerRef.current;
    if (trigger && typeof trigger.focus === 'function') {
      window.requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    }
  }, []);

  const handleQuickIndexSelect = useCallback(
    (trip: PortalTrip, href: string) => {
      setIsQuickIndexOpen(false);
      setActiveTripSlug(trip.slug);
      const cardEl = document.querySelector<HTMLElement>(`.folioCard[data-slug="${trip.slug}"]`);
      void openTrip(trip, {
        href,
        sourceEl: cardEl,
        triggerEl: quickIndexTriggerRef.current,
      });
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
            setIsQuickIndexOpen(true);
          }}
          sealChar={portalConfig.brand.seal}
        />

        <main>
          <HeroStage
            onBrowseJourneys={() => scrollToSection('journeys')}
            onOpenAtlas={() => scrollToSection('atlas')}
            onOpenHeroTrip={handleOpenTrip}
            onSelectHeroTrip={handleSelectHeroTrip}
            portal={portalConfig}
            telemetry={telemetry}
            trips={orderedTrips}
          />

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

          <AtlasSection
            activeTrip={activeTrip}
            onOpenTrip={handleOpenTrip}
            onSelectTrip={handleSelectAtlasTrip}
            onShowOverview={() => dispatchAtlasMode({ type: 'showOverview' })}
            orderedTrips={orderedTrips}
            panelMode={atlasPanelMode}
            portal={portalConfig}
          />

          <CinematicSection isTheaterOpen={isTheaterOpen} onOpenTrip={handleOpenTrip} />

          <TopicsArchive
            compactView={compactView}
            onChangeCompactView={setCompactView}
            onOpenTrip={handleOpenTrip}
            onSelectTopic={handleSelectTopic}
            topics={portalTopics}
            trips={filteredTrips.length > 0 ? filteredTrips : orderedTrips}
          />
        </main>

        <Footer
          brandName={portalConfig.brand.name}
          brandSubtitle={portalConfig.brand.englishTitle}
          sealChar={portalConfig.brand.seal}
          tagline={portalConfig.brand.colophon}
        />
      </div>

      <QuickAtlasModal
        isOpen={isQuickIndexOpen}
        onClose={handleCloseQuickIndex}
        onSelectEntry={handleQuickIndexSelect}
        trips={orderedTrips}
      />

      <TripTheaterOverlay
        bookRef={bookRef}
        coverLeafRef={coverLeafRef}
        iframeRef={iframeRef}
        innerPageRef={innerPageRef}
        onClose={() => void closeTrip()}
        onFrameLoad={markFrameReady}
        stageRef={stageRef}
        state={theaterState}
      />
    </div>
  );
}

export default App;
