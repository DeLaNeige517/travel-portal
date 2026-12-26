import { useCallback, useEffect, useRef, useState } from 'react';
import { getTripBySlug, portalConfig, type PortalTrip } from '../data/registry';
import {
  buildTripHistoryState,
  isPortalHistoryState,
  isValidBridgeEvent,
  parseTripPathname,
  prefetchTripDocument,
} from '../lib/tripNavigation';
import {
  computeBookStageGeometry,
  createGenerationGuard,
  getBookCoverBaseSize,
  isRectInViewport,
  play,
  prefersReducedMotion,
  runRafTimeline,
  sampleOrganicBookClose,
  sampleOrganicBookOpen,
  samplePageTurnReveal,
  type BookMotionSample,
  type BookStageGeometry,
  type BoxRect,
  type PageTurnSample,
} from './motionKit';

export type TripTransitionPhase =
  | 'idle'
  | 'opening'
  | 'preview'
  | 'turning'
  | 'open'
  | 'closing';

export type OpenTripMode = 'overview' | 'direct';

export type OpenTripOptions = {
  href: string;
  sourceEl?: HTMLElement | null;
  triggerEl?: HTMLElement | null;
  fromPopState?: boolean;
  mode?: OpenTripMode;
};

export type EnterSubSiteTarget = {
  href?: string;
  label?: string;
};

export type InitialBookLayout = {
  coverWidth: number;
  coverHeight: number;
  startRadius: number;
  initialClipPath: string;
  initialCoverTransform: string;
};

export type TripTheaterState = {
  phase: TripTransitionPhase;
  trip: PortalTrip | null;
  initialHref: string;
  currentHref: string;
  iframeSrc: string;
  sourceSlug: string | null;
  veilVisible: boolean;
  stageHidden: boolean;
  frameVisible: boolean;
  frameReady: boolean;
  isSlowLoading: boolean;
  pendingChapterLabel: string | null;
  returnedSlug: string | null;
  initialBookLayout: InitialBookLayout | null;
};

type CachedBookNodes = {
  dropShadowEl: HTMLElement | null;
  rightEdgeEl: HTMLElement | null;
  bottomEdgeEl: HTMLElement | null;
  innerBodyEl: HTMLElement | null;
  spineShadowEl: HTMLElement | null;
  spreadGutterEl: HTMLElement | null;
  castShadowEl: HTMLElement | null;
  frontLightEl: HTMLElement | null;
  insideLightEl: HTMLElement | null;
  vellumSheenEl: HTMLElement | null;
};

type CachedTurnNodes = {
  underShadowEl: HTMLElement | null;
  sheenEl: HTMLElement | null;
  foldShadeEl: HTMLElement | null;
  spineShadowEl: HTMLElement | null;
};

const INITIAL_TITLE = `${portalConfig.brand.name} · ${portalConfig.brand.englishTitle}`;
const DEFAULT_THEME_COLOR = '#f5efe4';
const ORGANIC_OPEN_MS = 820;
const PAGE_TURN_MS = 640;
const ORGANIC_CLOSE_MS = 740;
const PREWARM_SETTLE_DELAY_MS = 140;

function setThemeColor(color: string) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = color;
  }
}

function splitUrlPathAndHash(href: string): { base: string; hash: string } {
  const idx = href.indexOf('#');
  if (idx === -1) return { base: href, hash: '' };
  return { base: href.slice(0, idx), hash: href.slice(idx) };
}

function getBorderRadiusPx(el: HTMLElement | null): number {
  if (!el || typeof window === 'undefined') return 10;
  // Fast path avoids synchronous getComputedStyle() on standard shelf hardcover cards
  if (el.classList.contains('folioCard')) return 10;
  const raw = window.getComputedStyle(el).borderRadius;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 10;
}

function buildInitialBookLayout(
  geo: BookStageGeometry,
  startRadius: number,
  reduced: boolean
): InitialBookLayout {
  const coverBase = getBookCoverBaseSize(geo);
  const sample0 = sampleOrganicBookOpen(geo, reduced ? 0 : startRadius, reduced ? 1 : 0);
  const initialClipPath = reduced
    ? 'none'
    : `inset(${sample0.clipTop.toFixed(2)}px ${sample0.clipRight.toFixed(2)}px ${sample0.clipBottom.toFixed(2)}px ${sample0.clipLeft.toFixed(2)}px round ${sample0.radius.toFixed(2)}px)`;
  const initialCoverTransform = `translate3d(${sample0.coverTx.toFixed(2)}px, ${sample0.coverTy.toFixed(2)}px, 4px) scale3d(${sample0.coverScaleX.toFixed(4)}, ${sample0.coverScaleY.toFixed(4)}, ${sample0.coverScaleX.toFixed(4)}) rotateY(${sample0.coverAngleDeg.toFixed(2)}deg)`;

  return {
    coverWidth: Number(coverBase.width.toFixed(2)),
    coverHeight: Number(coverBase.height.toFixed(2)),
    startRadius: Number(Math.max(0, startRadius).toFixed(2)),
    initialClipPath,
    initialCoverTransform,
  };
}

/**
 * Caches sub-element refs ONCE before the rAF timeline starts so the frame
 * loop performs ZERO layout reads and ZERO layout-inducing style writes.
 */
function primeBookLayers(
  bookEl: HTMLElement,
  leafEl: HTMLElement,
  vellumEl: HTMLElement | null,
  geo: BookStageGeometry,
  startRadius: number,
  updateBaseDimensions = true
): CachedBookNodes {
  if (updateBaseDimensions) {
    const coverBase = getBookCoverBaseSize(geo);
    const clampedRadius = Math.max(0, startRadius);
    leafEl.style.width = `${coverBase.width.toFixed(2)}px`;
    leafEl.style.height = `${coverBase.height.toFixed(2)}px`;
    leafEl.style.borderRadius = `${clampedRadius.toFixed(2)}px`;

    if (vellumEl) {
      const vellumRadius = Math.max(0, clampedRadius - 2);
      vellumEl.style.width = `${Math.max(1, coverBase.width - 4).toFixed(2)}px`;
      vellumEl.style.height = `${Math.max(1, coverBase.height - 4).toFixed(2)}px`;
      vellumEl.style.borderRadius = `0 ${vellumRadius.toFixed(2)}px ${vellumRadius.toFixed(2)}px 0`;
    }
  }

  return {
    dropShadowEl: bookEl.querySelector<HTMLElement>('.bookDropShadow'),
    rightEdgeEl: bookEl.querySelector<HTMLElement>('.bookRightPageThickness'),
    bottomEdgeEl: bookEl.querySelector<HTMLElement>('.bookBottomPageThickness'),
    innerBodyEl: bookEl.querySelector<HTMLElement>('.bookInnerBody'),
    spineShadowEl: bookEl.querySelector<HTMLElement>('.bookInnerSpineShadow'),
    spreadGutterEl: bookEl.querySelector<HTMLElement>('.bookSpreadGutter'),
    castShadowEl: bookEl.querySelector<HTMLElement>('.bookPageCastShadow'),
    frontLightEl: leafEl.querySelector<HTMLElement>('.bookFrontLightOverlay'),
    insideLightEl: leafEl.querySelector<HTMLElement>('.bookInsideLightOverlay'),
    vellumSheenEl: vellumEl?.querySelector<HTMLElement>('.bookVellumSheen') ?? null,
  };
}

function primeTurnNodes(
  bookEl: HTMLElement,
  spreadLeafEl: HTMLElement
): CachedTurnNodes {
  return {
    underShadowEl: bookEl.querySelector<HTMLElement>('.bookTurnUnderShadow'),
    sheenEl: spreadLeafEl.querySelector<HTMLElement>('.bookTurnSheen'),
    foldShadeEl: spreadLeafEl.querySelector<HTMLElement>('.bookTurnFoldShade'),
    spineShadowEl: spreadLeafEl.querySelector<HTMLElement>('.bookInnerSpineShadow'),
  };
}

function resetTurnLayers(
  bookEl: HTMLElement | null,
  spreadLeafEl: HTMLElement | null
) {
  if (spreadLeafEl) {
    spreadLeafEl.style.transform = '';
    spreadLeafEl.style.opacity = '1';
    spreadLeafEl.style.visibility = 'visible';
  }
  if (!bookEl) return;
  const underShadow = bookEl.querySelector<HTMLElement>('.bookTurnUnderShadow');
  const sheen = bookEl.querySelector<HTMLElement>('.bookTurnSheen');
  const foldShade = bookEl.querySelector<HTMLElement>('.bookTurnFoldShade');
  if (underShadow) {
    underShadow.style.opacity = '0';
    underShadow.style.transform = '';
  }
  if (sheen) {
    sheen.style.opacity = '0';
    sheen.style.transform = '';
  }
  if (foldShade) {
    foldShade.style.opacity = '0';
  }
}

/**
 * Pure GPU compositor frame writer for Stage 1 (Open) & Close: mutates ONLY
 * `transform`, `opacity`, `clip-path`, and `visibility` — strictly ZERO layout writes.
 */
function applyOrganicBookFrame(
  bookEl: HTMLElement,
  leafEl: HTMLElement,
  vellumEl: HTMLElement | null,
  innerEl: HTMLElement | null,
  nodes: CachedBookNodes,
  sample: BookMotionSample,
  options: { hideCoverWhenOpen?: boolean; keepCenterGutter?: boolean } = {}
) {
  bookEl.style.transform =
    Math.abs(sample.bookPitchDeg) < 0.01
      ? 'none'
      : `rotateX(${sample.bookPitchDeg.toFixed(2)}deg)`;

  if (innerEl) {
    const isFullBleed =
      sample.clipTop <= 0.1 &&
      sample.clipRight <= 0.1 &&
      sample.clipBottom <= 0.1 &&
      sample.clipLeft <= 0.1 &&
      sample.radius <= 0.1;
    innerEl.style.clipPath = isFullBleed
      ? 'none'
      : `inset(${sample.clipTop.toFixed(2)}px ${sample.clipRight.toFixed(2)}px ${sample.clipBottom.toFixed(2)}px ${sample.clipLeft.toFixed(2)}px round ${sample.radius.toFixed(2)}px)`;
  }

  if (nodes.innerBodyEl) {
    nodes.innerBodyEl.style.transform =
      Math.abs(1 - sample.innerBodyScale) < 0.0005
        ? 'none'
        : `scale(${sample.innerBodyScale.toFixed(4)})`;
    nodes.innerBodyEl.style.opacity = (0.24 + sample.frontispieceReveal * 0.76).toFixed(3);
  }

  if (nodes.spineShadowEl) {
    nodes.spineShadowEl.style.transform = `translate3d(${sample.clipLeft.toFixed(2)}px, 0, 0)`;
    nodes.spineShadowEl.style.opacity = sample.spineShadowOpacity.toFixed(3);
  }

  if (nodes.spreadGutterEl) {
    // Keep the subtle center book-fold crease gracefully visible on the resting Two-Page Spread!
    const gutterOpacity = options.keepCenterGutter
      ? sample.frontispieceReveal
      : sample.frontispieceReveal * 0.85;
    nodes.spreadGutterEl.style.opacity = gutterOpacity.toFixed(3);
  }

  if (nodes.castShadowEl) {
    nodes.castShadowEl.style.transform = `translate3d(${sample.clipLeft.toFixed(2)}px, 0, 0)`;
    nodes.castShadowEl.style.opacity = sample.pageCastShadow.toFixed(3);
  }

  if (nodes.dropShadowEl) {
    const edgeFade =
      sample.shadowScaleX >= 0.995 && sample.shadowScaleY >= 0.995 ? 0 : sample.elevationAlpha;
    nodes.dropShadowEl.style.transform = `translate3d(${sample.shadowTx.toFixed(2)}px, ${sample.shadowTy.toFixed(2)}px, -8px) scale3d(${(sample.shadowScaleX * 4).toFixed(4)}, ${(sample.shadowScaleY * 4).toFixed(4)}, 1)`;
    nodes.dropShadowEl.style.opacity = edgeFade.toFixed(3);
  }

  if (nodes.rightEdgeEl) {
    nodes.rightEdgeEl.style.transform = `translate3d(${sample.rightEdgeTx.toFixed(2)}px, ${sample.rightEdgeTy.toFixed(2)}px, -3px) scaleY(${sample.rightEdgeScaleY.toFixed(4)})`;
    nodes.rightEdgeEl.style.opacity = sample.pageEdgeOpacity.toFixed(3);
  }

  if (nodes.bottomEdgeEl) {
    nodes.bottomEdgeEl.style.transform = `translate3d(${sample.bottomEdgeTx.toFixed(2)}px, ${sample.bottomEdgeTy.toFixed(2)}px, -4px) scaleX(${sample.bottomEdgeScaleX.toFixed(4)})`;
    nodes.bottomEdgeEl.style.opacity = sample.pageEdgeOpacity.toFixed(3);
  }

  // Keep leafEl at opacity: 1 strictly so CSS `preserve-3d` & opaque EX LIBRIS back face NEVER flatten!
  const hideLeaf = Boolean(options.hideCoverWhenOpen && sample.coverAngleDeg <= -167.5);
  leafEl.style.visibility = hideLeaf ? 'hidden' : 'visible';
  leafEl.style.opacity = '1';
  leafEl.style.transform = `translate3d(${sample.coverTx.toFixed(2)}px, ${sample.coverTy.toFixed(2)}px, 4px) scale3d(${sample.coverScaleX.toFixed(4)}, ${sample.coverScaleY.toFixed(4)}, ${sample.coverScaleX.toFixed(4)}) rotateY(${sample.coverAngleDeg.toFixed(2)}deg)`;

  if (nodes.frontLightEl) {
    nodes.frontLightEl.style.opacity = sample.frontShade.toFixed(3);
  }
  if (nodes.insideLightEl) {
    nodes.insideLightEl.style.opacity = sample.insideShade.toFixed(3);
  }

  if (vellumEl) {
    vellumEl.style.visibility = sample.vellumOpacity <= 0.001 ? 'hidden' : 'visible';
    vellumEl.style.transform = `translate3d(${sample.coverTx.toFixed(2)}px, ${(sample.coverTy + 2).toFixed(2)}px, 1.5px) scale3d(${sample.coverScaleX.toFixed(4)}, ${sample.coverScaleY.toFixed(4)}, ${sample.coverScaleX.toFixed(4)}) rotateY(${sample.vellumAngleDeg.toFixed(2)}deg)`;
    vellumEl.style.opacity = sample.vellumOpacity.toFixed(3);
  }

  if (nodes.vellumSheenEl) {
    nodes.vellumSheenEl.style.transform = `translate3d(${sample.vellumSheenX.toFixed(1)}%, 0, 0)`;
    nodes.vellumSheenEl.style.opacity = sample.vellumGlintOpacity.toFixed(3);
  }
}

/**
 * Pure GPU compositor frame writer for Stage 2 (Overview Spread -> Live Sub-site)
 * 3D Editorial Folio Page-Turn: strictly mutates ONLY `transform` & `opacity`.
 */
function applyPageTurnFrame(
  bookEl: HTMLElement,
  spreadLeafEl: HTMLElement,
  nodes: CachedTurnNodes,
  sample: PageTurnSample
) {
  bookEl.style.transform =
    Math.abs(sample.bookPitchDeg) < 0.01
      ? 'none'
      : `rotateX(${sample.bookPitchDeg.toFixed(2)}deg)`;

  spreadLeafEl.style.opacity = sample.leafOpacity.toFixed(3);
  spreadLeafEl.style.visibility = sample.leafOpacity <= 0.001 ? 'hidden' : 'visible';
  spreadLeafEl.style.transform = `rotateY(${sample.leafAngleDeg.toFixed(2)}deg) scale3d(${sample.leafScale.toFixed(4)}, 1, ${sample.leafScale.toFixed(4)})`;

  if (nodes.sheenEl) {
    nodes.sheenEl.style.transform = `translate3d(${sample.sheenXPercent.toFixed(2)}%, 0, 0)`;
    nodes.sheenEl.style.opacity = sample.sheenOpacity.toFixed(3);
  }

  if (nodes.foldShadeEl) {
    nodes.foldShadeEl.style.opacity = sample.foldShadeOpacity.toFixed(3);
  }

  if (nodes.underShadowEl) {
    nodes.underShadowEl.style.transform = `translate3d(${sample.underShadowTxPercent.toFixed(2)}%, 0, 0)`;
    nodes.underShadowEl.style.opacity = sample.underShadowOpacity.toFixed(3);
  }

  if (nodes.spineShadowEl) {
    nodes.spineShadowEl.style.transform = 'translate3d(0, 0, 0)';
    nodes.spineShadowEl.style.opacity = sample.spineShadowOpacity.toFixed(3);
  }
}

export function useTripTransition() {
  const [state, setState] = useState<TripTheaterState>({
    phase: 'idle',
    trip: null,
    initialHref: '',
    currentHref: '',
    iframeSrc: '',
    sourceSlug: null,
    veilVisible: false,
    stageHidden: true,
    frameVisible: false,
    frameReady: false,
    isSlowLoading: false,
    pendingChapterLabel: null,
    returnedSlug: null,
    initialBookLayout: null,
  });

  const guardRef = useRef(createGenerationGuard());
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const spreadLeafRef = useRef<HTMLDivElement>(null);
  const coverLeafRef = useRef<HTMLDivElement>(null);
  const vellumLeafRef = useRef<HTMLDivElement>(null);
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
  const iframeMountedRef = useRef<boolean>(false);
  const pendingIframeHrefRef = useRef<string>('');
  const latestFrameTitleRef = useRef<string | null>(null);
  const prewarmTimerRef = useRef<number | null>(null);
  const hideStageTimerRef = useRef<number | null>(null);
  const activeTripRef = useRef<PortalTrip | null>(null);
  const phaseRef = useRef<TripTransitionPhase>('idle');
  const initialHrefRef = useRef<string>('');
  const returnPulseTimerRef = useRef<number | null>(null);
  const pendingFocusRestoreRef = useRef<{ el: HTMLElement | null; scrollY: number } | null>(null);
  const focusRestoreRafRef = useRef<number>(0);

  phaseRef.current = state.phase;
  activeTripRef.current = state.trip;

  const clearTimers = useCallback(() => {
    if (hideStageTimerRef.current !== null) {
      window.clearTimeout(hideStageTimerRef.current);
      hideStageTimerRef.current = null;
    }
    if (prewarmTimerRef.current !== null) {
      window.clearTimeout(prewarmTimerRef.current);
      prewarmTimerRef.current = null;
    }
  }, []);

  const mountPendingIframe = useCallback((overrideHref?: string) => {
    const targetHref = overrideHref ?? pendingIframeHrefRef.current;
    if (!targetHref) return;
    if (iframeMountedRef.current && pendingIframeHrefRef.current === targetHref) return;
    pendingIframeHrefRef.current = targetHref;
    iframeMountedRef.current = true;
    setState((prev) => {
      if (
        prev.phase !== 'opening' &&
        prev.phase !== 'preview' &&
        prev.phase !== 'turning'
      ) {
        return prev;
      }
      if (prev.iframeSrc === targetHref) return prev;
      return { ...prev, iframeSrc: targetHref };
    });
  }, []);

  const markFrameReady = useCallback(() => {
    // Ignore spurious about:blank onLoad fired before staggered iframeSrc is mounted
    if (!iframeMountedRef.current) return;
    frameReadyFlagRef.current = true;
    setState((prev) => (prev.frameReady ? prev : { ...prev, frameReady: true }));
    const resolve = frameReadyResolverRef.current;
    frameReadyResolverRef.current = null;
    resolve?.();
  }, []);

  const waitForFrameReady = useCallback((signal: AbortSignal, timeoutMs = 3200): Promise<void> => {
    return new Promise((resolve) => {
      if (frameReadyFlagRef.current || signal.aborted) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(safetyTimer);
        signal.removeEventListener('abort', done);
        if (frameReadyResolverRef.current === done) {
          frameReadyResolverRef.current = null;
        }
        resolve();
      };
      frameReadyResolverRef.current = done;
      const safetyTimer = window.setTimeout(done, timeoutMs);
      signal.addEventListener('abort', done, { once: true });
    });
  }, []);

  const waitForBookRefs = useCallback(
    (signal: AbortSignal, maxFrames = 30): Promise<boolean> =>
      new Promise((resolve) => {
        let frames = 0;
        const check = () => {
          if (signal.aborted) {
            resolve(false);
            return;
          }
          if (
            stageRef.current &&
            bookRef.current &&
            spreadLeafRef.current &&
            coverLeafRef.current
          ) {
            resolve(true);
            return;
          }
          frames += 1;
          if (frames >= maxFrames) {
            resolve(false);
            return;
          }
          window.requestAnimationFrame(check);
        };
        window.requestAnimationFrame(check);
      }),
    []
  );

  const unlockDocument = useCallback(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.remove('is-overlay-locked');
    document.title = INITIAL_TITLE;
    setThemeColor(DEFAULT_THEME_COLOR);
  }, []);

  /**
   * Executes Stage 2: 60fps pure-GPU 3D Editorial Folio Page-Turn sweeping the
   * Overview Spread cleanly across the left spine to unveil the pre-warmed sub-site.
   */
  const runPageTurnSequence = useCallback(
    async (
      token: number,
      signal: AbortSignal,
      reduced: boolean,
      chapterLabel: string | null = null
    ) => {
      const guard = guardRef.current;

      const slowTimer = window.setTimeout(() => {
        if (guard.isCurrent(token) && !frameReadyFlagRef.current) {
          setState((prev) =>
            prev.phase === 'turning' || prev.phase === 'opening'
              ? { ...prev, isSlowLoading: true }
              : prev
          );
        }
      }, 1200);

      // Ensure iframe has loaded before peeling the Overview page away (zero white flash)
      await waitForFrameReady(signal, 3200);
      window.clearTimeout(slowTimer);
      if (!guard.isCurrent(token)) return;

      // Ensure live sub-site frame is visible at z-index: 2 right behind the opaque turning page
      setState((prev) =>
        prev.phase === 'turning' &&
        prev.frameVisible &&
        prev.veilVisible &&
        !prev.stageHidden &&
        !prev.isSlowLoading &&
        prev.pendingChapterLabel === chapterLabel
          ? prev
          : {
              ...prev,
              phase: 'turning',
              frameVisible: true,
              veilVisible: true,
              stageHidden: false,
              isSlowLoading: false,
              pendingChapterLabel: chapterLabel,
            }
      );

      // Let Chrome composite the painted iframe layer behind the opaque folio before frame 0 moves
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      if (!guard.isCurrent(token)) return;

      const stageEl = stageRef.current;
      const bookEl = bookRef.current;
      const spreadLeafEl = spreadLeafRef.current;
      const leafEl = coverLeafRef.current;
      const vellumEl = vellumLeafRef.current;

      if (reduced || !stageEl || !bookEl || !spreadLeafEl) {
        if (stageEl) {
          stageEl.getAnimations().forEach((anim) => anim.cancel());
          await play(stageEl, [{ opacity: 1 }, { opacity: 0 }], {
            feel: 'out',
            duration: 140,
            fill: 'none',
          });
        }
        if (!guard.isCurrent(token)) return;
      } else {
        // Hide Stage 1 hardcover/vellum/edges cleanly without layout writes
        if (leafEl) leafEl.style.visibility = 'hidden';
        if (vellumEl) vellumEl.style.visibility = 'hidden';
        const dropShadow = bookEl.querySelector<HTMLElement>('.bookDropShadow');
        const rightEdge = bookEl.querySelector<HTMLElement>('.bookRightPageThickness');
        const bottomEdge = bookEl.querySelector<HTMLElement>('.bookBottomPageThickness');
        if (dropShadow) dropShadow.style.opacity = '0';
        if (rightEdge) rightEdge.style.opacity = '0';
        if (bottomEdge) bottomEdge.style.opacity = '0';

        const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
        const turnNodes = primeTurnNodes(bookEl, spreadLeafEl);

        await runRafTimeline(PAGE_TURN_MS, signal, (progress) => {
          const sample = samplePageTurnReveal(progress, vw);
          applyPageTurnFrame(bookEl, spreadLeafEl, turnNodes, sample);
        });
        if (!guard.isCurrent(token)) return;
      }

      if (typeof document !== 'undefined') {
        document.documentElement.classList.add('is-overlay-locked');
        if (latestFrameTitleRef.current) {
          document.title = latestFrameTitleRef.current;
        }
      }

      setState((prev) => ({
        ...prev,
        phase: 'open',
        frameVisible: true,
        veilVisible: false,
        stageHidden: true,
        isSlowLoading: false,
        pendingChapterLabel: null,
      }));
    },
    [waitForFrameReady]
  );

  /**
   * Triggered by active user intent on the resting Overview Spread (clicking
   * "翻开完整行笺", a chapter jump pill, or pressing Enter).
   */
  const enterSubSite = useCallback(
    async (target: EnterSubSiteTarget = {}) => {
      if (phaseRef.current !== 'preview') return;
      const currentTrip = activeTripRef.current;
      if (!currentTrip) return;

      clearTimers();
      const { token, signal } = guardRef.current.next();
      const reduced = prefersReducedMotion();

      const nextHref = target.href || initialHrefRef.current;
      const chapterLabel = target.label ?? null;
      const prevParts = splitUrlPathAndHash(pendingIframeHrefRef.current || initialHrefRef.current);
      const nextParts = splitUrlPathAndHash(nextHref);
      const isDifferentDocument = !iframeMountedRef.current || prevParts.base !== nextParts.base;
      const isDifferentHashOnly =
        !isDifferentDocument && prevParts.hash !== nextParts.hash;

      if (typeof window !== 'undefined' && nextHref !== initialHrefRef.current) {
        window.history.replaceState(
          buildTripHistoryState(currentTrip.slug, nextHref, savedScrollYRef.current),
          '',
          nextHref
        );
      }

      if (isDifferentDocument) {
        frameReadyFlagRef.current = false;
        pendingIframeHrefRef.current = nextHref;
        iframeMountedRef.current = true;
        setState((prev) => ({
          ...prev,
          phase: 'turning',
          iframeSrc: nextHref,
          currentHref: nextHref,
          frameReady: false,
          pendingChapterLabel: chapterLabel,
        }));
      } else {
        if (isDifferentHashOnly) {
          pendingIframeHrefRef.current = nextHref;
          setState((prev) => ({
            ...prev,
            phase: 'turning',
            frameVisible: true,
            veilVisible: true,
            stageHidden: false,
            currentHref: nextHref,
            pendingChapterLabel: chapterLabel,
          }));
          try {
            const win = iframeRef.current?.contentWindow;
            if (win) {
              win.location.hash = nextParts.hash || '';
            }
          } catch {
            // Fallback to updating iframeSrc attribute if direct hash write is unavailable
            setState((prev) => ({ ...prev, iframeSrc: nextHref }));
          }
        } else {
          setState((prev) => ({
            ...prev,
            phase: 'turning',
            frameVisible: true,
            veilVisible: true,
            stageHidden: false,
            pendingChapterLabel: chapterLabel,
          }));
        }
      }

      await runPageTurnSequence(token, signal, reduced, chapterLabel);
    },
    [clearTimers, runPageTurnSequence]
  );

  const closeTrip = useCallback(
    async (options: { fromPopState?: boolean } = {}) => {
      const currentTrip = activeTripRef.current;
      if (!currentTrip || phaseRef.current === 'idle' || phaseRef.current === 'closing') {
        return;
      }

      const fromPhase = phaseRef.current;
      clearTimers();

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
        stageHidden: false,
        frameVisible: fromPhase === 'open',
        isSlowLoading: false,
        pendingChapterLabel: null,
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

      await waitForBookRefs(signal, 12);
      if (!guard.isCurrent(token)) return;

      const stageEl = stageRef.current;
      const bookEl = bookRef.current;
      const spreadLeafEl = spreadLeafRef.current;
      const leafEl = coverLeafRef.current;
      const vellumEl = vellumLeafRef.current;
      const innerEl = innerPageRef.current;

      if (stageEl) {
        stageEl.getAnimations().forEach((anim) => anim.cancel());
        stageEl.style.removeProperty('opacity');
      }

      // Reset Stage 2 page-turn transforms cleanly before folding book shut
      resetTurnLayers(bookEl, spreadLeafEl);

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

        leafEl.style.display = '';
        if (vellumEl) vellumEl.style.display = '';
        const cachedNodes = primeBookLayers(bookEl, leafEl, vellumEl, geo, targetRadius);

        applyOrganicBookFrame(
          bookEl,
          leafEl,
          vellumEl,
          innerEl,
          cachedNodes,
          sampleOrganicBookClose(geo, targetRadius, 0)
        );
        bookEl.style.visibility = 'visible';

        // When closing directly from resting Overview (`preview`), the spread is already visible ->
        // fold shut IMMEDIATELY on frame 0 with zero opacity blink!
        if (fromPhase !== 'preview') {
          await play(stageEl, [{ opacity: 0 }, { opacity: 1 }], {
            feel: 'out',
            duration: 120,
            fill: 'none',
          });
          if (!guard.isCurrent(token)) return;
          setState((prev) => (prev.frameVisible ? { ...prev, frameVisible: false } : prev));
        }

        const scrollContainer = innerEl?.querySelector<HTMLElement>('.bookInnerScroll');
        if (scrollContainer) {
          scrollContainer.scrollTop = 0;
        }

        await runRafTimeline(ORGANIC_CLOSE_MS, signal, (progress) => {
          const sample = sampleOrganicBookClose(geo, targetRadius, progress);
          applyOrganicBookFrame(bookEl, leafEl, vellumEl, innerEl, cachedNodes, sample);
        });
      } else if (stageEl) {
        if (leafEl) leafEl.style.display = 'none';
        if (vellumEl) vellumEl.style.display = 'none';
        if (bookEl) bookEl.style.visibility = 'visible';
        await play(
          stageEl,
          reduced
            ? [{ opacity: 1 }, { opacity: 0 }]
            : [
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: 'scale(0.96)' },
              ],
          { feel: 'exit', duration: reduced ? 140 : 220, fill: 'none' }
        );
      }

      if (!guard.isCurrent(token)) return;

      unlockDocument();
      frameReadyFlagRef.current = false;
      frameReadyResolverRef.current = null;
      iframeMountedRef.current = false;
      pendingIframeHrefRef.current = '';
      latestFrameTitleRef.current = null;
      internalNavCountRef.current = 0;

      pendingFocusRestoreRef.current = {
        el: triggerEl,
        scrollY: savedScrollY,
      };

      setState({
        phase: 'idle',
        trip: null,
        initialHref: '',
        currentHref: '',
        iframeSrc: '',
        sourceSlug: null,
        veilVisible: false,
        stageHidden: true,
        frameVisible: false,
        frameReady: false,
        isSlowLoading: false,
        pendingChapterLabel: null,
        returnedSlug: currentTrip.slug,
        initialBookLayout: null,
      });

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: savedScrollY, behavior: 'instant' as ScrollBehavior });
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
    [clearTimers, unlockDocument, waitForBookRefs]
  );

  const openTrip = useCallback(
    async (trip: PortalTrip, options: OpenTripOptions) => {
      if (trip.siteMode === 'external') {
        window.open(options.href, '_blank', 'noopener,noreferrer');
        return;
      }

      // Immediately warm document cache while deferring iframe mount until after Stage 1 settles
      prefetchTripDocument(options.href);

      pendingFocusRestoreRef.current = null;
      if (focusRestoreRafRef.current) {
        window.cancelAnimationFrame(focusRestoreRafRef.current);
        focusRestoreRafRef.current = 0;
      }

      clearTimers();

      const { token, signal } = guardRef.current.next();
      const guard = guardRef.current;
      const reduced = prefersReducedMotion();
      const mode: OpenTripMode = options.mode ?? (options.fromPopState ? 'direct' : 'overview');

      const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
      savedScrollYRef.current = scrollY;
      sourceElRef.current = options.sourceEl ?? null;
      triggerElRef.current = options.triggerEl ?? options.sourceEl ?? null;
      sourceRectRef.current = options.sourceEl ? options.sourceEl.getBoundingClientRect() : null;
      sourceRadiusRef.current = getBorderRadiusPx(options.sourceEl ?? null);
      internalNavCountRef.current = 0;
      initialHrefRef.current = options.href;
      pendingIframeHrefRef.current = options.href;
      latestFrameTitleRef.current = null;
      iframeMountedRef.current = reduced;
      frameReadyFlagRef.current = false;

      const geo = computeBookStageGeometry(sourceRectRef.current, vw, vh);
      const initialBookLayout = buildInitialBookLayout(geo, sourceRadiusRef.current, reduced);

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
        iframeSrc: reduced ? options.href : '',
        sourceSlug: options.sourceEl?.classList.contains('folioCard') ? trip.slug : null,
        veilVisible: true,
        stageHidden: false,
        frameVisible: false,
        frameReady: false,
        isSlowLoading: false,
        pendingChapterLabel: null,
        returnedSlug: null,
        initialBookLayout,
      });

      // Wait until TripTheaterOverlay commits `.theaterBook3d` & leaf refs
      await waitForBookRefs(signal, 30);
      if (!guard.isCurrent(token)) return;

      // Update document metadata immediately; defer `is-overlay-locked` until Stage 1 settles
      if (typeof document !== 'undefined') {
        document.title = `${trip.catalog.localTitle} · ${portalConfig.brand.name}`;
        setThemeColor(trip.theme.surface);
      }

      const stageEl = stageRef.current;
      const bookEl = bookRef.current;
      const spreadLeafEl = spreadLeafRef.current;
      const leafEl = coverLeafRef.current;
      const vellumEl = vellumLeafRef.current;
      const innerEl = innerPageRef.current;

      if (stageEl) {
        stageEl.getAnimations().forEach((anim) => anim.cancel());
        stageEl.style.removeProperty('opacity');
      }
      resetTurnLayers(bookEl, spreadLeafEl);

      // Stage 1: Hardcover lifts & swings smoothly into the Two-Page Editorial Overview Spread
      if (stageEl && bookEl && leafEl) {
        const startRadius = sourceRadiusRef.current;
        const cachedNodes = primeBookLayers(bookEl, leafEl, vellumEl, geo, startRadius, false);

        if (reduced) {
          mountPendingIframe();
          leafEl.style.display = 'none';
          if (vellumEl) vellumEl.style.display = 'none';
          applyOrganicBookFrame(
            bookEl,
            leafEl,
            vellumEl,
            innerEl,
            cachedNodes,
            sampleOrganicBookOpen(geo, 0, 1),
            { hideCoverWhenOpen: true, keepCenterGutter: true }
          );
          bookEl.style.visibility = 'visible';
          await play(stageEl, [{ opacity: 0 }, { opacity: 1 }], {
            feel: 'out',
            duration: 140,
            fill: 'none',
          });
        } else {
          leafEl.style.display = '';
          if (vellumEl) vellumEl.style.display = '';
          applyOrganicBookFrame(
            bookEl,
            leafEl,
            vellumEl,
            innerEl,
            cachedNodes,
            sampleOrganicBookOpen(geo, startRadius, 0),
            { keepCenterGutter: true }
          );
          bookEl.style.visibility = 'visible';

          await runRafTimeline(ORGANIC_OPEN_MS, signal, (progress) => {
            const sample = sampleOrganicBookOpen(geo, startRadius, progress);
            applyOrganicBookFrame(bookEl, leafEl, vellumEl, innerEl, cachedNodes, sample, {
              hideCoverWhenOpen: progress >= 0.995,
              keepCenterGutter: true,
            });
          });

          if (guard.isCurrent(token)) {
            applyOrganicBookFrame(
              bookEl,
              leafEl,
              vellumEl,
              innerEl,
              cachedNodes,
              sampleOrganicBookOpen(geo, startRadius, 1),
              { hideCoverWhenOpen: true, keepCenterGutter: true }
            );
          }
        }
      }

      if (!guard.isCurrent(token)) return;

      // Apply scroll-lock cleanly AFTER Stage 1 finishes (zero frame-0 reflow!)
      if (typeof document !== 'undefined') {
        document.documentElement.classList.add('is-overlay-locked');
      }

      if (mode === 'overview') {
        // Stage 1 complete -> REST in Editorial Overview Spread (NEVER auto-jump!)
        setState((prev) => ({
          ...prev,
          phase: 'preview',
          veilVisible: true,
          stageHidden: false,
          isSlowLoading: false,
        }));

        // Silently pre-warm same-origin iframe underneath AFTER Stage 1 has fully settled
        if (!reduced) {
          prewarmTimerRef.current = window.setTimeout(() => {
            prewarmTimerRef.current = null;
            if (!guard.isCurrent(token) || phaseRef.current !== 'preview') return;
            mountPendingIframe();
          }, PREWARM_SETTLE_DELAY_MS);
        }
        return;
      }

      // Direct mode (explicit chapter deep-link or browser popstate): mount & immediately turn into live sub-site
      mountPendingIframe();
      await runPageTurnSequence(token, signal, reduced, null);
    },
    [clearTimers, mountPendingIframe, runPageTurnSequence, waitForBookRefs]
  );

  // Strict same-origin bridge listener (`portal:ready`, `portal:location`, `portal:close`)
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const iframeWindow = iframeRef.current?.contentWindow ?? null;
      if (!isValidBridgeEvent(event, window.location.origin, iframeWindow)) {
        return;
      }

      const msg = event.data;
      if (msg.type === 'portal:ready') {
        if (msg.title) {
          latestFrameTitleRef.current = msg.title;
        }
        markFrameReady();
        return;
      }

      if (msg.type === 'portal:location') {
        const currentTrip = activeTripRef.current;
        if (!currentTrip) return;
        if (msg.title) {
          latestFrameTitleRef.current = msg.title;
        }
        // Only overwrite history / document title once the user is actively inside the sub-site
        if (phaseRef.current === 'open' || phaseRef.current === 'turning') {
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
        }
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
          void openTrip(matchedTrip, {
            href: fullHref,
            fromPopState: true,
            mode: 'direct',
          });
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeTrip, openTrip]);

  // Host-level Escape & Enter handler (Enter flips into sub-site from resting Overview Spread)
  useEffect(() => {
    if (state.phase === 'idle') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void closeTrip();
      } else if (
        state.phase === 'preview' &&
        event.key === 'Enter' &&
        !(event.target instanceof HTMLButtonElement) &&
        !(event.target instanceof HTMLAnchorElement)
      ) {
        event.preventDefault();
        void enterSubSite();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeTrip, enterSubSite, state.phase]);

  // Deterministic post-close focus restoration after App.tsx clears `portalContent.inert`
  useEffect(() => {
    if (state.phase !== 'idle') return;
    const pending = pendingFocusRestoreRef.current;
    if (!pending) return;
    pendingFocusRestoreRef.current = null;

    const { el, scrollY } = pending;
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: scrollY, behavior: 'instant' as ScrollBehavior });
    }
    if (!el || typeof el.focus !== 'function') return;

    let attempts = 0;
    const isElementInert = (node: HTMLElement): boolean => {
      if (node.closest('[inert]')) return true;
      let cur: HTMLElement | null = node;
      while (cur) {
        if ((cur as HTMLElement & { inert?: boolean }).inert) return true;
        cur = cur.parentElement;
      }
      return false;
    };

    const tryFocus = () => {
      focusRestoreRafRef.current = 0;
      if (phaseRef.current !== 'idle' || !el.isConnected) return;
      if (!isElementInert(el)) {
        el.focus({ preventScroll: true });
        if (document.activeElement === el) return;
      }
      attempts += 1;
      if (attempts < 10) {
        focusRestoreRafRef.current = window.requestAnimationFrame(tryFocus);
      }
    };

    focusRestoreRafRef.current = window.requestAnimationFrame(tryFocus);
    return () => {
      if (focusRestoreRafRef.current) {
        window.cancelAnimationFrame(focusRestoreRafRef.current);
        focusRestoreRafRef.current = 0;
      }
    };
  }, [state.phase]);

  useEffect(() => {
    return () => {
      guardRef.current.cancel();
      clearTimers();
      if (focusRestoreRafRef.current) {
        window.cancelAnimationFrame(focusRestoreRafRef.current);
      }
      if (returnPulseTimerRef.current !== null) {
        window.clearTimeout(returnPulseTimerRef.current);
      }
      unlockDocument();
    };
  }, [clearTimers, unlockDocument]);

  return {
    state,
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
  };
}
