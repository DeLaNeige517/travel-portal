import { describe, expect, it } from 'vitest';
import {
  applyRubberBand,
  computeBookStageGeometry,
  computeClipPathInset,
  createGenerationGuard,
  feel,
  getBookCoverBaseSize,
  getVisibleDisclosure,
  isRectInViewport,
  opacityOnlyKeyframes,
  sampleOrganicBookClose,
  sampleOrganicBookOpen,
  samplePageTurnReveal,
  sampleQuadraticBezier,
  sampleShelfCardPose,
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

    // Cover turns continuously from 0deg -> -168deg while trailing vellum flyleaf follows behind
    expect(s25.coverAngleDeg).toBeLessThan(-10);
    expect(s55.coverAngleDeg).toBeLessThan(s25.coverAngleDeg);
    expect(s85.coverAngleDeg).toBeLessThan(-150);
    expect(s100.coverAngleDeg).toBeCloseTo(-168, 1);
    expect(Math.abs(s55.vellumAngleDeg)).toBeLessThan(Math.abs(s55.coverAngleDeg));
    expect(s100.vellumOpacity).toBe(0);
    expect(s100.frontispieceReveal).toBeCloseTo(1, 2);

    // Cast shadow lifts away as cover opens wide
    expect(s0.pageCastShadow).toBeGreaterThan(s55.pageCastShadow);
    expect(s100.pageCastShadow).toBe(0);
  });

  it('computes symmetric 3D arc-depth shelf poses and elastic edge rubber-banding', () => {
    const center = sampleShelfCardPose(0, { isCompact: false, cardWidth: 326, stageWidth: 1320 });
    const right = sampleShelfCardPose(1, { isCompact: false, cardWidth: 326, stageWidth: 1320 });
    const left = sampleShelfCardPose(-1, { isCompact: false, cardWidth: 326, stageWidth: 1320 });
    const far = sampleShelfCardPose(2, { isCompact: false, cardWidth: 326, stageWidth: 1320 });

    expect(center.tx).toBe(0);
    expect(center.scale).toBe(1);
    expect(center.rotateY).toBe(0);
    expect(center.zIndex).toBeGreaterThan(right.zIndex);

    expect(right.tx).toBeGreaterThan(200);
    expect(left.tx).toBeCloseTo(-right.tx, 3);
    expect(right.rotateY).toBeLessThan(0);
    expect(left.rotateY).toBeCloseTo(-right.rotateY, 3);
    expect(right.scale).toBeLessThan(1);
    expect(far.scale).toBeLessThan(right.scale);
    expect(far.tz).toBeLessThan(right.tz);

    const mobileRight = sampleShelfCardPose(1, { isCompact: true, cardWidth: 276, stageWidth: 390 });
    expect(mobileRight.tx).toBeGreaterThan(150);
    expect(mobileRight.tx).toBeLessThan(260);
    expect(mobileRight.opacity).toBeGreaterThan(0.5);

    expect(applyRubberBand(1.5, 0, 3)).toBe(1.5);
    expect(applyRubberBand(-1, 0, 3)).toBeGreaterThan(-0.5);
    expect(applyRubberBand(-1, 0, 3)).toBeLessThan(0);
    expect(applyRubberBand(4, 0, 3)).toBeGreaterThan(3);
    expect(applyRubberBand(4, 0, 3)).toBeLessThan(3.5);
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

  it('produces zero-reflow GPU compositor clip-path, isotropic cover scale, and spine fade-out', () => {
    const geo = computeBookStageGeometry(
      { left: 96, top: 260, right: 416, bottom: 780, width: 320, height: 520 },
      1440,
      900
    );

    // Base cover dimensions preserve portrait shelf card proportion and fall back for ultra-wide sources
    expect(getBookCoverBaseSize(geo)).toEqual({ width: 320, height: 520 });
    const wideGeo = computeBookStageGeometry(
      { left: 100, top: 300, right: 700, bottom: 356, width: 600, height: 56 },
      1440,
      900
    );
    expect(getBookCoverBaseSize(wideGeo)).toEqual({
      width: wideGeo.showcase.width,
      height: wideGeo.showcase.height,
    });

    const s0 = sampleOrganicBookOpen(geo, 10, 0);
    const s45 = sampleOrganicBookOpen(geo, 10, 0.45);
    const s88 = sampleOrganicBookOpen(geo, 10, 0.88);
    const s95 = sampleOrganicBookOpen(geo, 10, 0.95);
    const s100 = sampleOrganicBookOpen(geo, 10, 1);

    // Clip-path starts at exact card rect and opens to full-bleed viewport (0,0,0,0)
    expect(s0.clipLeft).toBeCloseTo(96, 1);
    expect(s0.clipTop).toBeCloseTo(260, 1);
    expect(s0.clipRight).toBeCloseTo(1440 - 416, 1);
    expect(s0.clipBottom).toBeCloseTo(900 - 780, 1);
    expect(s100.clipTop).toBe(0);
    expect(s100.clipRight).toBe(0);
    expect(s100.clipBottom).toBe(0);
    expect(s100.clipLeft).toBe(0);

    // Hardcover uses isotropic scale (coverScaleX === coverScaleY) so cover text & art never squish
    expect(s0.coverScaleX).toBeCloseTo(1, 3);
    expect(s0.coverScaleY).toBeCloseTo(1, 3);
    expect(s45.coverScaleX).toBeCloseTo(s45.coverScaleY, 5);
    expect(s88.coverScaleX).toBeCloseTo(s88.coverScaleY, 5);
    expect(s45.coverTx).toBeCloseTo(s45.left, 2);
    expect(s45.coverTy).toBeCloseTo(s45.top, 2);

    // Spine shadow grounds mid-flip spread and smoothly fades to 0 past p > 0.88 (zero grey bar at full screen)
    expect(s45.spineShadowOpacity).toBeGreaterThan(0.9);
    expect(s88.spineShadowOpacity).toBeGreaterThan(0.9);
    expect(s95.spineShadowOpacity).toBeLessThan(0.5);
    expect(s100.spineShadowOpacity).toBe(0);

    // Vellum sheen sweeps across leaf & catches light near mid-turn
    expect(s45.vellumGlintOpacity).toBeGreaterThan(0.2);
    expect(s100.vellumSheenX).toBeGreaterThan(s0.vellumSheenX);

    // Close transition begins clean (no grey spine bar flash) and returns cleanly to exact card rect
    const c0 = sampleOrganicBookClose(geo, 10, 0);
    const c50 = sampleOrganicBookClose(geo, 10, 0.5);
    const c100 = sampleOrganicBookClose(geo, 10, 1);
    expect(c0.spineShadowOpacity).toBe(0);
    expect(c0.clipLeft).toBe(0);
    expect(c50.coverScaleX).toBeCloseTo(c50.coverScaleY, 5);
    expect(c100.clipLeft).toBeCloseTo(96, 1);
    expect(c100.clipTop).toBeCloseTo(260, 1);
    expect(c100.coverScaleX).toBeCloseTo(1, 3);
    expect(c100.coverScaleY).toBeCloseTo(1, 3);
  });

  it('samples Stage 2 pure-GPU 3D folio page-turn physics monotonically with zero spine gap', () => {
    const t0 = samplePageTurnReveal(0, 1440);
    const t20 = samplePageTurnReveal(0.2, 1440);
    const t50 = samplePageTurnReveal(0.5, 1440);
    const t80 = samplePageTurnReveal(0.8, 1440);
    const t100 = samplePageTurnReveal(1, 1440);

    // Frame 0 is pixel-identical to resting Overview Spread
    expect(t0.leafAngleDeg).toBeCloseTo(0, 3);
    expect(t0.leafScale).toBeCloseTo(1, 3);
    expect(t0.leafOpacity).toBe(1);
    expect(t0.edgeScreenRatio).toBeCloseTo(1, 3);
    expect(t0.underShadowOpacity).toBe(0);

    // Monotonic sweep across the spine while keeping leaf strictly opaque during visible arc
    expect(t20.leafAngleDeg).toBeLessThan(-10);
    expect(t50.leafAngleDeg).toBeLessThan(-45);
    expect(t80.leafAngleDeg).toBeLessThan(-80);
    expect(t100.leafAngleDeg).toBeCloseTo(-96, 1);
    expect(t20.leafOpacity).toBe(1);
    expect(t50.leafOpacity).toBe(1);
    expect(t80.leafOpacity).toBe(1);
    expect(t100.leafOpacity).toBe(0);

    // Projected leading edge moves monotonically from right (1) to left (0) and tracks shadow
    expect(t50.edgeScreenRatio).toBeLessThan(0.8);
    expect(t50.edgeScreenRatio).toBeGreaterThan(0.25);
    expect(t80.edgeScreenRatio).toBeLessThan(0.15);
    expect(t100.edgeScreenRatio).toBe(0);
    expect(t50.underShadowOpacity).toBeGreaterThan(0.4);
    expect(t100.underShadowOpacity).toBe(0);
    expect(t50.sheenOpacity).toBeGreaterThan(0.2);
    expect(t100.sheenOpacity).toBe(0);

    // Works cleanly on compact mobile width too
    const m50 = samplePageTurnReveal(0.5, 390);
    const m100 = samplePageTurnReveal(1, 390);
    expect(m50.edgeScreenRatio).toBeGreaterThan(0.2);
    expect(m50.edgeScreenRatio).toBeLessThan(0.8);
    expect(m100.edgeScreenRatio).toBe(0);
    expect(m100.leafOpacity).toBe(0);
  });
});
