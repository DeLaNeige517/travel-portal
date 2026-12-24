import { useCallback, useEffect, useRef, useState } from 'react';
import { getTripBySlug, portalConfig, type PortalTrip } from '../data/registry';
import {
  buildTripHistoryState,
  isPortalHistoryState,
  isValidBridgeEvent,
  parseTripPathname,
} from '../lib/tripNavigation';
import {
  computeBookStageGeometry,
  createGenerationGuard,
  isRectInViewport,
  play,
  prefersReducedMotion,
  runRafTimeline,
  sampleOrganicBookClose,
  sampleOrganicBookOpen,
  type BookMotionSample,
  type BoxRect,
} from './motionKit';

export type TripTransitionPhase = 'idle' | 'opening' | 'open' | 'closing';

export type OpenTripOptions = {
  href: string;
  sourceEl?: HTMLElement | null;
  triggerEl?: HTMLElement | null;
  fromPopState?: boolean;
};

export type TripTheaterState = {
  phase: TripTransitionPhase;
  trip: PortalTrip | null;
  initialHref: string;
  currentHref: string;
  sourceSlug: string | null;
  veilVisible: boolean;
  frameVisible: boolean;
  isSlowLoading: boolean;
  returnedSlug: string | null;
};

const INITIAL_TITLE = `${portalConfig.brand.name} · ${portalConfig.brand.englishTitle}`;
const DEFAULT_THEME_COLOR = '#f5efe4';
const ORGANIC_OPEN_MS = 1460;
const ORGANIC_CLOSE_MS = 920;

function setThemeColor(color: string) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = color;
  }
}

function getBorderRadiusPx(el: HTMLElement | null): number {
  if (!el || typeof window === 'undefined') return 10;
  const raw = window.getComputedStyle(el).borderRadius;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 10;
}

function applyOrganicBookFrame(
  bookEl: HTMLElement,
  leafEl: HTMLElement,
  innerEl: HTMLElement | null,
  sample: BookMotionSample
) {
  bookEl.style.left = `${sample.left.toFixed(2)}px`;
  bookEl.style.top = `${sample.top.toFixed(2)}px`;
  bookEl.style.width = `${sample.width.toFixed(2)}px`;
  bookEl.style.height = `${sample.height.toFixed(2)}px`;
  bookEl.style.borderRadius = `${sample.radius.toFixed(2)}px`;
  bookEl.style.transform = `rotateX(${sample.bookPitchDeg.toFixed(2)}deg) scale(${sample.bookScale.toFixed(4)})`;
  bookEl.style.boxShadow = `0 ${Math.round(16 + sample.elevationAlpha * 44)}px ${Math.round(
    36 + sample.elevationAlpha * 90
  )}px rgba(10, 8, 6, ${sample.elevationAlpha.toFixed(3)})`;

  // Keep leafEl at opacity: 1 strictly so CSS `preserve-3d` & opaque EX LIBRIS back face NEVER flatten!
  leafEl.style.opacity = '1';
  leafEl.style.transform = `rotateY(${sample.coverAngleDeg.toFixed(2)}deg)`;

  // Dynamic lighting & turning-page shadow CSS custom properties (GPU opacity overlays inside faces)
  bookEl.style.setProperty('--front-shade', sample.frontShade.toFixed(3));
  bookEl.style.setProperty('--inside-shade', sample.insideShade.toFixed(3));
  bookEl.style.setProperty('--page-cast-shadow', sample.pageCastShadow.toFixed(3));
  bookEl.style.setProperty('--page-edge-opacity', sample.pageEdgeOpacity.toFixed(3));

  if (innerEl) {
    innerEl.style.setProperty('--inner-body-scale', sample.innerBodyScale.toFixed(4));
  }
}

export function useTripTransition() {
  const [state, setState] = useState<TripTheaterState>({
    phase: 'idle',
    trip: null,
    initialHref: '',
    currentHref: '',
    sourceSlug: null,
    veilVisible: false,
    frameVisible: false,
    isSlowLoading: false,
    returnedSlug: null,
  });

  const guardRef = useRef(createGenerationGuard());
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const coverLeafRef = useRef<HTMLDivElement>(null);
  const innerPageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const sourceElRef = useRef<HTMLElement | null>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);
  const sourceRectRef = useRef<BoxRect | null>(null);
  const sourceRadiusRef = useRef<number>(10);
  const savedScrollYRef = useRef<number>(0);
  const internalNavCountRef = useRef<number>(0);
  const closingViaBackRef = useRef<boolean>(false);
  const frameReadyResolverRef = useRef<(() => void) | null>(null);
  const frameReadyFlagRef = useRef<boolean>(false);
  const activeTripRef = useRef<PortalTrip | null>(null);
  const phaseRef = useRef<TripTransitionPhase>('idle');
  const initialHrefRef = useRef<string>('');
  const returnPulseTimerRef = useRef<number | null>(null);

  phaseRef.current = state.phase;
  activeTripRef.current = state.trip;

  const markFrameReady = useCallback(() => {
    frameReadyFlagRef.current = true;
    const resolve = frameReadyResolverRef.current;
    frameReadyResolverRef.current = null;
    resolve?.();
  }, []);

  const unlockDocument = useCallback(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.remove('is-overlay-locked');
    document.title = INITIAL_TITLE;
    setThemeColor(DEFAULT_THEME_COLOR);
  }, []);

  const closeTrip = useCallback(
    async (options: { fromPopState?: boolean } = {}) => {
      const currentTrip = activeTripRef.current;
      if (!currentTrip || phaseRef.current === 'idle' || phaseRef.current === 'closing') {
        return;
      }

      const { token, signal } = guardRef.current.next();
      const guard = guardRef.current;
      const savedScrollY = savedScrollYRef.current;
      const sourceEl = sourceElRef.current;
      const triggerEl = triggerElRef.current;
      const hadInternalNav = internalNavCountRef.current > 0;
      const wasHistoryPushed =
        typeof window !== 'undefined' && isPortalHistoryState(window.history.state);

      setState((prev) => ({
        ...prev,
        phase: 'closing',
        veilVisible: true,
        frameVisible: false,
        isSlowLoading: false,
      }));

      if (typeof window !== 'undefined' && !options.fromPopState) {
        if (!hadInternalNav && wasHistoryPushed) {
          closingViaBackRef.current = true;
          window.history.back();
        } else {
          window.history.replaceState(null, '', '/');
        }
      }

      const reduced = prefersReducedMotion();

      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      if (!guard.isCurrent(token)) return;

      const stageEl = stageRef.current;
      const bookEl = bookRef.current;
      const leafEl = coverLeafRef.current;
      const innerEl = innerPageRef.current;
      const liveRect = sourceEl ? sourceEl.getBoundingClientRect() : null;
      const canReshelf =
        !reduced &&
        bookEl !== null &&
        leafEl !== null &&
        stageEl !== null &&
        liveRect !== null &&
        typeof window !== 'undefined' &&
        isRectInViewport(liveRect, window.innerWidth, window.innerHeight, 12);

      if (canReshelf && bookEl && leafEl && stageEl && liveRect) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const geo = computeBookStageGeometry(liveRect, vw, vh);
        const targetRadius = sourceRadiusRef.current;

        // Prime full-bleed open state before fading book stage back over the live iframe
        leafEl.style.display = '';
        applyOrganicBookFrame(bookEl, leafEl, innerEl, sampleOrganicBookClose(geo, targetRadius, 0));

        await play(stageEl, [{ opacity: 0 }, { opacity: 1 }], { feel: 'out', duration: 150 });
        if (!guard.isCurrent(token)) return;

        // One unbroken organic rAF continuum: shrink smoothly toward shelf slot WHILE cover sweeps shut & cushions!
        await runRafTimeline(ORGANIC_CLOSE_MS, signal, (progress) => {
          const sample = sampleOrganicBookClose(geo, targetRadius, progress);
          applyOrganicBookFrame(bookEl, leafEl, innerEl, sample);
        });
      } else if (stageEl) {
        await play(
          stageEl,
          reduced
            ? [{ opacity: 1 }, { opacity: 0 }]
            : [
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: 'scale(0.96)' },
              ],
          { feel: 'exit', duration: reduced ? 150 : 260 }
        );
      }

      if (!guard.isCurrent(token)) return;

      unlockDocument();
      frameReadyFlagRef.current = false;
      frameReadyResolverRef.current = null;
      internalNavCountRef.current = 0;

      setState({
        phase: 'idle',
        trip: null,
        initialHref: '',
        currentHref: '',
        sourceSlug: null,
        veilVisible: false,
        frameVisible: false,
        isSlowLoading: false,
        returnedSlug: currentTrip.slug,
      });

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: savedScrollY, behavior: 'instant' as ScrollBehavior });
      }

      if (triggerEl && typeof triggerEl.focus === 'function') {
        window.requestAnimationFrame(() => {
          triggerEl.focus({ preventScroll: true });
        });
      }

      if (returnPulseTimerRef.current !== null) {
        window.clearTimeout(returnPulseTimerRef.current);
      }
      returnPulseTimerRef.current = window.setTimeout(() => {
        setState((prev) =>
          prev.returnedSlug === currentTrip.slug ? { ...prev, returnedSlug: null } : prev
        );
        returnPulseTimerRef.current = null;
      }, 720);
    },
    [unlockDocument]
  );

  const openTrip = useCallback(async (trip: PortalTrip, options: OpenTripOptions) => {
    if (trip.siteMode === 'external') {
      window.open(options.href, '_blank', 'noopener,noreferrer');
      return;
    }

    const { token, signal } = guardRef.current.next();
    const guard = guardRef.current;

    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    savedScrollYRef.current = scrollY;
    sourceElRef.current = options.sourceEl ?? null;
    triggerElRef.current = options.triggerEl ?? options.sourceEl ?? null;
    sourceRectRef.current = options.sourceEl ? options.sourceEl.getBoundingClientRect() : null;
    sourceRadiusRef.current = getBorderRadiusPx(options.sourceEl ?? null);
    internalNavCountRef.current = 0;
    initialHrefRef.current = options.href;
    frameReadyFlagRef.current = false;

    if (typeof document !== 'undefined') {
      document.documentElement.classList.add('is-overlay-locked');
      document.title = `${trip.catalog.localTitle} · ${portalConfig.brand.name}`;
      setThemeColor(trip.theme.surface);
    }

    if (typeof window !== 'undefined' && !options.fromPopState) {
      window.history.pushState(
        buildTripHistoryState(trip.slug, options.href, scrollY),
        '',
        options.href
      );
    }

    setState({
      phase: 'opening',
      trip,
      initialHref: options.href,
      currentHref: options.href,
      sourceSlug: options.sourceEl?.classList.contains('folioCard') ? trip.slug : null,
      veilVisible: true,
      frameVisible: false,
      isSlowLoading: false,
      returnedSlug: null,
    });

    const slowTimer = window.setTimeout(() => {
      if (guard.isCurrent(token) && !frameReadyFlagRef.current) {
        setState((prev) => (prev.phase === 'opening' ? { ...prev, isSlowLoading: true } : prev));
      }
    }, 1150);

    const frameReadyPromise = new Promise<void>((resolve) => {
      if (frameReadyFlagRef.current) {
        resolve();
        return;
      }
      frameReadyResolverRef.current = resolve;
      const safetyTimeout = window.setTimeout(resolve, 2600);
      signal.addEventListener(
        'abort',
        () => {
          window.clearTimeout(safetyTimeout);
          resolve();
        },
        { once: true }
      );
    });

    // Wait one paint frame so `.theaterBook3d` and `.bookFrontLeaf` are mounted.
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    if (!guard.isCurrent(token)) {
      window.clearTimeout(slowTimer);
      return;
    }

    const reduced = prefersReducedMotion();
    const stageEl = stageRef.current;
    const bookEl = bookRef.current;
    const leafEl = coverLeafRef.current;
    const innerEl = innerPageRef.current;

    const bookSequencePromise = (async () => {
      if (!stageEl || !bookEl || !leafEl) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const geo = computeBookStageGeometry(sourceRectRef.current, vw, vh);
      const startRadius = sourceRadiusRef.current;

      if (reduced) {
        leafEl.style.display = 'none';
        applyOrganicBookFrame(bookEl, leafEl, innerEl, sampleOrganicBookOpen(geo, 0, 1));
        await play(stageEl, [{ opacity: 0 }, { opacity: 1 }], { feel: 'out', duration: 150 });
        return;
      }

      // One unbroken organic 60fps rAF continuum: book progressively enlarges toward fullscreen
      // WHILE the 3D hardcover cover slowly, gracefully turns along the left spine!
      leafEl.style.display = '';
      stageEl.style.opacity = '1';

      await runRafTimeline(ORGANIC_OPEN_MS, signal, (progress) => {
        const sample = sampleOrganicBookOpen(geo, startRadius, progress);
        applyOrganicBookFrame(bookEl, leafEl, innerEl, sample);
      });
    })();

    await Promise.all([bookSequencePromise, frameReadyPromise]);
    window.clearTimeout(slowTimer);
    if (!guard.isCurrent(token)) return;

    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    if (!guard.isCurrent(token)) return;

    // Seamless illuminated title-page dissolve directly into the already-painted live trip site.
    setState((prev) => ({
      ...prev,
      phase: 'open',
      frameVisible: true,
      veilVisible: false,
      isSlowLoading: false,
    }));
  }, []);

  // Strict same-origin bridge listener (`portal:ready`, `portal:location`, `portal:close`)
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const iframeWindow = iframeRef.current?.contentWindow ?? null;
      if (!isValidBridgeEvent(event, window.location.origin, iframeWindow)) {
        return;
      }

      const msg = event.data;
      if (msg.type === 'portal:ready') {
        markFrameReady();
        return;
      }

      if (msg.type === 'portal:location') {
        const currentTrip = activeTripRef.current;
        if (!currentTrip) return;
        if (msg.href !== initialHrefRef.current) {
          internalNavCountRef.current += 1;
        }
        window.history.replaceState(
          buildTripHistoryState(currentTrip.slug, msg.href, savedScrollYRef.current),
          '',
          msg.href
        );
        if (msg.title) {
          document.title = msg.title;
        }
        setState((prev) => ({ ...prev, currentHref: msg.href }));
        return;
      }

      if (msg.type === 'portal:close') {
        void closeTrip();
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [closeTrip, markFrameReady]);

  // Browser Back / Forward (`popstate`) synchronization
  useEffect(() => {
    const onPopState = () => {
      if (closingViaBackRef.current) {
        closingViaBackRef.current = false;
        return;
      }

      const parsed = parseTripPathname(window.location.pathname);
      if (!parsed && !isPortalHistoryState(window.history.state)) {
        if (phaseRef.current !== 'idle') {
          void closeTrip({ fromPopState: true });
        }
        return;
      }

      if (parsed && phaseRef.current === 'idle') {
        const matchedTrip = getTripBySlug(parsed.slug);
        if (matchedTrip) {
          const fullHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
          void openTrip(matchedTrip, { href: fullHref, fromPopState: true });
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeTrip, openTrip]);

  // Host-level Escape handler
  useEffect(() => {
    if (state.phase === 'idle') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void closeTrip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeTrip, state.phase]);

  useEffect(() => {
    return () => {
      guardRef.current.cancel();
      if (returnPulseTimerRef.current !== null) {
        window.clearTimeout(returnPulseTimerRef.current);
      }
      unlockDocument();
    };
  }, [unlockDocument]);

  return {
    state,
    stageRef,
    bookRef,
    coverLeafRef,
    innerPageRef,
    iframeRef,
    openTrip,
    closeTrip,
    markFrameReady,
  };
}
