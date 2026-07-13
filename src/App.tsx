import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { filterLabels, journeys, type FilterLabel, type Journey } from './data/journeys';
import { topics, type Topic } from './data/topics';
import { filterJourneys, sortJourneysByStartDate } from './lib/journeyFilters';

type IconName = Topic['icon'] | 'calendar' | 'search' | 'bookmark' | 'list' | 'grid' | 'pin' | 'arrow' | 'compass';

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
  compass: 'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm4-14-2.2 5.8L8 16l2.2-5.8L16 8Z'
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
        <figure className="mapPanel" data-reveal>
          <img
            alt="从英国延伸至云南的古典水彩旅行地图"
            decoding="async"
            loading="lazy"
            src="/assets/generated/journey-map.jpg"
          />
          <span className="routeSegment routeSegmentWest" aria-hidden="true" />
          <span className="routeSegment routeSegmentEast" aria-hidden="true" />
          {mapPoints.map((point, index) => (
            <button
              aria-label={`选择${point.label}旅程`}
              className={`mapMarker ${activeJourney.id === point.id ? 'active' : ''}`}
              key={point.id}
              onClick={() => onSelect(point.id)}
              style={{ top: point.top, left: point.left }}
              type="button"
            >
              <span>{index + 1}</span>
              {point.label}
            </button>
          ))}
        </figure>
        <div className="timelineRail" data-reveal>
          {orderedJourneys.map((journey, index) => (
            <button
              className={`timelineItem ${journey.id === activeJourney.id ? 'active' : ''}`}
              key={journey.id}
              onClick={() => onSelect(journey.id)}
              type="button"
            >
              <span className="timelineIndex">{index + 1}</span>
              <span className="timelineBody">
                <strong>{journey.displayDate} {journey.region === '英国' ? '英国旅行' : journey.id === 'tengchong-2026' ? '腾冲旅行' : '云南国庆旅行'}</strong>
                <small><Icon name="pin" /> {journey.region === '英国' ? '英国' : journey.id === 'tengchong-2026' ? '腾冲' : '云南'}</small>
              </span>
            </button>
          ))}
          <article className={`selectedJourney ${activeJourney.tone}`}>
            <img alt="" src={activeJourney.coverImage} loading="lazy" decoding="async" />
            <div className="selectedJourneyCopy">
              <h3>{activeJourney.localTitle}</h3>
              <p>{activeJourney.summary}</p>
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
      <img className="coverImage" alt={`${journey.localTitle}旅行封面`} src={journey.coverImage} loading="lazy" decoding="async" />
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
            <img alt="" src={topic.image} loading="lazy" decoding="async" />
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
            <img alt="" src={journey.coverImage} loading="lazy" decoding="async" />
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
