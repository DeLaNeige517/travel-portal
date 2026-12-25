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

export const STAGE_COMPACT_MAX_VISIBLE = 1.75;
export const STAGE_DESKTOP_MAX_VISIBLE = 2.85;
export const STAGE_FLICK_VELOCITY_THRESHOLD = 0.55;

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
