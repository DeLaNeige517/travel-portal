import { useMemo, useState } from 'react';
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
  { id: 'uk-travel-journal-2026', label: '英国', top: '22%', left: '23%' },
  { id: 'tengchong-2026', label: '腾冲', top: '49%', left: '60%' },
  { id: 'yunnan-national-day-2026', label: '云南', top: '66%', left: '72%' }
];

function App() {
  const [activeJourneyId, setActiveJourneyId] = useState(journeys[1].id);
  const [activeFilter, setActiveFilter] = useState<FilterLabel>('全部');
  const [query, setQuery] = useState('');
  const [compactView, setCompactView] = useState<'list' | 'grid'>('list');

  const orderedJourneys = useMemo(() => sortJourneysByStartDate(journeys), []);
  const visibleJourneys = useMemo(() => filterJourneys(journeys, activeFilter, query), [activeFilter, query]);
  const activeJourney = orderedJourneys.find((journey) => journey.id === activeJourneyId) ?? orderedJourneys[0];

  const handleSelectJourney = (id: string) => {
    setActiveJourneyId(id);
    document.getElementById('journeys')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="app">
      <Header />
      <main>
        <Hero onMapClick={() => document.getElementById('atlas')?.scrollIntoView({ behavior: 'smooth' })} />
        <MapTimeline
          activeJourney={activeJourney}
          orderedJourneys={orderedJourneys}
          onSelect={(id) => {
            setActiveJourneyId(id);
          }}
          onOpenJourney={handleSelectJourney}
        />
        <FeaturedJourneys
          activeFilter={activeFilter}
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
      <div className="heroCopy">
        <h1>行笺地图册</h1>
        <p className="subtitle">A Personal Journey Atlas</p>
        <p className="lede">把每一次远行，整理成地图、路线、照片与行笺。</p>
        <div className="heroActions">
          <a className="primaryButton" href="#journeys">浏览旅程</a>
          <button className="secondaryButton" type="button" onClick={onMapClick}>查看地图</button>
        </div>
      </div>
      <div className="atlasStage" aria-label="旅程地图册视觉">
        <div className="atlasSheet atlasSheetLarge">
          <MapCanvas decorative />
          <div className="heroRouteLabel uk">英国</div>
          <div className="heroRouteLabel tc">腾冲</div>
          <div className="heroRouteLabel yn">云南</div>
        </div>
        <div className="photoCard photoUk">
          <div className="photoImage cliffs" />
          <span>Brighton coast</span>
        </div>
        <div className="photoCard photoYunnan">
          <div className="photoImage mountains" />
          <span>山间的晨雾</span>
        </div>
        <div className="notebook">
          <span>远行里的山海、火山、海风与城市黄昏。</span>
        </div>
      </div>
      <div className="nextPreview" aria-hidden="true">
        <span>我的旅程</span>
        <span />
        <span />
        <span />
      </div>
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
      <div className="sectionIntro">
        <h2>旅程地图与时间线</h2>
        <p>按地点与日期回看每一次远行。</p>
      </div>
      <div className="atlasLayout" id="timeline">
        <div className="mapPanel">
          <MapCanvas />
          {mapPoints.map((point, index) => (
            <button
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
        </div>
        <div className="timelineRail">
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
            <div>
              <h3>{activeJourney.localTitle}</h3>
              <p>{activeJourney.summary}</p>
            </div>
            <button type="button" onClick={() => onOpenJourney(activeJourney.id)}>
              查看旅程记录 <Icon name="arrow" />
            </button>
          </article>
        </div>
      </div>
    </section>
  );
}

function FeaturedJourneys({
  activeFilter,
  query,
  journeys,
  setActiveFilter,
  setQuery
}: {
  activeFilter: FilterLabel;
  query: string;
  journeys: Journey[];
  setActiveFilter: (filter: FilterLabel) => void;
  setQuery: (query: string) => void;
}) {
  return (
    <section className="journeySection" id="journeys">
      <div className="journeyToolbar">
        <h2>精选旅程</h2>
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
      <div className="journeyShelf">
        {journeys.map((journey) => (
          <JourneyCover journey={journey} key={journey.id} />
        ))}
      </div>
    </section>
  );
}

function JourneyCover({ journey }: { journey: Journey }) {
  const [primary, ...rest] = journey.links;
  const coverTitle =
    journey.id === 'yunnan-national-day-2026' ? (
      <>
        2026 国庆
        <br />
        云南山水行笺
      </>
    ) : journey.id === 'tengchong-2026' ? (
      <>
        云南腾冲疗
        <br />
        休养旅行志
      </>
    ) : (
      journey.title
    );
  return (
    <article className={`journeyCover ${journey.tone}`}>
      <div className="bookSpine" aria-hidden="true" />
      <div className="coverArt">
        <div className="coverSky" />
        <div className="coverMountains" />
        <div className="coverRoute" />
        <div className="coverStamp">{journey.theme}</div>
      </div>
      <div className="coverTitle">
        <h3>{coverTitle}</h3>
        <p>{journey.localTitle}</p>
      </div>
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
      <div className="topicHeader">
        <h2>主题入口</h2>
      </div>
      <div className="topicRail">
        {topics.map((topic) => (
          <button
            className={`topicTile ${topic.icon}`}
            key={topic.label}
            onClick={() => {
              const matching = filterLabels.find((label) => label === topic.label || (topic.label === '美食地图' && label === '美食'));
              if (matching) setActiveFilter(matching);
              setQuery(topic.label.replace('地图', ''));
              document.getElementById('journeys')?.scrollIntoView({ behavior: 'smooth' });
            }}
            type="button"
          >
            <Icon name={topic.icon} />
            <strong>{topic.label}</strong>
            <span>{topic.description}</span>
            <Icon name="arrow" className="topicArrow" />
          </button>
        ))}
      </div>
      <div className="archiveHeader">
        <h2>全部归档</h2>
        <div className="archiveControls">
          <button className={compactView === 'list' ? 'active' : ''} onClick={() => setCompactView('list')} type="button" aria-label="列表视图">
            <Icon name="list" />
          </button>
          <button className={compactView === 'grid' ? 'active' : ''} onClick={() => setCompactView('grid')} type="button" aria-label="网格视图">
            <Icon name="grid" />
          </button>
        </div>
      </div>
      <div className={`archiveList ${compactView}`}>
        {journeys.map((journey) => (
          <a className="archiveRow" href={journey.links[0].href} key={journey.id} rel="noreferrer" target="_blank">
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

function MapCanvas({ decorative = false }: { decorative?: boolean }) {
  return (
    <div className={`mapCanvas ${decorative ? 'decorative' : ''}`}>
      <svg viewBox="0 0 800 460" aria-hidden="true" preserveAspectRatio="none">
        <path className="sea" d="M0 0h800v460H0z" />
        <path className="land west" d="M78 80c65-45 135-30 168 8 49 58 12 145 62 190 34 30 95 17 135 70 24 32 19 79-12 100H0V116c22-6 47-17 78-36Z" />
        <path className="land east" d="M415 44c77 3 119 59 178 68 58 9 104-30 158 5 37 24 44 66 49 108v235H365c-39-34-41-86-10-120 39-42 110-27 135-75 21-41-19-72-6-119 10-37 38-75-69-102Z" />
        <path className="mountainLine" d="M305 250c38-46 53-45 84 0 37-68 77-66 122 0 35-43 63-41 89 0" />
        <path className="routeDraw" d="M210 152 C 330 185, 400 240, 492 245 S 605 302, 648 330" />
        <path className="routeDraw thin" d="M248 160 C 250 238, 315 286, 376 330" />
      </svg>
      <span className="mapCompass"><Icon name="compass" /></span>
    </div>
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
