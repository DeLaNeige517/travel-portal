import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { PortalFacets, PortalTrip } from '../data/registry';
import type { JourneySortOrder } from '../lib/journeyFilters';
import {
  animateFlipElements,
  getScrollBehavior,
  prefersReducedMotion,
} from '../motion/motionKit';
import {
  applyRubberBand,
  resolveStageSnap,
  sampleShelfCardPose,
  shouldStartStageDrag,
} from '../motion/shelfPhysics';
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

type FilterOptionItem = {
  value: string;
  label: string;
  count?: number;
};

type SlidingFilterRailProps = {
  ariaLabel: string;
  items: FilterOptionItem[];
  activeValue: string;
  onSelect: (value: string) => void;
};

function FilterSlidersIcon() {
  return (
    <svg aria-hidden="true" className="icon" viewBox="0 0 24 24">
      <path d="M4 7h10m4 0h2M4 12h4m4 0h8M4 17h12m4 0h0M14 5v4M8 10v4M16 15v4" />
    </svg>
  );
}

function SlidingFilterRail({ ariaLabel, items, activeValue, onSelect }: SlidingFilterRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevValueRef = useRef<string>(activeValue);
  const [slider, setSlider] = useState<{
    left: number;
    right: number;
    ready: boolean;
    animate: boolean;
  }>({
    left: 0,
    right: 0,
    ready: false,
    animate: false,
  });

  useEffect(() => {
    const rail = railRef.current;
    const track = trackRef.current;
    if (!rail || !track) return;

    const didValueChange = prevValueRef.current !== activeValue;
    prevValueRef.current = activeValue;

    const syncSlider = (scrollIntoView = false, animate = false) => {
      const activeBtn = btnRefs.current[activeValue];
      if (!activeBtn) return;
      const trackWidth = track.scrollWidth || track.clientWidth;
      const left = activeBtn.offsetLeft;
      const right = Math.max(0, trackWidth - (left + activeBtn.offsetWidth));

      setSlider({
        left,
        right,
        ready: true,
        animate,
      });

      if (scrollIntoView && rail.scrollWidth > rail.clientWidth + 4) {
        const targetLeft = activeBtn.offsetLeft - (rail.clientWidth - activeBtn.offsetWidth) / 2;
        rail.scrollTo({
          left: Math.max(0, targetLeft),
          behavior: getScrollBehavior(),
        });
      }
    };

    syncSlider(didValueChange, didValueChange);

    const onResize = () => syncSlider(false, false);
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncSlider(false, false));
      ro.observe(rail);
      ro.observe(track);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [activeValue, items.length]);

  return (
    <div aria-label={ariaLabel} className="filterRailWrap" ref={railRef} role="group">
      <div className="filterRailTrack" ref={trackRef}>
        {slider.ready && (
          <span
            aria-hidden="true"
            className={`filterPillSlider${slider.animate ? '' : ' isInstant'}`}
            style={{
              clipPath: `inset(0px ${slider.right.toFixed(1)}px 0px ${slider.left.toFixed(1)}px round 999px)`,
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
    </div>
  );
}

const INITIAL_GRID_LIMIT = 8;
const COMPACT_STAGE_QUERY =
  '(max-width: 820px), (max-height: 500px) and (orientation: landscape)';
const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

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
  const stageViewportRef = useRef<HTMLDivElement>(null);
  const slotMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const filterTriggerBtnRef = useRef<HTMLButtonElement>(null);
  const drawerSheetRef = useRef<HTMLDivElement>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null);
  const drawerCloseTimerRef = useRef<number | null>(null);

  const [isCompact, setIsCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia(COMPACT_STAGE_QUERY).matches : false
  );
  const [desktopMode, setDesktopMode] = useState<'stage' | 'grid'>('stage');
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const idx = trips.findIndex((trip) => trip.slug === activeTripSlug);
    return idx >= 0 ? idx : 0;
  });
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteractedStage, setHasInteractedStage] = useState(false);
  const [drawerPhase, setDrawerPhase] = useState<'closed' | 'open' | 'closing'>('closed');

  const effectiveMode: 'stage' | 'grid' = isCompact ? 'stage' : desktopMode;
  const visibleTrips = useMemo(() => {
    if (effectiveMode === 'stage' || showAllGrid) return trips;
    return trips.slice(0, INITIAL_GRID_LIMIT);
  }, [effectiveMode, showAllGrid, trips]);

  const hiddenCount = effectiveMode === 'grid' ? Math.max(0, trips.length - visibleTrips.length) : 0;
  const layoutKey = visibleTrips.map((trip) => trip.slug).join('|');
  const maxIndex = Math.max(0, visibleTrips.length - 1);
  const clampedActiveIndex = Math.min(activeIndex, maxIndex);
  const activeStageTrip = visibleTrips[clampedActiveIndex] ?? visibleTrips[0] ?? null;

  // Cached stage & card geometry updated ONLY via ResizeObserver (zero layout reads in rAF!)
  const stageMetricsRef = useRef<{ stageWidth: number; cardWidth: number }>({
    stageWidth: 1200,
    cardWidth: 326,
  });
  const lastPaintedPosRef = useRef<number>(Number.NaN);
  const hiddenSlugsRef = useRef<Set<string>>(new Set());
  const interactiveSlugsRef = useRef<Map<string, boolean>>(new Map());
  const isAnimatingRef = useRef<boolean>(false);

  // Continuous 60/120fps damped spring physics state for 3D Arc Stage (zero React re-renders per frame!)
  const springPosRef = useRef<number>(clampedActiveIndex);
  const springVelRef = useRef<number>(0);
  const targetPosRef = useRef<number>(clampedActiveIndex);
  const springRafRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startPos: number;
    lastX: number;
    lastTime: number;
    vx: number;
    axis: 'undecided' | 'horizontal' | 'vertical';
    moved: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startPos: 0,
    lastX: 0,
    lastTime: 0,
    vx: 0,
    axis: 'undecided',
    moved: false,
  });
  const wheelStateRef = useRef<{
    active: boolean;
    startPos: number;
    rawPos: number;
    vx: number;
    lastTime: number;
    settleTimer: number | null;
  }>({
    active: false,
    startPos: 0,
    rawPos: 0,
    vx: 0,
    lastTime: 0,
    settleTimer: null,
  });
  const suppressClickUntilRef = useRef<number>(0);

  const setStageAnimating = useCallback((active: boolean) => {
    if (isAnimatingRef.current === active) return;
    isAnimatingRef.current = active;
    stageViewportRef.current?.classList.toggle('isAnimating', active);
  }, []);

  const markStageInteracted = useCallback(() => {
    setHasInteractedStage(true);
  }, []);

  const cancelPendingWheel = useCallback(() => {
    const wheel = wheelStateRef.current;
    if (wheel.settleTimer !== null) {
      window.clearTimeout(wheel.settleTimer);
      wheel.settleTimer = null;
    }
    wheel.active = false;
  }, []);

  // Track responsive compact breakpoint (phones, iPad portrait <= 820px, and mobile landscape)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(COMPACT_STAGE_QUERY);
    const sync = () => setIsCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Automatically dismiss mobile drawer when leaving compact viewport
  useEffect(() => {
    if (!isCompact && drawerPhase !== 'closed') {
      if (drawerCloseTimerRef.current !== null) {
        window.clearTimeout(drawerCloseTimerRef.current);
        drawerCloseTimerRef.current = null;
      }
      setDrawerPhase('closed');
    }
  }, [drawerPhase, isCompact]);

  // Keep activeIndex and spring position in bounds when filters/search/sort change visibleTrips
  useEffect(() => {
    cancelPendingWheel();
    const nextMax = Math.max(0, visibleTrips.length - 1);
    if (springPosRef.current > nextMax) {
      springPosRef.current = nextMax;
      springVelRef.current = 0;
    }
    setActiveIndex((prev) => {
      if (visibleTrips.length === 0) return 0;
      return Math.min(prev, nextMax);
    });
  }, [cancelPendingWheel, layoutKey, visibleTrips.length]);

  const registerSlotRef = useCallback((slug: string, el: HTMLElement | null) => {
    if (el) {
      slotMapRef.current.set(slug, el);
    } else {
      slotMapRef.current.delete(slug);
      hiddenSlugsRef.current.delete(slug);
      interactiveSlugsRef.current.delete(slug);
    }
  }, []);

  const captureCurrentRects = useCallback(() => {
    if (effectiveMode !== 'grid') return;
    const nextMap = new Map<string, DOMRect>();
    slotMapRef.current.forEach((el, slug) => {
      nextMap.set(slug, el.getBoundingClientRect());
    });
    prevRectsRef.current = nextMap;
  }, [effectiveMode]);

  // FLIP Grid Reflow whenever filtering, searching, or sorting reorders visible books in Grid mode!
  useLayoutEffect(() => {
    if (effectiveMode !== 'grid') {
      prevRectsRef.current = new Map();
      return;
    }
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
  }, [effectiveMode, layoutKey, visibleTrips]);

  // Paint all visible 3D arc poses directly to DOM with zero layout reads and minimal style writes
  const paintStagePoses = useCallback(
    (visualPos: number, force = false) => {
      if (effectiveMode !== 'stage') return;
      if (!force && Math.abs(visualPos - lastPaintedPosRef.current) < 0.0004) {
        return;
      }
      lastPaintedPosRef.current = visualPos;

      const { stageWidth, cardWidth } = stageMetricsRef.current;
      const reduced = prefersReducedMotion();

      visibleTrips.forEach((trip, idx) => {
        const slotEl = slotMapRef.current.get(trip.slug);
        if (!slotEl) return;

        const delta = idx - visualPos;
        const absD = Math.abs(delta);
        const pose = sampleShelfCardPose(delta, { isCompact, cardWidth, stageWidth });

        if (!pose.visible) {
          if (!hiddenSlugsRef.current.has(trip.slug)) {
            slotEl.style.visibility = 'hidden';
            slotEl.style.opacity = '0';
            slotEl.dataset.interactive = 'false';
            hiddenSlugsRef.current.add(trip.slug);
            interactiveSlugsRef.current.set(trip.slug, false);
          }
          return;
        }

        if (hiddenSlugsRef.current.has(trip.slug)) {
          slotEl.style.visibility = 'visible';
          hiddenSlugsRef.current.delete(trip.slug);
        }

        if (reduced) {
          const flatTx = delta * (cardWidth + 24);
          slotEl.style.transform = `translate3d(${flatTx.toFixed(1)}px, 0, 0) scale(${
            absD < 0.5 ? 1 : 0.92
          })`;
        } else {
          slotEl.style.transform = `translate3d(${pose.tx.toFixed(2)}px, ${pose.ty.toFixed(
            2
          )}px, ${pose.tz.toFixed(1)}px) rotateY(${pose.rotateY.toFixed(
            2
          )}deg) rotateZ(${pose.rotateZ.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
        }

        slotEl.style.opacity = pose.opacity.toFixed(3);
        slotEl.style.zIndex = String(pose.zIndex);
        slotEl.style.setProperty('--d', reduced ? '0' : delta.toFixed(4));
        slotEl.style.setProperty('--abs-d', absD.toFixed(4));

        // Gate interactivity via data-interactive so `.folioCardSlot` stays pointer-events: none
        // permanently and never intercepts 3D-tilted child hits at z < 0.
        const canInteract = pose.opacity > 0.14;
        if (interactiveSlugsRef.current.get(trip.slug) !== canInteract) {
          slotEl.dataset.interactive = canInteract ? 'true' : 'false';
          interactiveSlugsRef.current.set(trip.slug, canInteract);
        }
      });
    },
    [effectiveMode, isCompact, visibleTrips]
  );

  // Reset inline stage styles cleanly when switching into Grid mode
  useLayoutEffect(() => {
    if (effectiveMode !== 'grid') return;
    cancelPendingWheel();
    if (springRafRef.current) {
      window.cancelAnimationFrame(springRafRef.current);
      springRafRef.current = 0;
    }
    setStageAnimating(false);
    lastPaintedPosRef.current = Number.NaN;
    hiddenSlugsRef.current.clear();
    interactiveSlugsRef.current.clear();

    visibleTrips.forEach((trip) => {
      const slotEl = slotMapRef.current.get(trip.slug);
      if (!slotEl) return;
      slotEl.style.removeProperty('transform');
      slotEl.style.removeProperty('opacity');
      slotEl.style.removeProperty('z-index');
      slotEl.style.removeProperty('visibility');
      slotEl.style.removeProperty('pointer-events');
      delete slotEl.dataset.interactive;
      slotEl.style.removeProperty('--d');
      slotEl.style.removeProperty('--abs-d');
    });
  }, [cancelPendingWheel, effectiveMode, layoutKey, setStageAnimating, visibleTrips]);

  // Keep latest pose painter in a ref so the active rAF spring loop never captures stale closures
  const paintStagePosesRef = useRef(paintStagePoses);
  paintStagePosesRef.current = paintStagePoses;

  const startSpringLoop = useCallback(() => {
    if (effectiveMode !== 'stage') return;
    if (prefersReducedMotion()) {
      springPosRef.current = targetPosRef.current;
      springVelRef.current = 0;
      paintStagePosesRef.current(springPosRef.current, true);
      setStageAnimating(false);
      return;
    }

    setStageAnimating(true);
    if (springRafRef.current) return;
    lastFrameTimeRef.current = performance.now();

    const step = (now: number) => {
      const rawDt = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;
      const dt = Math.min(0.032, Math.max(0.004, rawDt));

      if (dragStateRef.current.axis === 'horizontal' || wheelStateRef.current.active) {
        // Frame-rate-independent responsive follow during drag or trackpad gesture
        const follow = 1 - Math.exp(-28 * dt);
        springPosRef.current += (targetPosRef.current - springPosRef.current) * follow;
        springVelRef.current = 0;
        paintStagePosesRef.current(springPosRef.current);
        springRafRef.current = window.requestAnimationFrame(step);
        return;
      }

      // Critically-damped physical hardcover spring momentum
      const stiffness = 180;
      const damping = 22.5;
      const displacement = targetPosRef.current - springPosRef.current;
      const accel = displacement * stiffness - springVelRef.current * damping;
      springVelRef.current += accel * dt;
      springPosRef.current += springVelRef.current * dt;

      if (Math.abs(displacement) < 0.0008 && Math.abs(springVelRef.current) < 0.0008) {
        springPosRef.current = targetPosRef.current;
        springVelRef.current = 0;
        paintStagePosesRef.current(springPosRef.current, true);
        springRafRef.current = 0;
        setStageAnimating(false);
        return;
      }

      paintStagePosesRef.current(springPosRef.current);
      springRafRef.current = window.requestAnimationFrame(step);
    };

    springRafRef.current = window.requestAnimationFrame(step);
  }, [effectiveMode, setStageAnimating]);

  // Measure & cache stageWidth + cardWidth via ResizeObserver (outside rAF!)
  useLayoutEffect(() => {
    if (effectiveMode !== 'stage') return;
    const stageEl = stageViewportRef.current;
    if (!stageEl) return;

    const firstSlug = visibleTrips[0]?.slug;
    const firstSlot = firstSlug ? slotMapRef.current.get(firstSlug) ?? null : null;

    const measureAndRepaint = () => {
      const stageWidth = stageEl.clientWidth || window.innerWidth || 1200;
      const measuredCard = firstSlot ? firstSlot.offsetWidth : 0;
      const cardWidth =
        measuredCard > 0
          ? measuredCard
          : isCompact
            ? Math.min(stageWidth * 0.72, 290)
            : 326;
      stageMetricsRef.current = { stageWidth, cardWidth };
      lastPaintedPosRef.current = Number.NaN;
      paintStagePosesRef.current(springPosRef.current, true);
    };

    measureAndRepaint();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureAndRepaint);
      ro.observe(stageEl);
      if (firstSlot) {
        ro.observe(firstSlot);
      }
    }
    window.addEventListener('resize', measureAndRepaint, { passive: true });

    return () => {
      window.removeEventListener('resize', measureAndRepaint);
      ro?.disconnect();
    };
  }, [effectiveMode, isCompact, layoutKey, visibleTrips]);

  // Synchronize spring target whenever activeIndex, mode, trips, or viewport size changes
  useEffect(() => {
    if (effectiveMode !== 'stage') return;
    if (dragStateRef.current.axis === 'horizontal' || wheelStateRef.current.active) return;
    targetPosRef.current = clampedActiveIndex;
    lastPaintedPosRef.current = Number.NaN;
    paintStagePoses(springPosRef.current, true);
    startSpringLoop();
  }, [clampedActiveIndex, effectiveMode, isCompact, layoutKey, paintStagePoses, startSpringLoop]);

  useEffect(() => {
    return () => {
      cancelPendingWheel();
      if (springRafRef.current) {
        window.cancelAnimationFrame(springRafRef.current);
        springRafRef.current = 0;
      }
      if (drawerCloseTimerRef.current !== null) {
        window.clearTimeout(drawerCloseTimerRef.current);
        drawerCloseTimerRef.current = null;
      }
      document.documentElement.classList.remove('is-filter-scroll-locked');
    };
  }, [cancelPendingWheel]);

  const goToIndex = useCallback(
    (nextIdx: number) => {
      const bounded = Math.min(maxIndex, Math.max(0, nextIdx));
      setActiveIndex(bounded);
      targetPosRef.current = bounded;
      startSpringLoop();
    },
    [maxIndex, startSpringLoop]
  );

  const navigateToIndex = useCallback(
    (nextIdx: number) => {
      markStageInteracted();
      goToIndex(nextIdx);
    },
    [goToIndex, markStageInteracted]
  );

  // Continuous horizontal trackpad momentum swipe (shares damped spring & rubber-band; never hijacks vertical scroll!)
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el || effectiveMode !== 'stage' || visibleTrips.length <= 1) return;

    const onWheel = (event: WheelEvent) => {
      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      if (absX < 1.5 || absX <= absY * 1.2) return;
      event.preventDefault();

      const now = performance.now();
      const { stageWidth, cardWidth } = stageMetricsRef.current;
      const modeScale =
        event.deltaMode === 1 ? 28 : event.deltaMode === 2 ? stageWidth : 1;
      const normalizedDeltaX = event.deltaX * modeScale;
      const dragUnit = isCompact
        ? Math.max(210, stageWidth * 0.66)
        : Math.max(280, cardWidth * 1.05);

      const wheel = wheelStateRef.current;
      if (!wheel.active) {
        wheel.active = true;
        wheel.startPos = springPosRef.current;
        wheel.rawPos = springPosRef.current;
        wheel.vx = 0;
        wheel.lastTime = now;
        markStageInteracted();
      }

      const deltaCards = normalizedDeltaX / dragUnit;
      const dtSec = Math.max(0.008, Math.min(0.08, (now - wheel.lastTime) / 1000));
      const instantVx = deltaCards / dtSec;
      wheel.vx = wheel.vx * 0.6 + instantVx * 0.4;
      wheel.lastTime = now;
      wheel.rawPos = Math.max(-1.6, Math.min(maxIndex + 1.6, wheel.rawPos + deltaCards));

      targetPosRef.current = applyRubberBand(wheel.rawPos, 0, maxIndex, 0.28);
      startSpringLoop();

      if (wheel.settleTimer !== null) {
        window.clearTimeout(wheel.settleTimer);
      }
      wheel.settleTimer = window.setTimeout(() => {
        wheel.settleTimer = null;
        if (!wheel.active) return;
        wheel.active = false;

        const snapped = resolveStageSnap(
          springPosRef.current,
          wheel.startPos,
          wheel.vx,
          maxIndex
        );
        springVelRef.current = Math.max(-6, Math.min(6, wheel.vx * 0.42));
        goToIndex(snapped);
      }, 120);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      cancelPendingWheel();
    };
  }, [
    cancelPendingWheel,
    effectiveMode,
    goToIndex,
    isCompact,
    markStageInteracted,
    maxIndex,
    startSpringLoop,
    visibleTrips.length,
  ]);

  // Pointer drag / swipe handling with clean vertical-scroll yield (`touch-action: pan-y`)
  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (effectiveMode !== 'stage' || visibleTrips.length <= 1) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    cancelPendingWheel();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPos: springPosRef.current,
      lastX: event.clientX,
      lastTime: performance.now(),
      vx: 0,
      axis: 'undecided',
      moved: false,
    };
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== event.pointerId || effectiveMode !== 'stage') return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (drag.axis === 'undecided') {
      const nextAxis = shouldStartStageDrag(dx, dy, event.pointerType);
      if (nextAxis === 'undecided') return;
      drag.axis = nextAxis;
      if (nextAxis === 'vertical') return;

      drag.moved = true;
      setIsDragging(true);
      markStageInteracted();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
    }

    if (drag.axis !== 'horizontal') return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const { stageWidth } = stageMetricsRef.current;
    const dragUnit = isCompact ? Math.max(210, stageWidth * 0.66) : 310;
    const instantVx = -((event.clientX - drag.lastX) / dragUnit) / (dt / 1000);
    drag.vx = drag.vx * 0.55 + instantVx * 0.45;
    drag.lastX = event.clientX;
    drag.lastTime = now;

    const rawPos = drag.startPos - dx / dragUnit;
    targetPosRef.current = applyRubberBand(rawPos, 0, maxIndex, 0.28);
    startSpringLoop();
  };

  const finishStageDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== event.pointerId) return;

    const wasHorizontal = drag.axis === 'horizontal';
    const releaseVx = drag.vx;
    const dragStartPos = drag.startPos;
    drag.pointerId = null;
    drag.axis = 'undecided';

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
    }

    if (!wasHorizontal) return;
    setIsDragging(false);

    if (drag.moved) {
      suppressClickUntilRef.current = performance.now() + 200;
    }

    const snapped = resolveStageSnap(
      springPosRef.current,
      dragStartPos,
      releaseVx,
      maxIndex
    );

    // Transfer swipe momentum smoothly into the settling spring
    springVelRef.current = Math.max(-7, Math.min(7, releaseVx * 0.55));
    goToIndex(snapped);
  };

  const shouldSuppressClick = useCallback(() => {
    return performance.now() < suppressClickUntilRef.current;
  }, []);

  const handleStageKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (effectiveMode !== 'stage' || visibleTrips.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigateToIndex(clampedActiveIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigateToIndex(clampedActiveIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      navigateToIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      navigateToIndex(maxIndex);
    }
  };

  // Accessible mobile filter drawer open/close + focus management
  const openFilterDrawer = useCallback(() => {
    if (drawerCloseTimerRef.current !== null) {
      window.clearTimeout(drawerCloseTimerRef.current);
      drawerCloseTimerRef.current = null;
    }
    setDrawerPhase('open');
  }, []);

  const finalizeDrawerClose = useCallback(() => {
    if (drawerCloseTimerRef.current !== null) {
      window.clearTimeout(drawerCloseTimerRef.current);
      drawerCloseTimerRef.current = null;
    }
    setDrawerPhase((prev) => (prev === 'closing' ? 'closed' : prev));
  }, []);

  const closeFilterDrawer = useCallback(() => {
    if (drawerPhase !== 'open') return;
    window.requestAnimationFrame(() => {
      filterTriggerBtnRef.current?.focus({ preventScroll: true });
    });

    if (prefersReducedMotion()) {
      setDrawerPhase('closed');
      return;
    }

    setDrawerPhase('closing');
    if (drawerCloseTimerRef.current !== null) {
      window.clearTimeout(drawerCloseTimerRef.current);
    }
    // Safety fallback if animationend doesn't fire (normal completion driven by onAnimationEnd)
    drawerCloseTimerRef.current = window.setTimeout(() => {
      drawerCloseTimerRef.current = null;
      setDrawerPhase((prev) => (prev === 'closing' ? 'closed' : prev));
    }, 900);
  }, [drawerPhase]);

  useEffect(() => {
    if (drawerPhase !== 'open') {
      document.documentElement.classList.remove('is-filter-scroll-locked');
      return;
    }

    document.documentElement.classList.add('is-filter-scroll-locked');
    const focusFrame = window.requestAnimationFrame(() => {
      drawerCloseBtnRef.current?.focus();
    });

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeFilterDrawer();
        return;
      }

      if (event.key !== 'Tab') return;
      const sheet = drawerSheetRef.current;
      if (!sheet) return;

      const focusables = Array.from(
        sheet.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || !sheet.contains(active) || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || !sheet.contains(active) || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('is-filter-scroll-locked');
    };
  }, [closeFilterDrawer, drawerPhase]);

  const regionItems: FilterOptionItem[] = [
    { value: '全部', label: '全部地区' },
    ...facets.regions.map((item) => ({
      value: item.label,
      label: item.label,
      count: item.count,
    })),
  ];

  const themeItems: FilterOptionItem[] = [
    { value: '全部', label: '全部主题' },
    ...facets.themes.map((item) => ({
      value: item.label,
      label: item.label,
      count: item.count,
    })),
  ];

  const hasActiveFilter =
    selectedRegion !== '全部' || selectedTheme !== '全部' || query.trim().length > 0;
  const activeDrawerCount =
    (selectedRegion !== '全部' ? 1 : 0) +
    (selectedTheme !== '全部' ? 1 : 0) +
    (sortOrder !== 'asc' ? 1 : 0);
  const showActiveBanner = hasActiveFilter || (isCompact && sortOrder !== 'asc');
  const hasAnyResettableState = hasActiveFilter || sortOrder !== 'asc';

  const handleResetAll = useCallback(() => {
    captureCurrentRects();
    onResetFilters();
    if (sortOrder !== 'asc') {
      onToggleSortOrder();
    }
  }, [captureCurrentRects, onResetFilters, onToggleSortOrder, sortOrder]);

  return (
    <section
      className="journeySection paperBandElevated"
      id="journeys"
      style={
        {
          '--stage-accent': activeStageTrip?.theme.accent ?? 'var(--atlas-pine)',
        } as CSSProperties
      }
    >
      <div className="sectionInner">
        <div className="sectionHeader" data-hairline-reveal>
          <div>
            <span className="sectionKicker">FEATURED FOLIOS</span>
            <h2>精选旅程卷册</h2>
          </div>
          <p>每一卷都是一座独立排版的旅行站点——支持同地多主题重访，轻点书封即可翻开扉页总览。</p>
          <span className="tabular shelfCountSummary">
            共收录 <strong>{totalTripCount}</strong> 卷
          </span>
        </div>

        {isCompact ? (
          <div className="mobileFilterBar">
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

            <button
              aria-controls="journey-filter-drawer"
              aria-expanded={drawerPhase === 'open'}
              aria-haspopup="dialog"
              aria-label={
                activeDrawerCount > 0
                  ? `筛选与排序（已启用 ${activeDrawerCount} 项）`
                  : '打开筛选与排序'
              }
              className={`mobileFilterTrigger${activeDrawerCount > 0 ? ' hasActive' : ''}`}
              onClick={openFilterDrawer}
              ref={filterTriggerBtnRef}
              type="button"
            >
              <FilterSlidersIcon />
              <span>筛选</span>
              {activeDrawerCount > 0 && (
                <span aria-hidden="true" className="mobileFilterBadge tabular">
                  · {activeDrawerCount}
                </span>
              )}
            </button>
          </div>
        ) : (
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
                {visibleTrips.length > 1 && (
                  <div
                    aria-label="切换书架展示模式"
                    className="shelfModeToggle"
                    data-mode={desktopMode}
                    role="group"
                  >
                    <span aria-hidden="true" className="shelfModeSlider" />
                    <button
                      aria-pressed={desktopMode === 'stage'}
                      className={`shelfModeBtn${desktopMode === 'stage' ? ' isActive' : ''}`}
                      onClick={() => setDesktopMode('stage')}
                      type="button"
                    >
                      <Icon name="book" />
                      <span>展台</span>
                    </button>
                    <button
                      aria-pressed={desktopMode === 'grid'}
                      className={`shelfModeBtn${desktopMode === 'grid' ? ' isActive' : ''}`}
                      onClick={() => setDesktopMode('grid')}
                      type="button"
                    >
                      <Icon name="grid" />
                      <span>平铺</span>
                    </button>
                  </div>
                )}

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
        )}

        {showActiveBanner && (
          <div aria-live="polite" className="activeFilterBanner">
            <span>
              当前筛选：
              {selectedRegion !== '全部' ? ` 地区「${selectedRegion}」` : ''}
              {selectedTheme !== '全部' ? ` 主题「${selectedTheme}」` : ''}
              {query.trim() ? ` 关键词「${query.trim()}」` : ''}
              {isCompact && sortOrder === 'desc' ? ' 排序「最新优先」' : ''} · 匹配{' '}
              <strong className="tabular">{trips.length}</strong> 卷
            </span>
            <button onClick={handleResetAll} type="button">
              重置全部
            </button>
          </div>
        )}

        {visibleTrips.length > 0 ? (
          effectiveMode === 'stage' ? (
            <div className="folioStageShell" onKeyDown={handleStageKeyDown}>
              {/* Dynamic ambient watercolor spotlight synced to active volume's palette */}
              <span aria-hidden="true" className="folioStageAmbient" />

              {visibleTrips.length > 1 && !isCompact && (
                <>
                  <button
                    aria-label="切换至上一卷"
                    className="folioStageArrow isPrev"
                    disabled={clampedActiveIndex <= 0}
                    onClick={() => navigateToIndex(clampedActiveIndex - 1)}
                    type="button"
                  >
                    <Icon name="chevronLeft" />
                  </button>
                  <button
                    aria-label="切换至下一卷"
                    className="folioStageArrow isNext"
                    disabled={clampedActiveIndex >= maxIndex}
                    onClick={() => navigateToIndex(clampedActiveIndex + 1)}
                    type="button"
                  >
                    <Icon name="chevronRight" />
                  </button>
                </>
              )}

              <div
                aria-label="精选旅程 3D 书册展台（支持拖拽滑动、触控板横滑、点击侧卷或方向键切换）"
                className={`folioStageViewport${isDragging ? ' isDragging' : ''}`}
                onLostPointerCapture={finishStageDrag}
                onPointerCancel={finishStageDrag}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={finishStageDrag}
                ref={stageViewportRef}
                role="region"
              >
                {/* Hairline archival reading-desk horizon grounding the floating folios */}
                <span aria-hidden="true" className="folioStageHorizon" />

                {/* Grounded theme-tinted elliptical contact shadow beneath center hardcover */}
                <span aria-hidden="true" className="folioStageFloorShadow" />

                <div className="folioStageTrack">
                  {visibleTrips.map((trip, index) => (
                    <JourneyFolioCard
                      displayMode="stage"
                      index={index}
                      isMorphSource={morphSourceSlug === trip.slug}
                      isReturned={returnedSlug === trip.slug}
                      isSelected={activeTripSlug === trip.slug}
                      isStageActive={index === clampedActiveIndex}
                      key={trip.slug}
                      onFocusStageCard={navigateToIndex}
                      onOpenTrip={onOpenTrip}
                      registerSlotRef={registerSlotRef}
                      shouldSuppressClick={shouldSuppressClick}
                      total={visibleTrips.length}
                      trip={trip}
                    />
                  ))}
                </div>
              </div>

              {visibleTrips.length > 1 && (
                <div className="folioStageDock">
                  <div className="folioStageDockTop">
                    <button
                      aria-label="上一卷"
                      className="folioDockStepBtn"
                      disabled={clampedActiveIndex <= 0}
                      onClick={() => navigateToIndex(clampedActiveIndex - 1)}
                      type="button"
                    >
                      <Icon name="chevronLeft" />
                    </button>

                    <div className="folioDockRailGroup">
                      <div aria-label="选择展台卷册" className="folioVolumePills" role="group">
                        {visibleTrips.map((trip, idx) => {
                          const isActive = idx === clampedActiveIndex;
                          return (
                            <button
                              aria-label={`查看第 ${idx + 1} 卷：${trip.catalog.localTitle}`}
                              aria-pressed={isActive}
                              className={`folioVolumePill${isActive ? ' isActive' : ''}`}
                              key={trip.slug}
                              onClick={() => navigateToIndex(idx)}
                              style={{ '--pill-accent': trip.theme.accent } as CSSProperties}
                              type="button"
                            >
                              <span className="folioVolumePillNum">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="folioVolumePillLabel">{trip.atlas.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <span aria-live="polite" className="journeyCounter">
                        <strong>{String(clampedActiveIndex + 1).padStart(2, '0')}</strong>
                        <span aria-hidden="true" className="journeyCounterSep">
                          /
                        </span>
                        <span>{String(visibleTrips.length).padStart(2, '0')}</span>
                      </span>
                    </div>

                    <button
                      aria-label="下一卷"
                      className="folioDockStepBtn"
                      disabled={clampedActiveIndex >= maxIndex}
                      onClick={() => navigateToIndex(clampedActiveIndex + 1)}
                      type="button"
                    >
                      <Icon name="chevronRight" />
                    </button>
                  </div>

                  <span
                    aria-hidden={hasInteractedStage}
                    className={`folioStageHint${hasInteractedStage ? ' isDismissed' : ''}`}
                  >
                    {isCompact
                      ? '左右滑动切换卷册 · 轻点主卷翻开扉页'
                      : '拖拽、触控板横滑、点击侧卷或按 ← → 切换 · 轻点主卷翻开扉页'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <>
              <div
                aria-label="精选旅程书架"
                className="journeyShelf"
                data-count={visibleTrips.length}
                role="region"
              >
                {visibleTrips.map((trip, index) => (
                  <JourneyFolioCard
                    displayMode="grid"
                    index={index}
                    isMorphSource={morphSourceSlug === trip.slug}
                    isReturned={returnedSlug === trip.slug}
                    isSelected={activeTripSlug === trip.slug}
                    isStageActive={true}
                    key={trip.slug}
                    onOpenTrip={onOpenTrip}
                    registerSlotRef={registerSlotRef}
                    total={visibleTrips.length}
                    trip={trip}
                  />
                ))}
              </div>

              {hiddenCount > 0 && (
                <div className="shelfExpandBar">
                  <button
                    className="shelfExpandBtn"
                    onClick={() => setShowAllGrid(true)}
                    type="button"
                  >
                    展开其余 {hiddenCount} 卷旅程
                  </button>
                </div>
              )}
            </>
          )
        ) : (
          <div className="journeyEmptyState">
            <p style={{ margin: 0 }}>当前筛选条件下暂无匹配的旅程卷册。</p>
            <button onClick={handleResetAll} type="button">
              查看全部 {totalTripCount} 卷旅程
            </button>
          </div>
        )}
      </div>

      {drawerPhase !== 'closed' && (
        <div
          aria-hidden={drawerPhase === 'closing'}
          aria-labelledby="journey-filter-drawer-title"
          aria-modal="true"
          className={`filterDrawerBackdrop${drawerPhase === 'closing' ? ' isClosing' : ''}`}
          id="journey-filter-drawer"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeFilterDrawer();
            }
          }}
          role="dialog"
        >
          <div
            className="filterDrawerSheet"
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget && drawerPhase === 'closing') {
                finalizeDrawerClose();
              }
            }}
            ref={drawerSheetRef}
          >
            <span aria-hidden="true" className="filterDrawerHandle" />

            <div className="filterDrawerHeader">
              <div>
                <h3 id="journey-filter-drawer-title">筛选与排序</h3>
                <p className="filterDrawerSub tabular">
                  当前匹配 <strong>{trips.length}</strong> / {totalTripCount} 卷旅程
                </p>
              </div>
              <button
                aria-label="关闭筛选抽屉"
                className="filterDrawerCloseBtn"
                onClick={closeFilterDrawer}
                ref={drawerCloseBtnRef}
                type="button"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="filterDrawerBody">
              <div className="filterDrawerGroup">
                <span className="filterDrawerGroupLabel" id="drawer-region-label">
                  目的地
                </span>
                <div
                  aria-labelledby="drawer-region-label"
                  className="filterDrawerChips"
                  role="group"
                >
                  {regionItems.map((item) => {
                    const isActive = item.value === selectedRegion;
                    return (
                      <button
                        aria-pressed={isActive}
                        className={`filterDrawerChip${isActive ? ' isActive' : ''}`}
                        key={item.value}
                        onClick={() => onSelectRegion(item.value)}
                        type="button"
                      >
                        <span>{item.label}</span>
                        {item.count !== undefined && item.count > 1 && (
                          <span className="filterDrawerChipCount tabular">{item.count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filterDrawerGroup">
                <span className="filterDrawerGroupLabel" id="drawer-theme-label">
                  主题
                </span>
                <div
                  aria-labelledby="drawer-theme-label"
                  className="filterDrawerChips"
                  role="group"
                >
                  {themeItems.map((item) => {
                    const isActive = item.value === selectedTheme;
                    return (
                      <button
                        aria-pressed={isActive}
                        className={`filterDrawerChip${isActive ? ' isActive' : ''}`}
                        key={item.value}
                        onClick={() => onSelectTheme(item.value)}
                        type="button"
                      >
                        <span>{item.label}</span>
                        {item.count !== undefined && item.count > 1 && (
                          <span className="filterDrawerChipCount tabular">{item.count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filterDrawerGroup">
                <span className="filterDrawerGroupLabel" id="drawer-sort-label">
                  排序方式
                </span>
                <div
                  aria-labelledby="drawer-sort-label"
                  className="filterDrawerSortGrid"
                  role="group"
                >
                  <button
                    aria-pressed={sortOrder === 'asc'}
                    className={`filterDrawerSortBtn${sortOrder === 'asc' ? ' isActive' : ''}`}
                    onClick={() => {
                      if (sortOrder !== 'asc') onToggleSortOrder();
                    }}
                    type="button"
                  >
                    <Icon name="sort" />
                    <span>时间正序</span>
                  </button>
                  <button
                    aria-pressed={sortOrder === 'desc'}
                    className={`filterDrawerSortBtn${sortOrder === 'desc' ? ' isActive' : ''}`}
                    onClick={() => {
                      if (sortOrder !== 'desc') onToggleSortOrder();
                    }}
                    type="button"
                  >
                    <Icon name="sort" />
                    <span>最新优先</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="filterDrawerFooter">
              <button
                className="filterDrawerResetBtn"
                disabled={!hasAnyResettableState}
                onClick={handleResetAll}
                type="button"
              >
                重置全部
              </button>
              <button
                className="filterDrawerConfirmBtn"
                onClick={closeFilterDrawer}
                type="button"
              >
                查看 {trips.length} 卷旅程
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
