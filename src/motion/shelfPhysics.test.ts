import { describe, expect, it } from 'vitest';
import {
  REST_CARD_HOVER_POSE,
  STAGE_COMPACT_MAX_VISIBLE,
  STAGE_DESKTOP_MAX_VISIBLE,
  applyRubberBand,
  resolveStageSnap,
  sampleCardHoverPose,
  sampleShelfCardPose,
  shouldStartStageDrag,
  stepCardHoverPose,
} from './shelfPhysics';

describe('shelfPhysics pure stage physics helpers', () => {
  describe('applyRubberBand', () => {
    it('returns unmodified values inside [min, max]', () => {
      expect(applyRubberBand(0, 0, 3)).toBe(0);
      expect(applyRubberBand(1.5, 0, 3)).toBe(1.5);
      expect(applyRubberBand(3, 0, 3)).toBe(3);
    });

    it('applies symmetric, monotonic, sub-linear damping past lower and upper bounds', () => {
      const lowNear = applyRubberBand(-0.4, 0, 3, 0.28);
      const lowFar = applyRubberBand(-1.2, 0, 3, 0.28);
      const highNear = applyRubberBand(3.4, 0, 3, 0.28);
      const highFar = applyRubberBand(4.2, 0, 3, 0.28);

      expect(lowNear).toBeLessThan(0);
      expect(lowNear).toBeGreaterThan(-0.4);
      expect(lowFar).toBeLessThan(lowNear);
      expect(lowFar).toBeGreaterThan(-0.5);

      expect(highNear).toBeGreaterThan(3);
      expect(highNear).toBeLessThan(3.4);
      expect(highFar).toBeGreaterThan(highNear);
      expect(highFar).toBeLessThan(3.5);

      // Exact symmetry around bounds
      expect(Math.abs(lowNear - 0)).toBeCloseTo(Math.abs(highNear - 3), 6);
      expect(Math.abs(lowFar - 0)).toBeCloseTo(Math.abs(highFar - 3), 6);
    });

    it('hard-clamps when resistance is zero and handles degenerate ranges safely', () => {
      expect(applyRubberBand(-2, 0, 3, 0)).toBe(0);
      expect(applyRubberBand(5, 0, 3, 0)).toBe(3);
      expect(applyRubberBand(1, 2, 0, 0.28)).toBe(2);
    });
  });

  describe('resolveStageSnap', () => {
    it('snaps slow drags to the nearest volume index', () => {
      expect(resolveStageSnap(0.35, 0, 0.05, 3)).toBe(0);
      expect(resolveStageSnap(0.62, 0, 0.05, 3)).toBe(1);
      expect(resolveStageSnap(1.42, 2, -0.1, 3)).toBe(1);
      expect(resolveStageSnap(1.58, 2, -0.05, 3)).toBe(2);
    });

    it('advances across a volume on a light flick even with small displacement', () => {
      expect(resolveStageSnap(1.16, 1, 1.05, 3)).toBe(2);
      expect(resolveStageSnap(1.84, 2, -1.05, 3)).toBe(1);
    });

    it('supports fast multi-volume flicks and clamps cleanly at boundaries', () => {
      expect(resolveStageSnap(1.5, 0, 4.5, 4)).toBe(2);
      expect(resolveStageSnap(2.1, 0, 5.2, 4)).toBe(3);
      expect(resolveStageSnap(2.9, 2, 3.0, 3)).toBe(3);
      expect(resolveStageSnap(-0.22, 0, -2.5, 3)).toBe(0);
      expect(resolveStageSnap(0.8, 0, 2.0, 0)).toBe(0);
    });

    it('handles reversal flicks gracefully without jumping past the start card', () => {
      // User dragged forward from 1 to 1.65, then flicked back left
      expect(resolveStageSnap(1.65, 1, -1.2, 3)).toBe(1);
      // User dragged backward from 2 to 1.35, then flicked right
      expect(resolveStageSnap(1.35, 2, 1.2, 3)).toBe(2);
    });

    it('guards non-finite inputs and never returns negative zero', () => {
      expect(Object.is(resolveStageSnap(-0.01, 0, -0.05, 3), 0)).toBe(true);
      expect(resolveStageSnap(Number.NaN, 0, 0, 3)).toBe(0);
      expect(resolveStageSnap(1.2, 1, Number.POSITIVE_INFINITY, 3)).toBe(1);
    });
  });

  describe('sampleShelfCardPose', () => {
    it('maintains exact left/right mirror symmetry on desktop viewports', () => {
      const opts = { isCompact: false, cardWidth: 334, stageWidth: 1320 };
      const center = sampleShelfCardPose(0, opts);
      const right = sampleShelfCardPose(1, opts);
      const left = sampleShelfCardPose(-1, opts);
      const farRight = sampleShelfCardPose(2, opts);
      const edgeVisible = sampleShelfCardPose(STAGE_DESKTOP_MAX_VISIBLE, opts);
      const outOfView = sampleShelfCardPose(STAGE_DESKTOP_MAX_VISIBLE + 0.05, opts);

      expect(center.tx).toBe(0);
      expect(center.ty).toBe(0);
      expect(center.tz).toBe(0);
      expect(center.rotateY).toBe(0);
      expect(center.scale).toBe(1);
      expect(center.opacity).toBe(1);
      expect(center.brightness).toBe(1);
      expect(center.dim).toBe(0);
      expect(center.visible).toBe(true);
      expect(center.zIndex).toBeGreaterThan(right.zIndex);

      expect(right.tx).toBeGreaterThan(220);
      expect(left.tx).toBeCloseTo(-right.tx, 5);
      expect(right.rotateY).toBeCloseTo(-25, 2);
      expect(left.rotateY).toBeCloseTo(-right.rotateY, 5);
      expect(left.rotateZ).toBeCloseTo(-right.rotateZ, 5);
      expect(left.ty).toBeCloseTo(right.ty, 5);
      expect(left.tz).toBeCloseTo(right.tz, 5);
      expect(left.scale).toBeCloseTo(right.scale, 5);
      expect(left.brightness).toBeCloseTo(right.brightness, 5);
      expect(left.dim).toBeCloseTo(right.dim, 5);
      expect(right.visible).toBe(true);

      expect(farRight.scale).toBeLessThan(right.scale);
      expect(farRight.tz).toBeLessThan(right.tz);
      expect(farRight.brightness).toBeLessThan(right.brightness);
      expect(farRight.visible).toBe(true);

      expect(edgeVisible.visible).toBe(true);
      expect(outOfView.visible).toBe(false);
      expect(outOfView.opacity).toBe(0);
    });

    it('turns flanking books steeper (~±30deg), dims them more, and culls distant books on compact screens', () => {
      const mobileOpts = { isCompact: true, cardWidth: 266, stageWidth: 354 };
      const desktopOpts = { isCompact: false, cardWidth: 334, stageWidth: 1320 };

      const mobileCenter = sampleShelfCardPose(0, mobileOpts);
      const mobileRight = sampleShelfCardPose(1, mobileOpts);
      const mobileLeft = sampleShelfCardPose(-1, mobileOpts);
      const mobileEdgeVisible = sampleShelfCardPose(STAGE_COMPACT_MAX_VISIBLE, mobileOpts);
      const mobileFar = sampleShelfCardPose(STAGE_COMPACT_MAX_VISIBLE + 0.05, mobileOpts);
      const mobileFarNeg = sampleShelfCardPose(-(STAGE_COMPACT_MAX_VISIBLE + 0.05), mobileOpts);
      const desktopRight = sampleShelfCardPose(1, desktopOpts);

      expect(mobileCenter.visible).toBe(true);
      expect(mobileCenter.brightness).toBe(1);
      expect(mobileCenter.dim).toBe(0);

      // Compact flanking angle is ~±30deg and steeper than desktop
      expect(Math.abs(mobileRight.rotateY)).toBeCloseTo(30, 1);
      expect(Math.abs(mobileRight.rotateY)).toBeGreaterThan(Math.abs(desktopRight.rotateY));
      expect(mobileLeft.rotateY).toBeCloseTo(-mobileRight.rotateY, 5);
      expect(mobileLeft.tx).toBeCloseTo(-mobileRight.tx, 5);

      // Compact side books dim noticeably more than desktop so hero stays crisp
      expect(mobileRight.dim).toBeGreaterThan(desktopRight.dim);
      expect(mobileRight.brightness).toBeLessThan(desktopRight.brightness);
      expect(mobileRight.brightness).toBeGreaterThan(0.5);

      // Outward push keeps side book tucked cleanly past center edge
      expect(mobileRight.tx).toBeGreaterThan(200);
      expect(mobileRight.visible).toBe(true);

      // Books past compact visibility horizon are culled symmetrically
      expect(mobileEdgeVisible.visible).toBe(true);
      expect(mobileFar.visible).toBe(false);
      expect(mobileFar.opacity).toBe(0);
      expect(mobileFarNeg.visible).toBe(false);
      expect(mobileFarNeg.opacity).toBe(0);
    });

    it('scales gracefully across iPad portrait and mobile landscape stage dimensions', () => {
      const ipadRight = sampleShelfCardPose(1, {
        isCompact: true,
        cardWidth: 322,
        stageWidth: 704,
      });
      const landscapeRight = sampleShelfCardPose(1, {
        isCompact: true,
        cardWidth: 168,
        stageWidth: 770,
      });

      expect(ipadRight.visible).toBe(true);
      expect(ipadRight.tx).toBeGreaterThan(240);
      expect(ipadRight.tx).toBeLessThan(320);

      expect(landscapeRight.visible).toBe(true);
      expect(landscapeRight.tx).toBeGreaterThan(120);
      expect(landscapeRight.tx).toBeLessThan(180);
    });
  });

  describe('shouldStartStageDrag', () => {
    it('ignores slight mouse click jitter below 12px so cover clicks stay reliable', () => {
      expect(shouldStartStageDrag(0, 0, 'mouse')).toBe('undecided');
      expect(shouldStartStageDrag(9, 2, 'mouse')).toBe('undecided');
      expect(shouldStartStageDrag(-11, 3, 'mouse')).toBe('undecided');
    });

    it('locks horizontal drag on deliberate mouse drag and yields vertical moves', () => {
      expect(shouldStartStageDrag(16, 2, 'mouse')).toBe('horizontal');
      expect(shouldStartStageDrag(-15, 5, 'mouse')).toBe('horizontal');
      expect(shouldStartStageDrag(10, 12, 'mouse')).toBe('vertical');
      expect(shouldStartStageDrag(2, 18, 'mouse')).toBe('vertical');
    });

    it('keeps responsive 8px touch horizontal swipe detection while yielding vertical scroll', () => {
      expect(shouldStartStageDrag(6, 1, 'touch')).toBe('undecided');
      expect(shouldStartStageDrag(10, 2, 'touch')).toBe('horizontal');
      expect(shouldStartStageDrag(-12, 4, 'touch')).toBe('horizontal');
      expect(shouldStartStageDrag(5, 14, 'touch')).toBe('vertical');
    });
  });

  describe('sampleCardHoverPose & stepCardHoverPose', () => {
    it('returns neutral tilt/parallax/shadow at card center with gentle hover lift', () => {
      const center = sampleCardHoverPose(0, 0);
      expect(Object.is(center.tiltX, 0)).toBe(true);
      expect(Object.is(center.tiltY, 0)).toBe(true);
      expect(Object.is(center.parallaxX, 0)).toBe(true);
      expect(Object.is(center.parallaxY, 0)).toBe(true);
      expect(Object.is(center.shadowX, 0)).toBe(true);
      expect(Object.is(center.shadowY, 0)).toBe(true);
      expect(center.glintX).toBe(50);
      expect(center.glintY).toBe(50);
      expect(center.liftY).toBeLessThan(0);
      expect(Math.abs(center.liftY)).toBeLessThanOrEqual(4);
      expect(center.liftZ).toBeGreaterThan(0);
    });

    it('preserves exact antisymmetry and strict clamping at corners & out-of-range coordinates', () => {
      const topLeft = sampleCardHoverPose(-0.5, -0.5);
      const bottomRight = sampleCardHoverPose(0.5, 0.5);
      const clampedFar = sampleCardHoverPose(4.2, -9.5);

      expect(topLeft.tiltX).toBeCloseTo(-bottomRight.tiltX, 6);
      expect(topLeft.tiltY).toBeCloseTo(-bottomRight.tiltY, 6);
      expect(topLeft.parallaxX).toBeCloseTo(-bottomRight.parallaxX, 6);
      expect(topLeft.parallaxY).toBeCloseTo(-bottomRight.parallaxY, 6);
      expect(topLeft.shadowX).toBeCloseTo(-bottomRight.shadowX, 6);
      expect(topLeft.shadowY).toBeCloseTo(-bottomRight.shadowY, 6);

      // Clamped within refined editorial tilt bounds
      expect(Math.abs(clampedFar.tiltX)).toBeLessThanOrEqual(5.4);
      expect(Math.abs(clampedFar.tiltY)).toBeLessThanOrEqual(6.4);
      expect(clampedFar.glintX).toBe(100);
      expect(clampedFar.glintY).toBe(0);

      // Guards non-finite input without producing NaN or -0
      const safeNan = sampleCardHoverPose(Number.NaN, Number.POSITIVE_INFINITY);
      expect(Object.is(safeNan.tiltX, 0)).toBe(true);
      expect(Object.is(safeNan.tiltY, 0)).toBe(true);
    });

    it('damps frame-rate-independently and settles cleanly back to rest', () => {
      const target = sampleCardHoverPose(0.4, -0.3);

      // One 16ms step at 60Hz should match two 8ms steps at 125Hz
      const oneStep = stepCardHoverPose(REST_CARD_HOVER_POSE, target, 0.016, false).pose;
      const half1 = stepCardHoverPose(REST_CARD_HOVER_POSE, target, 0.008, false).pose;
      const twoSteps = stepCardHoverPose(half1, target, 0.008, false).pose;

      expect(twoSteps.tiltX).toBeCloseTo(oneStep.tiltX, 5);
      expect(twoSteps.tiltY).toBeCloseTo(oneStep.tiltY, 5);
      expect(twoSteps.parallaxX).toBeCloseTo(oneStep.parallaxX, 5);

      // Settling back to REST converges within ~0.9s
      let current = target;
      let settled = false;
      for (let i = 0; i < 60; i += 1) {
        const res = stepCardHoverPose(current, REST_CARD_HOVER_POSE, 0.016, true);
        current = res.pose;
        settled = res.settled;
        if (settled) break;
      }
      expect(settled).toBe(true);
      expect(current).toEqual(REST_CARD_HOVER_POSE);
    });
  });
});
