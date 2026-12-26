export type ShelfPoseOptions = {
  isCompact: boolean;
  cardWidth: number;
  stageWidth: number;
};

export type ShelfCardPose = {
  tx: number;
  ty: number;
  tz: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
  opacity: number;
  brightness: number;
  dim: number;
  zIndex: number;
  visible: boolean;
};

export type CardHoverPhysicsOptions = {
  maxTiltX?: number;
  maxTiltY?: number;
  maxParallaxX?: number;
  maxParallaxY?: number;
  maxShadowX?: number;
  maxShadowY?: number;
  hoverLiftY?: number;
  hoverLiftZ?: number;
};

export type CardHoverPose = {
  tiltX: number;
  tiltY: number;
  liftY: number;
  liftZ: number;
  glintX: number;
  glintY: number;
  foilX: number;
  foilTiltDeg: number;
  parallaxX: number;
  parallaxY: number;
  shadowX: number;
  shadowY: number;
};

export type StageDragAxis = 'undecided' | 'horizontal' | 'vertical';

export const STAGE_COMPACT_MAX_VISIBLE = 1.75;
export const STAGE_DESKTOP_MAX_VISIBLE = 2.85;
export const STAGE_FLICK_VELOCITY_THRESHOLD = 0.55;
export const STAGE_MOUSE_DRAG_THRESHOLD_PX = 12;
export const STAGE_TOUCH_DRAG_THRESHOLD_PX = 8;

export const REST_CARD_HOVER_POSE: Readonly<CardHoverPose> = Object.freeze({
  tiltX: 0,
  tiltY: 0,
  liftY: 0,
  liftZ: 0,
  glintX: 50,
  glintY: 32,
  foilX: 0,
  foilTiltDeg: 0,
  parallaxX: 0,
  parallaxY: 0,
  shadowX: 0,
  shadowY: 0,
});

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampRange(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value;
}

/**
 * Applies smooth asymptotic elastic resistance when dragging or trackpad-swiping
 * past the first or last volume on the 3D collector's stage.
 */
export function applyRubberBand(
  value: number,
  min: number,
  max: number,
  resistance = 0.28
): number {
  if (min > max) return normalizeZero(min);
  const clampedResistance = Math.max(0, resistance);

  if (value < min) {
    const overshoot = min - value;
    const damped = (overshoot * clampedResistance) / (1 + overshoot * 0.35);
    return normalizeZero(min - damped);
  }

  if (value > max) {
    const overshoot = value - max;
    const damped = (overshoot * clampedResistance) / (1 + overshoot * 0.35);
    return normalizeZero(max + damped);
  }

  return normalizeZero(value);
}

/**
 * Resolves the target integer volume index after releasing a pointer drag or
 * settling a continuous horizontal trackpad gesture.
 *
 * - Slow drags (`|velocity| < 0.55` cards/s) settle to the nearest volume.
 * - Quick flicks (`|velocity| >= 0.55` cards/s) reliably advance at least one
 *   volume in the flick direction, while fast multi-book flicks coast further.
 * - Reversal flicks (dragged one way, then flicked back) honor the reversal
 *   without snapping across extra books.
 */
export function resolveStageSnap(
  currentPos: number,
  startPos: number,
  velocity: number,
  maxIndex: number
): number {
  const upper = Math.max(0, Math.floor(Number.isFinite(maxIndex) ? maxIndex : 0));
  if (upper === 0) return 0;

  const safeCurrent = Number.isFinite(currentPos) ? currentPos : 0;
  const safeStart = Number.isFinite(startPos) ? startPos : safeCurrent;
  const safeVel = Number.isFinite(velocity) ? velocity : 0;

  const projected = safeCurrent + safeVel * 0.18;
  const roundedProjected = Math.round(projected);
  let target = roundedProjected;

  if (Math.abs(safeVel) >= STAGE_FLICK_VELOCITY_THRESHOLD) {
    const dir = safeVel > 0 ? 1 : -1;
    const startNearest = Math.round(safeStart);
    const displacement = safeCurrent - safeStart;

    if (displacement * dir >= -0.2) {
      const minStep = startNearest + dir;
      target =
        dir > 0
          ? Math.max(roundedProjected, minStep)
          : Math.min(roundedProjected, minStep);
    } else {
      const stepFromCurrent = dir > 0 ? Math.ceil(safeCurrent) : Math.floor(safeCurrent);
      target =
        dir > 0
          ? Math.max(roundedProjected, stepFromCurrent)
          : Math.min(roundedProjected, stepFromCurrent);
    }
  }

  return normalizeZero(clampRange(target, 0, upper));
}

/**
 * Computes continuous 3D arc-depth collector's shelf pose for a book at signed
 * distance `delta = index - visualPosition` from the active spotlight slot.
 *
 * On compact viewports (`isCompact: true`), flanking books turn steeper (~±30deg),
 * step slightly further outward, and dim more cleanly so only the woven linen spine
 * and cover rim frame the hero book without sliced cover typography distracting focus.
 */
export function sampleShelfCardPose(
  delta: number,
  options: ShelfPoseOptions
): ShelfCardPose {
  const { isCompact, cardWidth, stageWidth } = options;
  const absD = Math.abs(delta);
  const sign = delta === 0 ? 0 : delta > 0 ? 1 : -1;
  const maxVisible = isCompact ? STAGE_COMPACT_MAX_VISIBLE : STAGE_DESKTOP_MAX_VISIBLE;
  const visible = absD <= maxVisible;

  const baseStep = isCompact
    ? Math.min(cardWidth * 0.88, stageWidth * 0.7)
    : Math.min(cardWidth * 0.96, Math.max(220, stageWidth * 0.255));
  const arcCompression = isCompact ? 0.13 : 0.115;
  const effectiveDelta =
    sign * (absD - arcCompression * Math.min(absD, 2.4) * Math.max(0, absD - 0.55));
  const tx = normalizeZero(delta === 0 ? 0 : effectiveDelta * baseStep);

  const ty = normalizeZero(Math.pow(Math.min(absD, 2.6), 1.45) * (isCompact ? 16 : 13));
  const tz = normalizeZero(-Math.min(absD, 2.8) * (isCompact ? 145 : 148));

  const maxTurn = isCompact ? 30 : 25;
  const rotateY = normalizeZero(
    delta === 0 ? 0 : clampRange(-delta * maxTurn, isCompact ? -46 : -44, isCompact ? 46 : 44)
  );
  const rotateZ = normalizeZero(
    delta === 0 ? 0 : clampRange(delta * (isCompact ? 2.2 : 0.85), -5.5, 5.5)
  );
  const scale = clampRange(1 - absD * (isCompact ? 0.16 : 0.13), isCompact ? 0.64 : 0.68, 1);

  const dim = clampRange(absD * (isCompact ? 0.28 : 0.13), 0, isCompact ? 0.48 : 0.34);
  const brightness = Number((1 - dim).toFixed(4));

  const opacity = !visible
    ? 0
    : absD <= 1
      ? 1 - absD * (isCompact ? 0.24 : 0.1)
      : clamp01((maxVisible - absD) / (maxVisible - 1)) * (isCompact ? 0.76 : 0.9);

  const zIndex = Math.max(1, Math.round(100 - absD * 22));

  return {
    tx,
    ty,
    tz,
    rotateY,
    rotateZ,
    scale,
    opacity,
    brightness,
    dim,
    zIndex,
    visible,
  };
}

/**
 * Classifies pointer movement on the 3D collector's stage so tiny mouse click
 * jitter never steals clicks via horizontal drag capture, while deliberate
 * horizontal drags and touch swipes stay crisp and vertical page scroll yields.
 */
export function shouldStartStageDrag(
  dx: number,
  dy: number,
  pointerType: string
): StageDragAxis {
  const safeDx = Number.isFinite(dx) ? dx : 0;
  const safeDy = Number.isFinite(dy) ? dy : 0;
  const isMouse = pointerType === 'mouse';
  const threshold = isMouse ? STAGE_MOUSE_DRAG_THRESHOLD_PX : STAGE_TOUCH_DRAG_THRESHOLD_PX;

  if (Math.hypot(safeDx, safeDy) < threshold) {
    return 'undecided';
  }

  const absX = Math.abs(safeDx);
  const absY = Math.abs(safeDy);
  if (isMouse) {
    return absX > absY * 1.25 ? 'horizontal' : 'vertical';
  }

  return absY > absX * 1.15 ? 'vertical' : 'horizontal';
}

/**
 * Computes tactile 3D perspective tilt, counter-parallax artwork offset,
 * directional specular foil glint, and grounded elevation shadow response
 * from normalized card pointer coordinates `nx, ny` in `[-0.5, 0.5]`.
 */
export function sampleCardHoverPose(
  nx: number,
  ny: number,
  options: CardHoverPhysicsOptions = {}
): CardHoverPose {
  const clampedX = Number.isFinite(nx) ? clampRange(nx, -0.5, 0.5) : 0;
  const clampedY = Number.isFinite(ny) ? clampRange(ny, -0.5, 0.5) : 0;

  const maxTiltX = options.maxTiltX ?? 5.4;
  const maxTiltY = options.maxTiltY ?? 6.4;
  const maxParallaxX = options.maxParallaxX ?? 6.5;
  const maxParallaxY = options.maxParallaxY ?? 4.5;
  const maxShadowX = options.maxShadowX ?? 11;
  const maxShadowY = options.maxShadowY ?? 8;
  const hoverLiftY = options.hoverLiftY ?? -3;
  const hoverLiftZ = options.hoverLiftZ ?? 14;

  const tiltX = normalizeZero(-clampedY * 2 * maxTiltX);
  const tiltY = normalizeZero(clampedX * 2 * maxTiltY);
  const glintX = clampRange((clampedX + 0.5) * 100, 0, 100);
  const glintY = clampRange((clampedY + 0.5) * 100, 0, 100);
  const foilX = normalizeZero(clampedX * 72);
  const foilTiltDeg = normalizeZero(clampedX * 8 - clampedY * 4);
  const parallaxX = normalizeZero(-clampedX * 2 * maxParallaxX);
  const parallaxY = normalizeZero(-clampedY * 2 * maxParallaxY);
  const shadowX = normalizeZero(-clampedX * 2 * maxShadowX);
  const shadowY = normalizeZero(-clampedY * 2 * maxShadowY);

  return {
    tiltX,
    tiltY,
    liftY: normalizeZero(hoverLiftY),
    liftZ: normalizeZero(hoverLiftZ),
    glintX,
    glintY,
    foilX,
    foilTiltDeg,
    parallaxX,
    parallaxY,
    shadowX,
    shadowY,
  };
}

/**
 * Advances a folio card hover pose with frame-rate-independent exponential
 * damping so 60Hz, 120Hz ProMotion, and 144Hz displays share identical feel.
 */
export function stepCardHoverPose(
  current: CardHoverPose,
  target: CardHoverPose,
  dtSec: number,
  isSettling: boolean
): { pose: CardHoverPose; settled: boolean } {
  const safeDt = Number.isFinite(dtSec) ? clampRange(dtSec, 0.002, 0.05) : 0.016;
  const speed = isSettling ? 10.5 : 16.5;
  const alpha = 1 - Math.exp(-speed * safeDt);

  const lerp = (a: number, b: number) => a + (b - a) * alpha;

  const next: CardHoverPose = {
    tiltX: normalizeZero(lerp(current.tiltX, target.tiltX)),
    tiltY: normalizeZero(lerp(current.tiltY, target.tiltY)),
    liftY: normalizeZero(lerp(current.liftY, target.liftY)),
    liftZ: normalizeZero(lerp(current.liftZ, target.liftZ)),
    glintX: lerp(current.glintX, target.glintX),
    glintY: lerp(current.glintY, target.glintY),
    foilX: normalizeZero(lerp(current.foilX, target.foilX)),
    foilTiltDeg: normalizeZero(lerp(current.foilTiltDeg, target.foilTiltDeg)),
    parallaxX: normalizeZero(lerp(current.parallaxX, target.parallaxX)),
    parallaxY: normalizeZero(lerp(current.parallaxY, target.parallaxY)),
    shadowX: normalizeZero(lerp(current.shadowX, target.shadowX)),
    shadowY: normalizeZero(lerp(current.shadowY, target.shadowY)),
  };

  const settled =
    Math.abs(target.tiltX - next.tiltX) < 0.03 &&
    Math.abs(target.tiltY - next.tiltY) < 0.03 &&
    Math.abs(target.liftY - next.liftY) < 0.04 &&
    Math.abs(target.liftZ - next.liftZ) < 0.08 &&
    Math.abs(target.glintX - next.glintX) < 0.12 &&
    Math.abs(target.glintY - next.glintY) < 0.12 &&
    Math.abs(target.foilX - next.foilX) < 0.1 &&
    Math.abs(target.parallaxX - next.parallaxX) < 0.05 &&
    Math.abs(target.parallaxY - next.parallaxY) < 0.05 &&
    Math.abs(target.shadowX - next.shadowX) < 0.08 &&
    Math.abs(target.shadowY - next.shadowY) < 0.08;

  if (settled) {
    return {
      pose: { ...target },
      settled: true,
    };
  }

  return {
    pose: next,
    settled: false,
  };
}
