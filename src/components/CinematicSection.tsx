import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { acceptedCinematicClips, cinematicChapters } from '../data/cinematicMedia';
import { journeys } from '../data/journeys';
import {
  acceptedPortalClips,
  getAcceptedClipsBySite,
  getTripBySlug,
  portalCinematicChapters,
  portalClipGroups,
  type PortalCinematicChapter,
  type PortalTrip,
} from '../data/registry';
import { topics } from '../data/topics';
import {
  buildAdjacentVideoPreloadQueue,
  buildIdleImagePreloadQueue,
  preloadMediaSequence,
  scheduleIdleTask,
  shouldPreloadImages,
  shouldPreloadVideo,
} from '../lib/mediaPreloader';
import { isPlainPrimaryClick, prefetchTripDocument } from '../lib/tripNavigation';
import { getVisibleDisclosure } from '../motion/motionKit';
import { Icon } from './Icons';

type CinematicSectionProps = {
  isTheaterOpen: boolean;
  onOpenTrip: (
    trip: PortalTrip,
    href: string,
    sourceEl: HTMLElement | null,
    triggerEl: HTMLElement | null
  ) => void;
};

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0.0s';
  return `${sec.toFixed(1)}s`;
}

export function CinematicSection({ isTheaterOpen, onOpenTrip }: CinematicSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const playbackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const scrubberRectRef = useRef<{ left: number; width: number } | null>(null);
  const chapterStageRef = useRef<HTMLElement>(null);
  const siteRailRef = useRef<HTMLDivElement>(null);
  const siteBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasSiteSliderMeasuredRef = useRef(false);
  const canAutoplayRef = useRef(false);
  const sectionVisibleRef = useRef(false);
  const userPausedRef = useRef(false);
  const nextScreenPreloadedRef = useRef(false);
  const belowFoldPreloadedRef = useRef(false);
  const warmedVideosRef = useRef<Set<string>>(new Set());

  const [isNearAtlas, setIsNearAtlas] = useState(false);
  const [isNearFilms, setIsNearFilms] = useState(false);
  const [activeSite, setActiveSite] = useState<string>(portalClipGroups[0]?.id ?? 'portal');
  const [activeClipId, setActiveClipId] = useState<string>(acceptedPortalClips[0]?.id ?? '');
  const [activeChapterId, setActiveChapterId] = useState<string>(
    portalCinematicChapters[0]?.id ?? ''
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [durationSec, setDurationSec] = useState(6);
  const [scrubHover, setScrubHover] = useState<{ active: boolean; ratio: number }>({
    active: false,
    ratio: 0,
  });
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [siteSlider, setSiteSlider] = useState<{
    x: number;
    width: number;
    ready: boolean;
    animated: boolean;
  }>({
    x: 0,
    width: 0,
    ready: false,
    animated: false,
  });

  const visibleClips = getAcceptedClipsBySite(activeSite);
  const activeClip =
    acceptedPortalClips.find((clip) => clip.id === activeClipId) ??
    visibleClips[0] ??
    acceptedPortalClips[0];
  const activeChapter: PortalCinematicChapter | undefined =
    portalCinematicChapters.find((chapter) => chapter.id === activeChapterId) ??
    portalCinematicChapters[0];

  // Ambient darkroom halo driven dynamically by the active trip's theme accent color
  const ambientAccent = useMemo(() => {
    if (!activeClip?.tripSlug) return '#c2694c';
    return getTripBySlug(activeClip.tripSlug)?.theme.accent ?? '#c2694c';
  }, [activeClip?.tripSlug]);

  useEffect(() => {
    const syncSiteSlider = (allowAnimate: boolean) => {
      const btn = siteBtnRefs.current[activeSite];
      if (!btn) return;
      const shouldAnimate = allowAnimate && hasSiteSliderMeasuredRef.current;
      hasSiteSliderMeasuredRef.current = true;
      setSiteSlider({
        x: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
        animated: shouldAnimate,
      });
    };

    syncSiteSlider(true);
    const onResize = () => syncSiteSlider(false);
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && siteRailRef.current) {
      ro = new ResizeObserver(onResize);
      ro.observe(siteRailRef.current);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [activeSite]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncEligibility = () => {
      canAutoplayRef.current = !motionQuery.matches;
      setIsPlaying(
        canAutoplayRef.current &&
          sectionVisibleRef.current &&
          !userPausedRef.current &&
          !isTheaterOpen
      );
    };

    motionQuery.addEventListener('change', syncEligibility);
    syncEligibility();
    return () => motionQuery.removeEventListener('change', syncEligibility);
  }, [isTheaterOpen]);

  useEffect(() => {
    const playback = playbackRef.current;
    if (!playback) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.3;
        sectionVisibleRef.current = isVisible;
        if (!isVisible) {
          setIsPlaying(false);
        } else if (canAutoplayRef.current && !userPausedRef.current && !isTheaterOpen) {
          setIsPlaying(true);
        }
      },
      { threshold: [0, 0.3, 0.65] }
    );

    observer.observe(playback);
    return () => observer.disconnect();
  }, [isTheaterOpen]);

  // Proximity observer for #atlas on mobile so 4s first-paint budget stays <= 1 MB
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(max-width: 640px)').matches) {
      setIsNearAtlas(true);
      return;
    }

    const atlasEl = document.getElementById('atlas');
    if (!atlasEl || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearAtlas(true);
          observer.disconnect();
        }
      },
      { rootMargin: '20% 0px' }
    );

    observer.observe(atlasEl);
    return () => observer.disconnect();
  }, []);

  // Proximity observer: keep <video preload="none"> until #films is within one viewport height
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsNearFilms(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearFilms(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100% 0px' }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Tier 2A: Warm next-screen images on idle (desktop immediately on idle; mobile once nearing #atlas/#films)
  useEffect(() => {
    if (
      isTheaterOpen ||
      nextScreenPreloadedRef.current ||
      !shouldPreloadImages() ||
      (!isNearAtlas && !isNearFilms)
    ) {
      return;
    }

    const controller = new AbortController();
    const cancelIdle = scheduleIdleTask(() => {
      if (controller.signal.aborted) return;
      const isMobile = window.matchMedia('(max-width: 640px)').matches;
      const queue = buildIdleImagePreloadQueue({
        chapters: cinematicChapters,
        clips: acceptedCinematicClips,
        isMobile,
        journeys,
        topics,
        tier: 'next-screen',
      });

      void preloadMediaSequence(queue, controller.signal).then(() => {
        if (!controller.signal.aborted) {
          nextScreenPreloadedRef.current = true;
        }
      });
    }, 1500);

    return () => {
      cancelIdle();
      controller.abort();
    };
  }, [isNearAtlas, isNearFilms, isTheaterOpen]);

  // Tier 2B: Warm cinema & archive images only when #films nears viewport (aborted if Theater opens)
  useEffect(() => {
    if (
      !isNearFilms ||
      isTheaterOpen ||
      belowFoldPreloadedRef.current ||
      !shouldPreloadImages()
    ) {
      return;
    }

    const controller = new AbortController();
    const cancelIdle = scheduleIdleTask(() => {
      if (controller.signal.aborted) return;
      const isMobile = window.matchMedia('(max-width: 640px)').matches;
      const queue = buildIdleImagePreloadQueue({
        chapters: cinematicChapters,
        clips: acceptedCinematicClips,
        isMobile,
        journeys,
        topics,
        tier: 'below-fold',
      });

      void preloadMediaSequence(queue, controller.signal).then(() => {
        if (!controller.signal.aborted) {
          belowFoldPreloadedRef.current = true;
        }
      });
    }, 800);

    return () => {
      cancelIdle();
      controller.abort();
    };
  }, [isNearFilms, isTheaterOpen]);

  // Tier 3: Lightweight metadata-only warm-up for 1 adjacent video in the active group
  useEffect(() => {
    if (!isNearFilms || isTheaterOpen || !activeClip || !shouldPreloadVideo()) {
      return;
    }

    const controller = new AbortController();
    const cancelIdle = scheduleIdleTask(() => {
      if (controller.signal.aborted) return;
      const isMobile = window.matchMedia('(max-width: 640px)').matches;
      const queue = buildAdjacentVideoPreloadQueue({
        groupClips: visibleClips,
        activeClipId: activeClip.id,
        isMobile,
        maxCount: 1,
      }).filter((resource) => !warmedVideosRef.current.has(resource.src));

      if (queue.length === 0) return;

      void preloadMediaSequence(queue, controller.signal).then(() => {
        if (!controller.signal.aborted) {
          queue.forEach((resource) => warmedVideosRef.current.add(resource.src));
        }
      });
    }, 500);

    return () => {
      cancelIdle();
      controller.abort();
    };
  }, [activeClip?.id, activeSite, isNearFilms, isTheaterOpen]);

  useEffect(() => {
    setProgress(0);
  }, [activeClip?.id]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isTheaterOpen || !isNearFilms) {
      video.pause();
      return;
    }

    if (video.readyState === 0 && !isPlaying) {
      video.load();
    }

    if (isPlaying) {
      void video.play().catch(() => setIsPlaying(false));
    } else {
      video.pause();
    }
  }, [activeClip?.id, isNearFilms, isPlaying, isTheaterOpen]);

  if (!activeClip) {
    return null;
  }

  const selectSite = (siteId: string) => {
    const nextClips = getAcceptedClipsBySite(siteId);
    if (nextClips.length === 0) return;
    setActiveSite(siteId);
    setActiveClipId(nextClips[0].id);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      userPausedRef.current = true;
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      setIsNearFilms(true);
      setIsPlaying(true);
    }
  };

  const seekToRatio = (ratio: number) => {
    const clamped = Math.min(1, Math.max(0, ratio));
    const video = videoRef.current;
    const dur = video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : durationSec;
    if (video && Number.isFinite(dur) && dur > 0) {
      video.currentTime = clamped * dur;
    }
    setProgress(clamped);
  };

  const cacheScrubberRect = () => {
    const el = scrubberRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return null;
    scrubberRectRef.current = { left: rect.left, width: rect.width };
    return scrubberRectRef.current;
  };

  const ratioFromClientX = (clientX: number): number => {
    const rect = scrubberRectRef.current ?? cacheScrubberRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  };

  const handleScrubPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    cacheScrubberRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    const ratio = ratioFromClientX(event.clientX);
    setIsScrubbing(true);
    setScrubHover({ active: true, ratio });
    seekToRatio(ratio);
  };

  const handleScrubPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const ratio = ratioFromClientX(event.clientX);
    setScrubHover({ active: true, ratio });
    if (isScrubbing) {
      seekToRatio(ratio);
    }
  };

  const handleScrubPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setIsScrubbing(false);
    }
  };

  const handleScrubKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      seekToRatio(progress - 0.1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      seekToRatio(progress + 0.1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      seekToRatio(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      seekToRatio(1);
    }
  };

  // Keyboard <- / -> clip switching when focused inside the screening room
  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (visibleClips.length <= 1) return;
    if (event.target === scrubberRef.current) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const idx = visibleClips.findIndex((clip) => clip.id === activeClip.id);
      if (idx < 0) return;
      event.preventDefault();
      const nextIdx =
        event.key === 'ArrowRight'
          ? (idx + 1) % visibleClips.length
          : (idx - 1 + visibleClips.length) % visibleClips.length;
      setActiveClipId(visibleClips[nextIdx].id);
    }
  };

  const handleChapterCtaClick = (
    event: MouseEvent<HTMLAnchorElement>,
    chapter: PortalCinematicChapter
  ) => {
    const targetTrip = getTripBySlug(chapter.tripSlug);
    if (!targetTrip || targetTrip.siteMode !== 'mounted' || !isPlainPrimaryClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenTrip(targetTrip, chapter.href, chapterStageRef.current, event.currentTarget);
  };

  const visibleClipDisclosure = getVisibleDisclosure(activeClip.disclosure);
  const visibleChapterDisclosure = getVisibleDisclosure(activeChapter?.disclosure);
  const displayRatio = scrubHover.active ? scrubHover.ratio : progress;
  const videoPreloadMode = isNearFilms && !isTheaterOpen ? 'auto' : 'none';

  return (
    <section
      className="cinemaSection"
      id="films"
      ref={sectionRef}
      style={{ '--cinema-ambient': ambientAccent } as CSSProperties}
    >
      <span aria-hidden="true" className="cinemaAmbientHalo" />
      <span aria-hidden="true" className="cinemaAmbientCounterGlow" />

      <div className="sectionInner">
        <div className="cinemaHeader" data-hairline-reveal>
          <div>
            <span className="sectionKicker">CINEMATIC NOTES</span>
            <h2>银幕行笺</h2>
          </div>
          <p>让雨、雾、海风与纸页，在旅程之间缓慢显影。</p>
        </div>

        <div
          className="cinemaGrid"
          id="film-player"
          onKeyDown={handleGridKeyDown}
          ref={playbackRef}
        >
          <article aria-live="polite" className="filmStage">
            <div className="filmMediaFrame">
              <div className="filmShutterLayer" key={activeClip.id}>
                <video
                  loop
                  muted
                  onLoadedMetadata={(event) => {
                    const dur = event.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) {
                      setDurationSec(dur);
                    }
                  }}
                  onTimeUpdate={(event) => {
                    if (isScrubbing) return;
                    const video = event.currentTarget;
                    if (video.duration > 0) {
                      setProgress(video.currentTime / video.duration);
                    }
                  }}
                  playsInline
                  poster={isNearFilms ? activeClip.poster : undefined}
                  preload={videoPreloadMode}
                  ref={videoRef}
                >
                  <source media="(max-width: 640px)" src={activeClip.mobileVideo} type="video/mp4" />
                  <source src={activeClip.video} type="video/mp4" />
                </video>
              </div>

              <span aria-hidden="true" className="filmStageScrim" />
              <span aria-hidden="true" className="filmGate" />
              <span aria-hidden="true" className="filmGateAlt" />

              <div className="filmTopBar">
                <span className="filmStatusBadge">
                  <Icon name="film" />
                  <span>六秒光影</span>
                  <span className="filmTimecode">
                    {formatSeconds(progress * durationSec)} / {formatSeconds(durationSec)}
                  </span>
                </span>
                <button
                  aria-label={isPlaying ? '暂停当前影像' : '播放当前影像'}
                  className="filmPlayToggle"
                  data-playing={isPlaying ? 'true' : 'false'}
                  onClick={togglePlayback}
                  type="button"
                >
                  <span aria-hidden="true" className="filmPlayIconSlot">
                    <span className="filmPlayIconLayer isPlay">
                      <Icon name="play" />
                    </span>
                    <span className="filmPlayIconLayer isPause">
                      <Icon name="pause" />
                    </span>
                  </span>
                  <span>{isPlaying ? '暂停' : '播放'}</span>
                </button>
              </div>

              {/* Interactive Scrubbable 6s Playhead Bar — anchored directly along bottom of 16:9 video! */}
              <div
                aria-label="拖动或点击调整光影播放进度"
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.round(progress * 100)}
                aria-valuetext={`${formatSeconds(progress * durationSec)} / ${formatSeconds(durationSec)}`}
                className={`filmProgressScrubber${isScrubbing ? ' isScrubbing' : ''}`}
                onKeyDown={handleScrubKeyDown}
                onPointerDown={handleScrubPointerDown}
                onPointerEnter={cacheScrubberRect}
                onPointerLeave={() => {
                  scrubberRectRef.current = null;
                  if (!isScrubbing) setScrubHover((prev) => ({ ...prev, active: false }));
                }}
                onPointerMove={handleScrubPointerMove}
                onPointerUp={handleScrubPointerUp}
                ref={scrubberRef}
                role="slider"
                tabIndex={0}
              >
                {scrubHover.active && (
                  <span
                    aria-hidden="true"
                    className="filmScrubTooltip"
                    style={{ left: `${Math.min(92, Math.max(8, displayRatio * 100))}%` }}
                  >
                    {formatSeconds(displayRatio * durationSec)} / {formatSeconds(durationSec)}
                  </span>
                )}
                <div className="filmProgressTrack">
                  <div
                    className="filmProgressFill"
                    style={{ '--film-progress': progress } as CSSProperties}
                  />
                  <span
                    aria-hidden="true"
                    className="filmProgressThumb"
                    style={{ left: `${progress * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="filmCaption" key={`cap-${activeClip.id}`}>
              <span className="filmCaptionEyebrow">{activeClip.eyebrow}</span>
              <h3>{activeClip.title}</h3>
              <p>{activeClip.description}</p>
              {visibleClipDisclosure && (
                <small className="filmDisclosure">{visibleClipDisclosure}</small>
              )}
            </div>
          </article>

          <div className="filmNavigator">
            <div
              aria-label="按旅程筛选影像"
              className="filmSiteRail"
              ref={siteRailRef}
              role="group"
            >
              {siteSlider.ready && (
                <span
                  aria-hidden="true"
                  className={`filmSiteSlider${siteSlider.animated ? ' isAnimated' : ''}`}
                  style={{
                    width: `${siteSlider.width}px`,
                    transform: `translate3d(${siteSlider.x}px, 0, 0)`,
                  }}
                />
              )}
              {portalClipGroups.map((group) => {
                const clipCount = getAcceptedClipsBySite(group.id).length;
                const isUnavailable = clipCount === 0;
                const isActive = group.id === activeSite;
                return (
                  <button
                    aria-pressed={isActive}
                    className={`filmSiteBtn${isActive ? ' isActive' : ''}`}
                    disabled={isUnavailable}
                    key={group.id}
                    onClick={() => selectSite(group.id)}
                    ref={(el) => {
                      siteBtnRefs.current[group.id] = el;
                    }}
                    type="button"
                  >
                    <strong>{group.label}</strong>
                    <span>{isUnavailable ? '待映' : `${clipCount} 幕`}</span>
                  </button>
                );
              })}
            </div>

            <div
              aria-label={`选择${portalClipGroups.find((g) => g.id === activeSite)?.label ?? ''}影像（支持方向键 ← → 切换）`}
              className="filmReelList"
              data-count={visibleClips.length}
              role="group"
            >
              {visibleClips.map((clip) => {
                const isActive = clip.id === activeClip.id;
                return (
                  <button
                    aria-pressed={isActive}
                    className={`filmReelBtn${isActive ? ' isActive' : ''}`}
                    key={clip.id}
                    onClick={() => setActiveClipId(clip.id)}
                    type="button"
                  >
                    <img alt="" decoding="async" loading="lazy" src={clip.poster} />
                    <span className="filmReelInfo">
                      <small>{clip.eyebrow}</small>
                      <strong>{clip.title}</strong>
                    </span>
                    <i className="filmReelCode">{clip.code}</i>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {activeChapter && (
          <div className="cinemaChapters">
            <div className="cinemaChaptersHeader" data-hairline-reveal>
              <div>
                <span className="sectionKicker">VISUAL CHAPTERS</span>
                <h3>光影片章</h3>
              </div>
              <p>原有书籍记下日期与路线；这里让一束光、一场雾、一阵风，补写旅途未尽的余韵。</p>
            </div>

            <div className="cinemaChapterLayout">
              <article aria-live="polite" className="chapterStage" ref={chapterStageRef}>
                <picture className="chapterStagePicture" key={activeChapter.id}>
                  <source media="(max-width: 640px)" srcSet={activeChapter.mobileImage} />
                  <img
                    alt={activeChapter.imageAlt}
                    decoding="async"
                    loading="lazy"
                    src={activeChapter.desktopImage}
                  />
                </picture>
                <span aria-hidden="true" className="chapterScrim" />
                <div className="chapterCopy" key={`ch-copy-${activeChapter.id}`}>
                  <span>{activeChapter.eyebrow}</span>
                  <h4>{activeChapter.title}</h4>
                  <p>{activeChapter.description}</p>
                  <div className="chapterActions">
                    <a
                      className="chapterCta"
                      href={activeChapter.href}
                      onClick={(event) => handleChapterCtaClick(event, activeChapter)}
                      onFocus={() => prefetchTripDocument(activeChapter.href)}
                      onMouseEnter={() => prefetchTripDocument(activeChapter.href)}
                    >
                      <span>{activeChapter.linkLabel}</span>
                      <Icon name="arrow" />
                    </a>
                    {visibleChapterDisclosure && (
                      <small className="filmDisclosure" style={{ marginTop: 0 }}>
                        {visibleChapterDisclosure}
                      </small>
                    )}
                  </div>
                </div>
              </article>

              <div aria-label="选择光影片章" className="chapterRail" role="group">
                {portalCinematicChapters.map((chapter, index) => {
                  const isActive = chapter.id === activeChapter.id;
                  return (
                    <button
                      aria-pressed={isActive}
                      className={`chapterTabBtn${isActive ? ' isActive' : ''}`}
                      key={chapter.id}
                      onClick={() => setActiveChapterId(chapter.id)}
                      type="button"
                    >
                      <img alt="" decoding="async" loading="lazy" src={chapter.poster} />
                      <span className="chapterTabBody">
                        <small>{chapter.eyebrow}</small>
                        <strong>{chapter.title}</strong>
                        <i className="chapterTabNum">{String(index + 1).padStart(2, '0')}</i>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
