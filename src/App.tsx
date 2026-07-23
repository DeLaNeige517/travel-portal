import { useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react';
import {
  acceptedCinematicClips,
  cinematicChapters,
  cinematicClipGroups,
  getAcceptedCinematicClipsBySite,
  type CinematicChapter,
  type CinematicClipSite
} from './data/cinematicMedia';
import { filterLabels, journeys, type FilterLabel, type Journey } from './data/journeys';
import { topics, type Topic } from './data/topics';
import { atlasPanelReducer } from './lib/atlasPanel';
import { filterJourneys, sortJourneysByStartDate } from './lib/journeyFilters';
import { buildMediaPreloadQueue, preloadMediaSequence } from './lib/mediaPreloader';

type IconName = Topic['icon'] | 'calendar' | 'search' | 'bookmark' | 'list' | 'grid' | 'pin' | 'arrow' | 'compass' | 'play' | 'pause' | 'film';

const iconPaths: Record<IconName, string> = {
  map: 'M4 6.5 10 4l6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5V6.5Zm6-2.5v13.5m6-11v13.5',
  food: 'M7 3v7m3-7v7m-5-7v6a3.5 3.5 0 0 0 7 0V3m5 0v18m0-18c3 2.5 4 5.5 3 9h-3',
  mountain: 'M3 19 9.5 7l4.5 7 2.5-3.5L22 19H3Zm6.5-12 2.2 5.1',
  city: 'M4 20V8l5-3 5 3v12M14 11h6v9M7 11h1m0 4h1m7 0h1',
  check: 'M7 4h10l2 2v14H5V6l2-2Zm3 8 2.2 2.2L16 10',
  review: 'M5 4h14v16H5V4Zm4 5h6m-6 4h6m-6 4h3',
  calendar: 'M7 3v4m10-4v4M4 8h16M5 5h14v15H5V5Z',
  search: 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Zm5.5-2 5 5',
  bookmark: 'M7 4h10v17l-5-3-5 3V4Z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  grid: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  pin: 'M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  compass: 'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm4-14-2.2 5.8L8 16l2.2-5.8L16 8Z',
  play: 'm9 7 8 5-8 5V7Z',
  pause: 'M9 7v10m6-10v10',
  film: 'M4 5h16v14H4V5Zm4 0v14m8-14v14M4 9h4m8 0h4M4 15h4m8 0h4'
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className ? `icon ${className}` : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  );
}

const mapPoints = [
  { id: 'uk-travel-journal-2026', label: '英国', top: '34%', left: '13%' },
  { id: 'tengchong-2026', label: '腾冲', top: '72%', left: '67%' },
  { id: 'yunnan-national-day-2026', label: '云南', top: '59%', left: '73%' }
];

function App() {
  const [activeJourneyId, setActiveJourneyId] = useState(journeys[1].id);
  const [activeFilter, setActiveFilter] = useState<FilterLabel>('全部');
  const [query, setQuery] = useState('');
  const [compactView, setCompactView] = useState<'list' | 'grid'>('list');

  const orderedJourneys = useMemo(() => sortJourneysByStartDate(journeys), []);
  const visibleJourneys = useMemo(() => filterJourneys(journeys, activeFilter, query), [activeFilter, query]);
  const activeJourney = orderedJourneys.find((journey) => journey.id === activeJourneyId) ?? orderedJourneys[0];

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((element) => element.classList.add('isVisible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('isVisible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [compactView, visibleJourneys.length]);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const handleSelectJourney = (id: string) => {
    setActiveJourneyId(id);
    scrollTo('journeys');
  };

  return (
    <div className="app">
      <Header />
      <main>
        <Hero onMapClick={() => scrollTo('atlas')} />
        <MapTimeline
          activeJourney={activeJourney}
          orderedJourneys={orderedJourneys}
          onSelect={setActiveJourneyId}
          onOpenJourney={handleSelectJourney}
        />
        <FeaturedJourneys
          activeFilter={activeFilter}
          activeJourneyId={activeJourneyId}
          query={query}
          journeys={visibleJourneys}
          setActiveFilter={setActiveFilter}
          setQuery={setQuery}
        />
        <CinematicNotes />
        <TopicsArchive
          compactView={compactView}
          journeys={visibleJourneys}
          setCompactView={setCompactView}
          setActiveFilter={setActiveFilter}
          setQuery={setQuery}
        />
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="行笺地图册首页">
        <span className="seal">行</span>
        <span>行笺地图册</span>
      </a>
      <nav className="nav" aria-label="主导航">
        <a href="#journeys">旅程</a>
        <a href="#atlas">地图</a>
        <a href="#timeline">时间线</a>
        <a href="#films">影像</a>
        <a href="#topics">主题</a>
      </nav>
    </header>
  );
}

function Hero({ onMapClick }: { onMapClick: () => void }) {
  return (
    <section className="hero" id="top">
      <div className="heroBackdrop" aria-hidden="true" />
      <div className="heroCopy" data-reveal>
        <span className="heroEyebrow">TRAVEL NOTES · 2026</span>
        <h1>行笺地图册</h1>
        <p className="subtitle">A Personal Journey Atlas</p>
        <p className="lede">把每一次远行，整理成地图、路线、照片与行笺。</p>
        <div className="heroActions">
          <a className="primaryButton" href="#journeys">
            浏览旅程 <Icon name="arrow" />
          </a>
          <button className="secondaryButton" type="button" onClick={onMapClick}>
            <Icon name="map" /> 查看地图
          </button>
        </div>
      </div>
      <div className="heroPins" aria-label="旅程地点">
        <button className="heroPin heroPinUk" type="button" onClick={onMapClick}><span />英国</button>
        <button className="heroPin heroPinTengchong" type="button" onClick={onMapClick}><span />腾冲</button>
        <button className="heroPin heroPinYunnan" type="button" onClick={onMapClick}><span />云南</button>
      </div>
      <a className="scrollCue" href="#atlas" aria-label="继续查看旅程地图">
        <span>向下翻阅</span>
        <i />
      </a>
    </section>
  );
}

function CinematicNotes() {
  const playbackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canAutoplayRef = useRef(false);
  const sectionVisibleRef = useRef(false);
  const userPausedRef = useRef(false);
  const [activeSite, setActiveSite] = useState<CinematicClipSite>('portal');
  const [activeClipId, setActiveClipId] = useState(acceptedCinematicClips[0].id);
  const [activeChapterId, setActiveChapterId] = useState(cinematicChapters[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const visibleClips = getAcceptedCinematicClipsBySite(activeSite);
  const activeClip = acceptedCinematicClips.find((clip) => clip.id === activeClipId) ?? visibleClips[0];
  const activeChapter = cinematicChapters.find((chapter) => chapter.id === activeChapterId) ?? cinematicChapters[0];

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncPlaybackEligibility = () => {
      canAutoplayRef.current = !motionQuery.matches;
      setIsPlaying(
        canAutoplayRef.current &&
        sectionVisibleRef.current &&
        !userPausedRef.current
      );
    };

    motionQuery.addEventListener('change', syncPlaybackEligibility);
    syncPlaybackEligibility();

    return () => {
      motionQuery.removeEventListener('change', syncPlaybackEligibility);
    };
  }, []);

  useEffect(() => {
    const playback = playbackRef.current;
    if (!playback) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
        sectionVisibleRef.current = isVisible;

        if (!isVisible) {
          setIsPlaying(false);
        } else if (canAutoplayRef.current && !userPausedRef.current) {
          setIsPlaying(true);
        }
      },
      { threshold: [0, 0.35, 0.7] }
    );

    observer.observe(playback);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    const currentVideo = isMobile ? activeClip.mobileVideo : activeClip.video;
    const queue = buildMediaPreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      currentVideo,
      isMobile,
      journeys,
      topics
    });

    void preloadMediaSequence(queue, controller.signal);

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      void video.play().catch(() => setIsPlaying(false));
    } else {
      video.pause();
    }
  }, [activeClip.id, isPlaying]);

  const selectSite = (site: CinematicClipSite) => {
    const nextClips = getAcceptedCinematicClipsBySite(site);
    if (nextClips.length === 0) return;

    setActiveSite(site);
    setActiveClipId(nextClips[0].id);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      userPausedRef.current = true;
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      setIsPlaying(true);
    }
  };

  return (
    <section className="cinematicSection" id="films">
      <div className="cinematicIntro" data-reveal>
        <div>
          <span className="sectionKicker">CINEMATIC NOTES</span>
          <h2>银幕行笺</h2>
        </div>
        <p>让雨、雾、海风与纸页，在旅程之间缓慢显影。</p>
      </div>
      <div className="cinematicLayout" data-reveal id="film-player" ref={playbackRef}>
        <article className="filmStage" aria-live="polite">
          <video
            key={activeClip.id}
            loop
            muted
            playsInline
            poster={activeClip.poster}
            preload="auto"
            ref={videoRef}
          >
            <source media="(max-width: 640px)" src={activeClip.mobileVideo} type="video/mp4" />
            <source src={activeClip.video} type="video/mp4" />
          </video>
          <span className="filmGrain" aria-hidden="true" />
          <div className="filmCaption">
            <span>{activeClip.eyebrow}</span>
            <h3>{activeClip.title}</h3>
            <p>{activeClip.description}</p>
            <small>{activeClip.disclosure}</small>
          </div>
          <span className="filmStatus"><Icon name="film" /> 六秒光影 · 静默循环</span>
          <button
            aria-label={isPlaying ? '暂停当前影像' : '播放当前影像'}
            className="filmToggle"
            onClick={togglePlayback}
            type="button"
          >
            <Icon name={isPlaying ? 'pause' : 'play'} />
            <span>{isPlaying ? '暂停' : '播放'}</span>
          </button>
        </article>
        <div className="filmNavigator">
          <div className="filmRoutes" aria-label="按旅程筛选影像" role="group">
            {cinematicClipGroups.map((group) => {
              const clipCount = getAcceptedCinematicClipsBySite(group.id).length;
              const isUnavailable = clipCount === 0;

              return (
                <button
                  aria-pressed={group.id === activeSite}
                  className={group.id === activeSite ? 'active' : ''}
                  disabled={isUnavailable}
                  key={group.id}
                  onClick={() => selectSite(group.id)}
                  type="button"
                >
                  <strong>{group.label}</strong>
                  <span>{isUnavailable ? '待映' : `${clipCount} 幕`}</span>
                </button>
              );
            })}
          </div>
          <div className="filmTabs" aria-label={`选择${cinematicClipGroups.find((group) => group.id === activeSite)?.label ?? ''}影像`} role="group">
            {visibleClips.map((clip) => (
              <button
                aria-pressed={clip.id === activeClip.id}
                className={clip.id === activeClip.id ? 'active' : ''}
                key={clip.id}
                onClick={() => setActiveClipId(clip.id)}
                type="button"
              >
                <img alt="" decoding="async" loading="lazy" src={clip.poster} />
                <span>
                  <small>{clip.eyebrow}</small>
                  <strong>{clip.title}</strong>
                </span>
                <i>{clip.code}</i>
              </button>
            ))}
          </div>
        </div>
      </div>
      <CinematicChapters
        activeChapter={activeChapter}
        onSelect={setActiveChapterId}
      />
    </section>
  );
}

function CinematicChapters({
  activeChapter,
  onSelect
}: {
  activeChapter: CinematicChapter;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="cinematicChapters" data-reveal>
      <div className="cinematicChapterHeader">
        <div>
          <span className="sectionKicker">VISUAL CHAPTERS</span>
          <h3>光影片章</h3>
        </div>
        <p>原有书籍记下日期与路线；这里让一束光、一场雾、一阵风，补写旅途未尽的余韵。</p>
      </div>
      <div className="cinematicChapterLayout">
        <article className={`cinematicChapterStage ${activeChapter.status}`} aria-live="polite">
          <picture key={activeChapter.id}>
            <source media="(max-width: 640px)" srcSet={activeChapter.mobileImage} />
            <img
              alt={activeChapter.imageAlt}
              decoding="async"
              loading="lazy"
              src={activeChapter.desktopImage}
            />
          </picture>
          <span className="cinematicChapterScrim" aria-hidden="true" />
          <div className="cinematicChapterCopy">
            <span>{activeChapter.eyebrow}</span>
            <h4>{activeChapter.title}</h4>
            <p>{activeChapter.description}</p>
            <small>{activeChapter.disclosure}</small>
            <a href={activeChapter.href} rel="noreferrer" target="_blank">
              {activeChapter.linkLabel} <Icon name="arrow" />
            </a>
          </div>
        </article>
        <div className="cinematicChapterRail" aria-label="选择光影片章" role="group">
          {cinematicChapters.map((chapter, index) => (
            <button
              aria-pressed={chapter.id === activeChapter.id}
              className={chapter.id === activeChapter.id ? 'active' : ''}
              key={chapter.id}
              onClick={() => onSelect(chapter.id)}
              type="button"
            >
              <img alt="" decoding="async" loading="lazy" src={chapter.poster} />
              <span>
                <small>{chapter.eyebrow}</small>
                <strong>{chapter.title}</strong>
                <i>{String(index + 1).padStart(2, '0')}</i>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MapTimeline({
  activeJourney,
  orderedJourneys,
  onSelect,
  onOpenJourney
}: {
  activeJourney: Journey;
  orderedJourneys: Journey[];
  onSelect: (id: string) => void;
  onOpenJourney: (id: string) => void;
}) {
  const [panelMode, dispatchPanelMode] = useReducer(atlasPanelReducer, 'overview');

  const handleJourneySelect = (journeyId: string) => {
    onSelect(journeyId);
    dispatchPanelMode({ type: 'showJourney' });
  };

  return (
    <section className="atlasSection" id="atlas">
      <div className="sectionIntro" data-reveal>
        <div>
          <span className="sectionKicker">ROUTES & DATES</span>
          <h2>旅程地图与<br className="mobileBreak" />时间线</h2>
        </div>
        <p>按地点与日期回看每一次远行。</p>
        <span className="atlasStamp" aria-hidden="true">行笺<br />地图册</span>
      </div>
      <div className="atlasLayout" id="timeline">
        <figure className={`mapPanel ${panelMode === 'journey' ? 'isJourneyVisual' : ''}`} data-reveal>
          <div className="atlasPanelControl">
            <button
              aria-controls="atlas-panel-visual"
              aria-pressed={panelMode === 'overview'}
              onClick={() => dispatchPanelMode({ type: 'showOverview' })}
              type="button"
            >
              <Icon name="compass" /> 总览地图
            </button>
          </div>
          {panelMode === 'overview' ? (
            <div className="atlasVisual atlasMapVisual" id="atlas-panel-visual" key="overview">
              <img
                alt="从英国延伸至云南的古典水彩旅行地图"
                decoding="async"
                loading="lazy"
                height={721}
                sizes="(max-width: 640px) calc(100vw - 36px), (max-width: 980px) calc(100vw - 48px), 720px"
                src="/assets/generated/optimized/image/journey-map-large-v1.webp"
                srcSet="/assets/generated/optimized/image/journey-map-small-v1.webp 640w, /assets/generated/optimized/image/journey-map-large-v1.webp 1280w"
                width={1280}
              />
              <span className="routeSegment routeSegmentWest" aria-hidden="true" />
              <span className="routeSegment routeSegmentEast" aria-hidden="true" />
              {mapPoints.map((point, index) => (
                <button
                  aria-label={`选择${point.label}旅程`}
                  aria-pressed={activeJourney.id === point.id}
                  className={`mapMarker ${activeJourney.id === point.id ? 'active' : ''}`}
                  key={point.id}
                  onClick={() => handleJourneySelect(point.id)}
                  style={{ top: point.top, left: point.left }}
                  type="button"
                >
                  <span>{index + 1}</span>
                  {point.label}
                </button>
              ))}
            </div>
          ) : (
            <div aria-live="polite" className="atlasVisual atlasJourneyVisual" id="atlas-panel-visual" key={activeJourney.id}>
              <img
                alt={activeJourney.routePreview.alt}
                decoding="async"
                height={activeJourney.routePreview.height}
                sizes="(max-width: 640px) calc(100vw - 36px), (max-width: 980px) calc(100vw - 48px), min(58vw, 1040px)"
                src={activeJourney.routePreview.image}
                srcSet={activeJourney.routePreview.srcSet}
                width={activeJourney.routePreview.width}
              />
              <div className="atlasJourneyCaption">
                <span>{activeJourney.displayDate} · {activeJourney.region}</span>
                <strong>{activeJourney.localTitle}</strong>
                <small>{activeJourney.routePreview.disclosure}</small>
              </div>
            </div>
          )}
        </figure>
        <div className="timelineRail" data-reveal>
          {orderedJourneys.map((journey, index) => (
            <button
              aria-pressed={journey.id === activeJourney.id}
              className={`timelineItem ${journey.id === activeJourney.id ? 'active' : ''}`}
              key={journey.id}
              onClick={() => handleJourneySelect(journey.id)}
              type="button"
            >
              <span className="timelineIndex">{index + 1}</span>
              <span className="timelineBody">
                <strong>{journey.displayDate} {journey.region === '英国' ? '英国旅行' : journey.id === 'tengchong-2026' ? '腾冲旅行' : '云南国庆旅行'}</strong>
                <small><Icon name="pin" /> {journey.region === '英国' ? '英国' : journey.id === 'tengchong-2026' ? '腾冲' : '云南'}</small>
              </span>
            </button>
          ))}
          <article aria-live="polite" className={`selectedJourney ${activeJourney.tone}`}>
            <div className="selectedJourneyVisual" key={activeJourney.id}>
              <img
                alt={activeJourney.routePreview.alt}
                decoding="async"
                height={activeJourney.routePreview.height}
                loading="lazy"
                sizes="(max-width: 640px) calc(100vw - 86px), (max-width: 980px) calc(100vw - 112px), 420px"
                src={activeJourney.routePreview.image}
                srcSet={activeJourney.routePreview.srcSet}
                width={activeJourney.routePreview.width}
              />
              <div className="selectedJourneyTitle">
                <span>{activeJourney.displayDate}</span>
                <h3>{activeJourney.localTitle}</h3>
              </div>
            </div>
            <div className="selectedJourneyCopy">
              <p>{activeJourney.summary}</p>
              <small>{activeJourney.routePreview.disclosure}</small>
              <button type="button" onClick={() => onOpenJourney(activeJourney.id)}>
                查看旅程记录 <Icon name="arrow" />
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function FeaturedJourneys({
  activeFilter,
  activeJourneyId,
  query,
  journeys,
  setActiveFilter,
  setQuery
}: {
  activeFilter: FilterLabel;
  activeJourneyId: string;
  query: string;
  journeys: Journey[];
  setActiveFilter: (filter: FilterLabel) => void;
  setQuery: (query: string) => void;
}) {
  const shelfRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const activeSlideRef = useRef(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const journeyKey = journeys.map((journey) => journey.id).join('|');

  useEffect(() => {
    const shelf = shelfRef.current;
    if (!shelf) return;

    const mobileQuery = window.matchMedia('(max-width: 980px)');

    const updateBookMotion = () => {
      animationFrameRef.current = null;
      const cards = Array.from(shelf.querySelectorAll<HTMLElement>('.journeyCover'));
      if (!mobileQuery.matches || cards.length === 0) {
        cards.forEach((card) => {
          card.style.removeProperty('--book-lift');
          card.style.removeProperty('--book-scale');
          card.style.removeProperty('--book-sheen-opacity');
          card.style.removeProperty('--book-sheen-x');
          card.style.removeProperty('--book-tilt');
        });
        return;
      }

      const shelfCenter = shelf.scrollLeft + shelf.clientWidth / 2;
      let nearestIndex = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;

      cards.forEach((card, index) => {
        const cardCenter = card.offsetLeft + card.offsetWidth / 2;
        const rawDistance = (cardCenter - shelfCenter) / shelf.clientWidth;
        const distance = Math.max(-1, Math.min(1, rawDistance));
        const depth = Math.abs(distance);
        const centerDistance = Math.abs(cardCenter - shelfCenter);

        card.style.setProperty('--book-tilt', `${distance * -6.5}deg`);
        card.style.setProperty('--book-lift', `${depth * 10}px`);
        card.style.setProperty('--book-scale', `${1 - depth * 0.035}`);
        card.style.setProperty('--book-sheen-x', `${distance * 58}%`);
        card.style.setProperty('--book-sheen-opacity', `${0.13 + (1 - depth) * 0.13}`);

        if (centerDistance < nearestDistance) {
          nearestDistance = centerDistance;
          nearestIndex = index;
        }
      });

      if (nearestIndex !== activeSlideRef.current) {
        activeSlideRef.current = nearestIndex;
        setActiveSlide(nearestIndex);
        animationFrameRef.current = window.requestAnimationFrame(updateBookMotion);
      }
    };

    const scheduleBookMotion = () => {
      if (animationFrameRef.current !== null) return;
      animationFrameRef.current = window.requestAnimationFrame(updateBookMotion);
    };

    shelf.addEventListener('scroll', scheduleBookMotion, { passive: true });
    window.addEventListener('resize', scheduleBookMotion);
    mobileQuery.addEventListener('change', scheduleBookMotion);
    scheduleBookMotion();

    return () => {
      shelf.removeEventListener('scroll', scheduleBookMotion);
      window.removeEventListener('resize', scheduleBookMotion);
      mobileQuery.removeEventListener('change', scheduleBookMotion);
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [journeyKey]);

  useEffect(() => {
    const shelf = shelfRef.current;
    if (!shelf || !window.matchMedia('(max-width: 980px)').matches) return;

    const cards = Array.from(shelf.querySelectorAll<HTMLElement>('.journeyCover'));
    const selectedIndex = Math.max(0, journeys.findIndex((journey) => journey.id === activeJourneyId));
    const selectedCard = cards[selectedIndex];
    if (!selectedCard) return;

    let motionFrame: number | null = null;
    const frame = window.requestAnimationFrame(() => {
      shelf.scrollTo({
        left: selectedCard.offsetLeft - (shelf.clientWidth - selectedCard.offsetWidth) / 2,
        behavior: 'auto'
      });
      activeSlideRef.current = selectedIndex;
      setActiveSlide(selectedIndex);
      motionFrame = window.requestAnimationFrame(() => shelf.dispatchEvent(new Event('scroll')));
    });

    return () => {
      window.cancelAnimationFrame(frame);
      if (motionFrame !== null) window.cancelAnimationFrame(motionFrame);
    };
  }, [activeJourneyId, journeyKey, journeys]);

  const scrollToJourney = (index: number) => {
    const shelf = shelfRef.current;
    const card = shelf?.querySelectorAll<HTMLElement>('.journeyCover')[index];
    if (!shelf || !card) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    shelf.scrollTo({
      left: card.offsetLeft - (shelf.clientWidth - card.offsetWidth) / 2,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  };

  return (
    <section className="journeySection" id="journeys">
      <div className="journeyToolbar" data-reveal>
        <div>
          <span className="sectionKicker">FEATURED JOURNEYS</span>
          <h2>精选旅程</h2>
        </div>
        <div className="filterGroup" aria-label="旅程筛选">
          {filterLabels.slice(0, 5).map((label) => (
            <button
              className={activeFilter === label ? 'active' : ''}
              key={label}
              onClick={() => setActiveFilter(label)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <label className="searchBox">
          <Icon name="search" />
          <input
            aria-label="搜索旅程、地点或主题"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索旅程、地点或主题"
            value={query}
          />
        </label>
      </div>
      {journeys.length > 0 ? (
        <>
          <div
            aria-label="精选旅程书架"
            aria-roledescription="轮播"
            className="journeyShelf"
            ref={shelfRef}
            role="region"
          >
          {journeys.map((journey, index) => (
            <JourneyCover
              active={journey.id === activeJourneyId}
              carouselActive={index === activeSlide}
              index={index}
              journey={journey}
              key={journey.id}
              total={journeys.length}
            />
          ))}
          </div>
          {journeys.length > 1 && (
            <div className="journeyCarouselMeta">
              <span className="swipeHint" aria-hidden="true">滑动翻阅</span>
              <div className="journeyDots" aria-label="选择旅程">
                {journeys.map((journey, index) => (
                  <button
                    aria-label={`查看第 ${index + 1} 本：${journey.localTitle}`}
                    aria-pressed={index === activeSlide}
                    className={index === activeSlide ? 'active' : ''}
                    key={journey.id}
                    onClick={() => scrollToJourney(index)}
                    type="button"
                  />
                ))}
              </div>
              <span className="journeyCounter" aria-live="polite">
                <strong>{String(activeSlide + 1).padStart(2, '0')}</strong>
                <span>/</span>
                {String(journeys.length).padStart(2, '0')}
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="emptyState">暂时没有符合条件的旅程。</div>
      )}
    </section>
  );
}

function JourneyCover({
  active,
  carouselActive,
  journey,
  index,
  total
}: {
  active: boolean;
  carouselActive: boolean;
  journey: Journey;
  index: number;
  total: number;
}) {
  const [primary, ...rest] = journey.links;
  const coverTitle = journey.id === 'yunnan-national-day-2026' ? (
    <>2026 国庆<br />云南山水行笺</>
  ) : journey.id === 'tengchong-2026' ? (
    <>云南腾冲<br />疗休养旅行志</>
  ) : (
    journey.title
  );

  return (
    <article
      aria-label={`第 ${index + 1} 本，共 ${total} 本：${journey.localTitle}`}
      aria-roledescription="幻灯片"
      className={`journeyCover ${journey.tone} ${active ? 'active' : ''} ${carouselActive ? 'carouselCurrent' : ''}`}
      data-reveal
      id={`journey-${journey.id}`}
      role="group"
      style={{ '--reveal-delay': `${index * 90}ms` } as CSSProperties}
    >
      <img
        alt={`${journey.localTitle}旅行封面`}
        className="coverImage"
        decoding="async"
        height={journey.coverImageHeight}
        loading="lazy"
        sizes="(max-width: 640px) 84vw, (max-width: 980px) 42vw, 360px"
        src={journey.coverImage}
        srcSet={journey.coverImageSrcSet}
        width={journey.coverImageWidth}
      />
      <div className="coverWash" aria-hidden="true" />
      <div className="bookSpine" aria-hidden="true" />
      <div className="coverTitle">
        <span>{journey.subtitle}</span>
        <h3>{coverTitle}</h3>
        <p>{journey.tone === 'uk' ? journey.localTitle : journey.subtitle}</p>
      </div>
      <span className="coverStamp">{journey.theme}</span>
      <div className="coverInfo">
        <div className="dateLine"><Icon name="calendar" /> {journey.displayDate}</div>
        <div className="routeLine">{journey.compactRoute}</div>
        <a className="coverButton" href={primary.href} rel="noreferrer" target="_blank">
          {primary.label}<Icon name="arrow" />
        </a>
        <div className="linkRow">
          {rest.map((link) => (
            <a href={link.href} key={link.label} rel="noreferrer" target="_blank">
              {link.label.includes('地图') ? <Icon name="map" /> : link.label.includes('清单') ? <Icon name="check" /> : <Icon name="calendar" />}
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

function TopicsArchive({
  compactView,
  journeys,
  setCompactView,
  setActiveFilter,
  setQuery
}: {
  compactView: 'list' | 'grid';
  journeys: Journey[];
  setCompactView: (view: 'list' | 'grid') => void;
  setActiveFilter: (filter: FilterLabel) => void;
  setQuery: (query: string) => void;
}) {
  return (
    <section className="archiveSection" id="topics">
      <div className="topicHeader" data-reveal>
        <span className="sectionKicker">TRAVEL THEMES</span>
        <h2>主题入口</h2>
      </div>
      <div className="topicRail">
        {topics.map((topic, index) => (
          <button
            className="topicTile"
            data-reveal
            key={topic.label}
            onClick={() => {
              const matching = filterLabels.find((label) => label === topic.label || (topic.label === '美食地图' && label === '美食'));
              setActiveFilter(matching ?? '全部');
              setQuery(matching ? topic.label.replace('地图', '') : '');
              document.getElementById('journeys')?.scrollIntoView({ behavior: 'smooth' });
            }}
            style={{ '--reveal-delay': `${index * 65}ms` } as CSSProperties}
            type="button"
          >
            <img
              alt=""
              decoding="async"
              height={topic.imageHeight}
              loading="lazy"
              sizes="(max-width: 640px) 64vw, 260px"
              src={topic.image}
              srcSet={topic.imageSrcSet}
              width={topic.imageWidth}
            />
            <span className="topicScrim" aria-hidden="true" />
            <span className="topicContent">
              <Icon name={topic.icon} />
              <strong>{topic.label}</strong>
              <small>{topic.description}</small>
              <Icon name="arrow" className="topicArrow" />
            </span>
          </button>
        ))}
      </div>
      <div className="archiveHeader" data-reveal>
        <div>
          <span className="sectionKicker">ARCHIVE</span>
          <h2>全部归档</h2>
        </div>
        <div className="archiveControls">
          <button className={compactView === 'list' ? 'active' : ''} onClick={() => setCompactView('list')} type="button" aria-label="列表视图">
            <Icon name="list" />
          </button>
          <button className={compactView === 'grid' ? 'active' : ''} onClick={() => setCompactView('grid')} type="button" aria-label="网格视图">
            <Icon name="grid" />
          </button>
        </div>
      </div>
      <div className={`archiveList ${compactView}`} data-reveal>
        {journeys.map((journey) => (
          <a className="archiveRow" href={journey.links[0].href} key={journey.id} rel="noreferrer" target="_blank">
            <img
              alt=""
              decoding="async"
              height={journey.coverImageHeight}
              loading="lazy"
              sizes="72px"
              src={journey.coverImage}
              srcSet={journey.coverImageSrcSet}
              width={journey.coverImageWidth}
            />
            <Icon name="map" />
            <strong>{journey.title}</strong>
            <span>{journey.displayDate}</span>
            <Icon name="arrow" />
          </a>
        ))}
      </div>
      <div className="futureLine"><span>+</span>未来的行程与故事，正在路上</div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div>
        <span className="seal small">行</span>
        <strong>行笺地图册 · A Personal Journey Atlas</strong>
      </div>
      <p>Maps, Routes & Travel Letters</p>
    </footer>
  );
}

export default App;
