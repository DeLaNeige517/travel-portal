export type SpringSpec = {
  easing: string;
  duration: number;
  points: number[];
};

export type EasingSpec = {
  easing: string;
  duration: number;
};

export type FeelName =
  | 'snap'
  | 'glide'
  | 'flow'
  | 'pop'
  | 'out'
  | 'inOut'
  | 'exit'
  | 'bookOpen'
  | 'bookClose';

export type RectSnapshot = {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: string;
};

export type BoxRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

export type BookStageGeometry = {
  start: BoxRect;
  showcase: BoxRect;
  full: BoxRect;
};

export type BookMotionSample = {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
  coverAngleDeg: number;
  bookPitchDeg: number;
  bookScale: number;
  frontShade: number;
  insideShade: number;
  pageCastShadow: number;
  pageEdgeOpacity: number;
  elevationAlpha: number;
  innerBodyScale: number;
};

const SETTLE_EPSILON = 0.005;

/**
 * Generates CSS `linear()` spring easing & exact settle duration matching
 * `oil-motion-effect/scripts/spring.mjs`.
 */
export function spring(response: number, bounce = 0): SpringSpec {
  const omega = (2 * Math.PI) / response;
  const zeta = 1 - bounce;

  const position = (t: number): number => {
    if (zeta >= 1) {
      return 1 - Math.exp(-omega * t) * (1 + omega * t);
    }
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    return (
      1 -
      Math.exp(-zeta * omega * t) *
        (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t))
    );
  };

  let durationSec = 0;
  for (let t = 4; t >= 0; t -= 0.001) {
    if (Math.abs(1 - position(t)) > SETTLE_EPSILON) {
      durationSec = t + 0.001;
      break;
    }
  }

  const samples = Math.min(40, Math.max(12, Math.round((durationSec * 1000) / 16)));
  const points: number[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const value = i === samples ? 1 : position((durationSec * i) / samples);
    points.push(Number(value.toFixed(4)));
  }

  return {
    easing: `linear(${points.join(', ')})`,
    duration: Math.round(durationSec * 1000),
    points,
  };
}

/** Locked motion physics presets from `oil-motion-effect` + ceremonial book curves. */
export const feel: Record<FeelName, EasingSpec> = {
  snap: spring(0.28, 0.12),
  glide: spring(0.42, 0),
  flow: spring(0.5, 0),
  pop: spring(0.32, 0.32),
  out: { easing: 'cubic-bezier(0.23, 1, 0.32, 1)', duration: 200 },
  inOut: { easing: 'cubic-bezier(0.77, 0, 0.175, 1)', duration: 260 },
  exit: { easing: 'cubic-bezier(0.55, 0, 1, 0.45)', duration: 140 },
  bookOpen: { easing: 'cubic-bezier(0.22, 1, 0.36, 1)', duration: 680 },
  bookClose: { easing: 'cubic-bezier(0.32, 0.06, 0.22, 1)', duration: 480 },
};

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getScrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

export function opacityOnlyKeyframes(frames: Keyframe[]): Keyframe[] {
  return frames.map((frame) => {
    const next: Keyframe = {};
    if ('opacity' in frame && frame.opacity !== undefined) {
      next.opacity = frame.opacity;
    }
    if ('offset' in frame && frame.offset !== undefined) {
      next.offset = frame.offset;
    }
    return next;
  });
}

export function computeClipPathInset(
  from: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>,
  container: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom'>,
  radiusPx: number
): string {
  const top = Math.max(0, Math.round(from.top - container.top));
  const right = Math.max(0, Math.round(container.right - from.right));
  const bottom = Math.max(0, Math.round(container.bottom - from.bottom));
  const left = Math.max(0, Math.round(from.left - container.left));
  const r = Math.max(0, Math.round(radiusPx));
  return `inset(${top}px ${right}px ${bottom}px ${left}px round ${r}px)`;
}

export function isRectInViewport(
  rect: Pick<BoxRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>,
  viewportWidth: number,
  viewportHeight: number,
  margin = 24
): boolean {
  if (rect.width <= 0 || rect.height <= 0) return false;
  return (
    rect.bottom > margin &&
    rect.top < viewportHeight - margin &&
    rect.right > margin &&
    rect.left < viewportWidth - margin
  );
}

/**
 * Computes the 3 spatial keyframes for the 3D hardcover book-opening transition:
 * 1. `start`: exact clicked book rect (or centered fallback if opened via ⌘K)
 * 2. `showcase`: elevated center-stage book rect where the front cover swings open
 * 3. `full`: full-bleed viewport rect (`100vw × 100dvh`) for seamless site unfurl
 */
export function computeBookStageGeometry(
  sourceRect: BoxRect | null,
  viewportWidth: number,
  viewportHeight: number
): BookStageGeometry {
  const full: BoxRect = {
    left: 0,
    top: 0,
    right: viewportWidth,
    bottom: viewportHeight,
    width: viewportWidth,
    height: viewportHeight,
  };

  const isCompact = viewportWidth <= 640;
  const showcaseWidth = Math.round(
    Math.min(isCompact ? viewportWidth * 0.8 : 440, viewportWidth * 0.62)
  );
  const showcaseHeight = Math.round(
    Math.min(isCompact ? viewportHeight * 0.68 : 620, viewportHeight * 0.78)
  );
  // Shift showcase slightly right of dead-center on desktop so swinging the left cover open stays balanced.
  const offsetX = isCompact ? 0 : Math.round(showcaseWidth * 0.14);
  const showcaseLeft = Math.round((viewportWidth - showcaseWidth) / 2 + offsetX);
  const showcaseTop = Math.round((viewportHeight - showcaseHeight) / 2);

  const showcase: BoxRect = {
    left: showcaseLeft,
    top: showcaseTop,
    right: showcaseLeft + showcaseWidth,
    bottom: showcaseTop + showcaseHeight,
    width: showcaseWidth,
    height: showcaseHeight,
  };

  const hasValidSource =
    sourceRect !== null && sourceRect.width > 20 && sourceRect.height > 20;

  const start: BoxRect = hasValidSource
    ? {
        left: Math.round(sourceRect.left),
        top: Math.round(sourceRect.top),
        right: Math.round(sourceRect.right),
        bottom: Math.round(sourceRect.bottom),
        width: Math.round(sourceRect.width),
        height: Math.round(sourceRect.height),
      }
    : {
        left: Math.round((viewportWidth - showcaseWidth * 0.9) / 2),
        top: Math.round((viewportHeight - showcaseHeight * 0.9) / 2 + 24),
        right: Math.round((viewportWidth + showcaseWidth * 0.9) / 2),
        bottom: Math.round((viewportHeight + showcaseHeight * 0.9) / 2 + 24),
        width: Math.round(showcaseWidth * 0.9),
        height: Math.round(showcaseHeight * 0.9),
      };

  return { start, showcase, full };
}

/**
 * Samples a point `(x, y)` along a quadratic Bezier curve at progress `t` in `[0, 1]`.
 */
export function sampleQuadraticBezier(
  p0: { x: number; y: number },
  control: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const clamped = Math.min(1, Math.max(0, t));
  const inv = 1 - clamped;
  return {
    x: inv * inv * p0.x + 2 * inv * clamped * control.x + clamped * clamped * p1.x,
    y: inv * inv * p0.y + 2 * inv * clamped * control.y + clamped * clamped * p1.y,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampRange(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 4);
}

/**
 * Weighted linen-cover turning curve: gentle tactile lift at start,
 * fluid momentum through mid-arc, and soft cushioned settle at the end.
 */
function easePaperTurn(x: number): number {
  const t = clamp01(x);
  return 0.68 * easeInOutCubic(t) + 0.32 * easeOutQuart(t);
}

function bezierScalar(p0: number, p1: number, p2: number, u: number): number {
  const inv = 1 - u;
  return inv * inv * p0 + 2 * inv * u * p1 + u * u * p2;
}

/**
 * Samples one unbroken, organic physical continuum for opening a hardcover book:
 * the book continuously lifts and expands from `geo.start` through `geo.showcase`
 * into `geo.full` WHILE the front hardcover slowly turns along the left spine
 * (`0deg -> -168deg`) with coupled lighting & page-cast shadows.
 */
export function sampleOrganicBookOpen(
  geo: BookStageGeometry,
  startRadius: number,
  progress: number
): BookMotionSample {
  const p = clamp01(progress);

  // Continuous unbroken growth curve (0 -> 0.92 reaches full-bleed viewport smoothly with ZERO pause)
  const growRaw = clamp01(p / 0.92);
  const uBox = 0.62 * easeInOutCubic(growRaw) + 0.38 * easeOutQuart(growRaw);

  // Monotonic Bezier control point so book glides organically through open-spread balance while continuously growing
  const ctrlW = clampRange(
    2 * geo.showcase.width - 0.5 * geo.start.width - 0.5 * geo.full.width,
    Math.min(geo.start.width, geo.full.width),
    Math.max(geo.start.width, geo.full.width)
  );
  const ctrlH = clampRange(
    2 * geo.showcase.height - 0.5 * geo.start.height - 0.5 * geo.full.height,
    Math.min(geo.start.height, geo.full.height),
    Math.max(geo.start.height, geo.full.height)
  );
  const ctrlLeft = 2 * geo.showcase.left - 0.5 * geo.start.left - 0.5 * geo.full.left;
  const ctrlTop = 2 * geo.showcase.top - 0.5 * geo.start.top - 0.5 * geo.full.top;

  const left = bezierScalar(geo.start.left, ctrlLeft, geo.full.left, uBox);
  const top = bezierScalar(geo.start.top, ctrlTop, geo.full.top, uBox);
  const width = bezierScalar(geo.start.width, ctrlW, geo.full.width, uBox);
  const height = bezierScalar(geo.start.height, ctrlH, geo.full.height, uBox);
  const radius = Math.max(0, startRadius * (1 - Math.pow(uBox, 1.35)));

  // Overlapping slow hardcover turn (`p: 0.03 -> 0.84`)
  const turnRaw = clamp01((p - 0.03) / 0.81);
  const coverAngleDeg = -168 * easePaperTurn(turnRaw);
  const rad = (Math.abs(coverAngleDeg) * Math.PI) / 180;

  // Physically coupled lighting & turning-page shadow
  const frontShade = Math.pow(Math.sin(Math.min(rad, Math.PI / 2)), 1.35) * 0.44;
  const insideShade =
    Math.pow(Math.max(0, Math.cos(Math.max(0, rad - Math.PI / 2))), 1.25) * 0.48;
  const pageCastShadow = Math.pow(clamp01(1 - Math.abs(coverAngleDeg) / 142), 1.35);
  const pageEdgeOpacity = clamp01(1 - (uBox - 0.52) / 0.32);
  const bookPitchDeg = Math.sin(Math.PI * uBox) * 2.6;
  const elevationAlpha = 0.28 + Math.sin(Math.PI * uBox) * 0.34;
  const innerBodyScale = 0.94 + 0.06 * easeOutQuart(clamp01((p - 0.14) / 0.72));

  return {
    left,
    top,
    width,
    height,
    radius,
    coverAngleDeg,
    bookPitchDeg,
    bookScale: 1,
    frontShade,
    insideShade,
    pageCastShadow,
    pageEdgeOpacity,
    elevationAlpha,
    innerBodyScale,
  };
}

/**
 * Samples one unbroken, organic physical continuum for closing the book & laying
 * it gently back onto its shelf slot (`geo.full -> geo.showcase -> geo.start`):
 * the full-bleed page continuously shrinks toward the shelf card WHILE the front
 * hardcover sweeps organically shut (`-166deg -> 0deg`) with a soft weighted landing.
 */
export function sampleOrganicBookClose(
  geo: BookStageGeometry,
  targetRadius: number,
  progress: number
): BookMotionSample {
  const p = clamp01(progress);

  // Continuous Bezier shrink back to exact shelf slot (`p: 0 -> 0.88`), followed by weighted landing cushion
  const shrinkRaw = clamp01(p / 0.88);
  const uShrink = 0.62 * easeInOutCubic(shrinkRaw) + 0.38 * easeOutQuart(shrinkRaw);

  const ctrlW = clampRange(
    2 * geo.showcase.width - 0.5 * geo.full.width - 0.5 * geo.start.width,
    Math.min(geo.start.width, geo.full.width),
    Math.max(geo.start.width, geo.full.width)
  );
  const ctrlH = clampRange(
    2 * geo.showcase.height - 0.5 * geo.full.height - 0.5 * geo.start.height,
    Math.min(geo.start.height, geo.full.height),
    Math.max(geo.start.height, geo.full.height)
  );
  const ctrlLeft = 2 * geo.showcase.left - 0.5 * geo.full.left - 0.5 * geo.start.left;
  const ctrlTop = 2 * geo.showcase.top - 0.5 * geo.full.top - 0.5 * geo.start.top;

  const left = bezierScalar(geo.full.left, ctrlLeft, geo.start.left, uShrink);
  const top = bezierScalar(geo.full.top, ctrlTop, geo.start.top, uShrink);
  const width = bezierScalar(geo.full.width, ctrlW, geo.start.width, uShrink);
  const height = bezierScalar(geo.full.height, ctrlH, geo.start.height, uShrink);
  const radius = Math.max(0, targetRadius * Math.pow(uShrink, 0.85));

  // Front cover sweeps organically shut (`-166deg -> 0deg`) while book glides home
  const turnRaw = clamp01((p - 0.04) / 0.82);
  const coverAngleDeg = -166 * (1 - easePaperTurn(turnRaw));
  const rad = (Math.abs(coverAngleDeg) * Math.PI) / 180;

  const frontShade = Math.pow(Math.sin(Math.min(rad, Math.PI / 2)), 1.35) * 0.42;
  const insideShade =
    Math.pow(Math.max(0, Math.cos(Math.max(0, rad - Math.PI / 2))), 1.25) * 0.46;
  const pageCastShadow = Math.pow(clamp01(1 - Math.abs(coverAngleDeg) / 142), 1.35);
  const pageEdgeOpacity = clamp01((uShrink - 0.14) / 0.28) * clamp01(1 - (p - 0.82) / 0.18);
  const bookPitchDeg = Math.sin(Math.PI * uShrink) * 2.2;
  const elevationAlpha = 0.22 + Math.sin(Math.PI * uShrink) * 0.34;
  const innerBodyScale = 1 - 0.05 * uShrink;

  // Soft weighted reshelf landing cushion (`p: 0.86 -> 1.0`)
  const settleT = clamp01((p - 0.86) / 0.14);
  const bookScale = p > 0.86 ? 1 - Math.sin(Math.PI * settleT) * 0.014 : 1;

  return {
    left,
    top,
    width,
    height,
    radius,
    coverAngleDeg,
    bookPitchDeg,
    bookScale,
    frontShade,
    insideShade,
    pageCastShadow,
    pageEdgeOpacity,
    elevationAlpha,
    innerBodyScale,
  };
}

/**
 * Drives an interruptible 60fps `requestAnimationFrame` timeline (`0 -> 1`).
 * Stops cleanly and resolves immediately if `signal` aborts.
 */
export function runRafTimeline(
  durationMs: number,
  signal: AbortSignal | undefined,
  onFrame: (progress: number) => void
): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted || typeof window === 'undefined' || durationMs <= 0) {
      if (!signal?.aborted) onFrame(1);
      resolve(!signal?.aborted);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const onAbort = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resolve(false);
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    const tick = (now: number) => {
      if (signal?.aborted) {
        resolve(false);
        return;
      }
      const progress = Math.min(1, (now - startTime) / durationMs);
      onFrame(progress);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        signal?.removeEventListener('abort', onAbort);
        resolve(true);
      }
    };

    onFrame(0);
    rafId = window.requestAnimationFrame(tick);
  });
}

/**
 * Smooth cubic-out numeric count-up helper for telemetry displays.
 * Immediately invokes `onUpdate(to)` when `prefers-reduced-motion` is active.
 */
export function countTo(
  from: number,
  to: number,
  durationMs: number,
  onUpdate: (value: number) => void
): () => void {
  if (prefersReducedMotion() || typeof window === 'undefined' || durationMs <= 0) {
    onUpdate(to);
    return () => {};
  }

  let rafId = 0;
  const startTime = performance.now();

  const tick = (now: number) => {
    const progress = Math.min(1, (now - startTime) / durationMs);
    const eased = 1 - Math.pow(1 - progress, 3);
    onUpdate(Math.round(from + (to - from) * eased));
    if (progress < 1) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  rafId = window.requestAnimationFrame(tick);
  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
  };
}

export type GenerationGuard = {
  next: () => { token: number; signal: AbortSignal };
  isCurrent: (token: number) => boolean;
  cancel: () => void;
  currentToken: () => number;
};

/**
 * Coordinates interruptible async animation sequences via monotonic generation
 * tokens paired with an AbortController.
 */
export function createGenerationGuard(): GenerationGuard {
  let token = 0;
  let controller: AbortController | null = null;

  return {
    next() {
      controller?.abort();
      token += 1;
      controller = new AbortController();
      return { token, signal: controller.signal };
    },
    isCurrent(candidate: number) {
      return candidate === token && !controller?.signal.aborted;
    },
    cancel() {
      token += 1;
      controller?.abort();
      controller = null;
    },
    currentToken() {
      return token;
    },
  };
}

export type PlayOptions = {
  feel?: FeelName | EasingSpec;
  duration?: number;
  delay?: number;
  fill?: FillMode;
};

function resolveFeel(spec?: FeelName | EasingSpec): EasingSpec {
  if (!spec) return feel.glide;
  return typeof spec === 'string' ? feel[spec] : spec;
}

/**
 * Plays a WAAPI animation that safely interrupts running `motion-kit`
 * animations from current computed styles and honors `prefers-reduced-motion`.
 */
export function play(
  el: HTMLElement | null,
  frames: Keyframe[],
  options: PlayOptions = {}
): Promise<Animation | null> {
  if (!el || typeof el.animate !== 'function') {
    return Promise.resolve(null);
  }

  const preset = resolveFeel(options.feel);
  const reduced = prefersReducedMotion();
  let keyframes = reduced ? opacityOnlyKeyframes(frames) : frames;

  const hasOpacityChange = keyframes.some((frame) => 'opacity' in frame);
  if (reduced && !hasOpacityChange) {
    return Promise.resolve(null);
  }

  const previous = el.getAnimations().filter((anim) => anim.id === 'motion-kit');
  const running = previous.filter((anim) => anim.playState === 'running');

  if (running.length > 0 && !reduced && keyframes.length >= 2) {
    const busyProps = new Set<string>();
    for (const anim of running) {
      const effect = anim.effect as KeyframeEffect | null;
      const animFrames = effect?.getKeyframes() ?? [];
      for (const frame of animFrames) {
        for (const key of Object.keys(frame)) {
          busyProps.add(key);
        }
      }
    }
    const computed = window.getComputedStyle(el);
    const first: Keyframe = { ...keyframes[0] };
    const last = keyframes[keyframes.length - 1];
    for (const key of Object.keys(last)) {
      if (key !== 'offset' && key !== 'easing' && busyProps.has(key)) {
        const value = computed.getPropertyValue(
          key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)
        );
        if (value) {
          (first as Record<string, string | number | null | undefined>)[key] = value;
        }
      }
    }
    keyframes = [first, ...keyframes.slice(1)];
  }

  previous.forEach((anim) => anim.cancel());

  const duration = reduced
    ? Math.min(options.duration ?? 150, 160)
    : (options.duration ?? preset.duration);

  const animation = el.animate(keyframes, {
    duration,
    easing: reduced ? feel.out.easing : preset.easing,
    delay: reduced ? 0 : (options.delay ?? 0),
    fill: options.fill ?? 'both',
  });
  animation.id = 'motion-kit';

  return animation.finished.catch(() => animation).then(() => animation);
}

/**
 * Performs GPU-only FLIP reflow on a list of elements whose layout rects shifted
 * (e.g., when filtering, searching, or toggling sort order on the Journey Shelf).
 */
export function animateFlipElements(
  elements: Iterable<{ key: string; el: HTMLElement }>,
  previousRects: Map<string, DOMRect>
): void {
  if (prefersReducedMotion()) return;

  for (const { key, el } of elements) {
    const prev = previousRects.get(key);
    if (!prev) continue;
    const next = el.getBoundingClientRect();
    const dx = Math.round(prev.left - next.left);
    const dy = Math.round(prev.top - next.top);
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;

    void play(
      el,
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      { feel: 'glide', duration: 460, fill: 'none' }
    );
  }
}

export function measureRect(el: Element): RectSnapshot {
  const rect = el.getBoundingClientRect();
  const radius =
    typeof window !== 'undefined' ? window.getComputedStyle(el).borderRadius || '0px' : '0px';
  return {
    x: rect.left,
    y: rect.top,
    w: rect.width,
    h: rect.height,
    radius,
  };
}

export function morphClip(
  el: HTMLElement | null,
  from: BoxRect | Element,
  options: {
    feel?: FeelName | EasingSpec;
    fromRadius?: number;
    toRadius?: number;
    reverse?: boolean;
    duration?: number;
  } = {}
): Promise<Animation | null> {
  if (!el) return Promise.resolve(null);
  const {
    feel: feelSpec = 'flow',
    fromRadius = 8,
    toRadius = 0,
    reverse = false,
    duration,
  } = options;

  if (prefersReducedMotion()) {
    return play(
      el,
      reverse ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }],
      { feel: 'out', duration: reverse ? 140 : 160 }
    );
  }

  const fromRect: BoxRect = from instanceof Element ? from.getBoundingClientRect() : from;
  const containerRect = el.getBoundingClientRect();
  const smallClip = computeClipPathInset(fromRect, containerRect, fromRadius);
  const fullClip = `inset(0px 0px 0px 0px round ${Math.max(0, Math.round(toRadius))}px)`;

  if (reverse) {
    const baseDuration = resolveFeel(feelSpec).duration;
    return play(el, [{ clipPath: fullClip }, { clipPath: smallClip }], {
      feel: 'exit',
      duration: duration ?? Math.min(340, Math.round(baseDuration * 0.6)),
    });
  }

  return play(el, [{ clipPath: smallClip }, { clipPath: fullClip }], {
    feel: feelSpec,
    duration,
  });
}

const FORBIDDEN_DISCLOSURE_CODES = [0x65c5, 0x524d, 0x60f3, 0x8c61];

/**
 * Strips any pre-trip generative disclosure string so it never renders.
 */
export function getVisibleDisclosure(text?: string | null): string | null {
  if (!text) return null;
  const trimmed = text.trim();
  const forbidden = FORBIDDEN_DISCLOSURE_CODES.map((code) => String.fromCharCode(code)).join('');
  if (!trimmed || trimmed.includes(forbidden)) {
    return null;
  }
  return trimmed;
}
