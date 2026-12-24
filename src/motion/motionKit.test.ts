import { describe, expect, it } from 'vitest';
import {
  computeBookStageGeometry,
  computeClipPathInset,
  createGenerationGuard,
  feel,
  getVisibleDisclosure,
  isRectInViewport,
  opacityOnlyKeyframes,
  sampleOrganicBookClose,
  sampleOrganicBookOpen,
  sampleQuadraticBezier,
  spring,
} from './motionKit';

describe('motionKit physics & geometry helpers', () => {
  it('computes locked spring durations matching oil-motion-effect spring.mjs tokens', () => {
    expect(feel.snap.duration).toBe(229);
    expect(feel.glide.duration).toBe(497);
    expect(feel.flow.duration).toBe(592);
    expect(feel.pop.duration).toBe(351);

    const custom = spring(0.4, 0);
    expect(custom.easing.startsWith('linear(')).toBe(true);
    expect(custom.points[0]).toBe(0);
    expect(custom.points[custom.points.length - 1]).toBe(1);
  });

  it('strips transform and geometry properties in reduced-motion opacity fallback', () => {
    const frames = opacityOnlyKeyframes([
      { opacity: 0, transform: 'translateY(12px) scale(0.96)', clipPath: 'inset(10px)', offset: 0 },
      { opacity: 1, transform: 'none', clipPath: 'inset(0px)', offset: 1 },
    ]);

    expect(frames).toEqual([
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: 1 },
    ]);
  });

  it('computes clamped inset clip-path coordinates from source card to viewport stage', () => {
    const inset = computeClipPathInset(
      { left: 100, top: 200, right: 420, bottom: 700 },
      { left: 0, top: 0, right: 1440, bottom: 900 },
      10
    );

    expect(inset).toBe('inset(200px 1020px 200px 100px round 10px)');
  });

  it('computes 3D book-opening geometry cleanly for both desktop and mobile viewports', () => {
    const desktop = computeBookStageGeometry(
      { left: 120, top: 220, right: 440, bottom: 740, width: 320, height: 520 },
      1440,
      900
    );
    expect(desktop.start.width).toBe(320);
    expect(desktop.showcase.width).toBe(440);
    expect(desktop.full).toEqual({ left: 0, top: 0, right: 1440, bottom: 900, width: 1440, height: 900 });

    const mobileFallback = computeBookStageGeometry(null, 390, 844);
    expect(mobileFallback.start.width).toBeGreaterThan(200);
    expect(mobileFallback.showcase.width).toBeLessThanOrEqual(390);
  });

  it('samples quadratic Bezier points accurately for traveling atlas beacon dots', () => {
    const mid = sampleQuadraticBezier({ x: 0, y: 100 }, { x: 50, y: 0 }, { x: 100, y: 100 }, 0.5);
    expect(mid).toEqual({ x: 50, y: 50 });
  });

  it('detects whether a source card rect is safely inside viewport for reverse book reshelf', () => {
    expect(
      isRectInViewport({ left: 80, top: 120, right: 380, bottom: 520, width: 300, height: 400 }, 1440, 900)
    ).toBe(true);

    expect(
      isRectInViewport({ left: 80, top: -500, right: 380, bottom: -100, width: 300, height: 400 }, 1440, 900)
    ).toBe(false);

    expect(
      isRectInViewport({ left: 80, top: 120, right: 80, bottom: 120, width: 0, height: 0 }, 1440, 900)
    ).toBe(false);
  });

  it('aborts prior generation tokens immediately on interrupt or cancel', () => {
    const guard = createGenerationGuard();
    const first = guard.next();
    expect(guard.isCurrent(first.token)).toBe(true);
    expect(first.signal.aborted).toBe(false);

    const second = guard.next();
    expect(first.signal.aborted).toBe(true);
    expect(guard.isCurrent(first.token)).toBe(false);
    expect(guard.isCurrent(second.token)).toBe(true);

    guard.cancel();
    expect(second.signal.aborted).toBe(true);
    expect(guard.isCurrent(second.token)).toBe(false);
  });

  it('filters out pre-trip generative disclosure badges cleanly', () => {
    expect(getVisibleDisclosure('旅前想象 · 生成式影像 · 非实拍记录')).toBeNull();
    expect(getVisibleDisclosure('')).toBeNull();
    expect(getVisibleDisclosure(undefined)).toBeNull();
    expect(getVisibleDisclosure('光影再叙 · 真实行程见英伦行笺')).toBe('光影再叙 · 真实行程见英伦行笺');
  });

  it('samples continuous organic book-opening growth coupled simultaneously with 3D cover rotation', () => {
    const geo = computeBookStageGeometry(
      { left: 96, top: 260, right: 416, bottom: 780, width: 320, height: 520 },
      1440,
      900
    );
    const s0 = sampleOrganicBookOpen(geo, 10, 0);
    const s25 = sampleOrganicBookOpen(geo, 10, 0.25);
    const s55 = sampleOrganicBookOpen(geo, 10, 0.55);
    const s85 = sampleOrganicBookOpen(geo, 10, 0.85);
    const s100 = sampleOrganicBookOpen(geo, 10, 1);

    // Book starts at exact source rect and grows monotonically while cover opens
    expect(s0.width).toBeCloseTo(320, 1);
    expect(s0.coverAngleDeg).toBeCloseTo(0, 1);
    expect(s25.width).toBeGreaterThan(s0.width);
    expect(s55.width).toBeGreaterThan(s25.width);
    expect(s85.width).toBeGreaterThan(s55.width);
    expect(s100.width).toBeCloseTo(1440, 1);
    expect(s100.height).toBeCloseTo(900, 1);
    expect(s100.radius).toBe(0);

    // Cover turns continuously from 0deg -> -168deg during growth
    expect(s25.coverAngleDeg).toBeLessThan(-10);
    expect(s55.coverAngleDeg).toBeLessThan(s25.coverAngleDeg);
    expect(s85.coverAngleDeg).toBeLessThan(-150);
    expect(s100.coverAngleDeg).toBeCloseTo(-168, 1);

    // Cast shadow lifts away as cover opens wide
    expect(s0.pageCastShadow).toBeGreaterThan(s55.pageCastShadow);
    expect(s100.pageCastShadow).toBe(0);
  });

  it('samples continuous organic book-closing shrink coupled with cover sweep shut and landing cushion', () => {
    const geo = computeBookStageGeometry(
      { left: 96, top: 260, right: 416, bottom: 780, width: 320, height: 520 },
      1440,
      900
    );
    const c0 = sampleOrganicBookClose(geo, 10, 0);
    const c45 = sampleOrganicBookClose(geo, 10, 0.45);
    const c93 = sampleOrganicBookClose(geo, 10, 0.93);
    const c100 = sampleOrganicBookClose(geo, 10, 1);

    expect(c0.width).toBeCloseTo(1440, 1);
    expect(c0.coverAngleDeg).toBeCloseTo(-166, 1);
    expect(c45.width).toBeLessThan(c0.width);
    expect(c45.width).toBeGreaterThan(320);
    expect(c45.coverAngleDeg).toBeGreaterThan(-150);
    expect(c45.coverAngleDeg).toBeLessThan(-10);
    expect(c93.bookScale).toBeLessThan(1);
    expect(c100.width).toBeCloseTo(320, 1);
    expect(c100.coverAngleDeg).toBeCloseTo(0, 1);
    expect(c100.bookScale).toBeCloseTo(1, 3);
  });
});
