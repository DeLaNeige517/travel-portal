import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  acceptedCinematicClips,
  cinematicChapters,
  cinematicClipGroups,
  cinematicClips,
  cinematicSeries,
  getAcceptedCinematicClipsBySite
} from './cinematicMedia';

const publicAssetExists = (path: string) => existsSync(resolve('public', path.replace(/^\//, '')));

describe('cinematic media registry', () => {
  it('publishes only accepted video variants', () => {
    expect(acceptedCinematicClips).toHaveLength(13);
    expect(acceptedCinematicClips.every((clip) => clip.status === 'accepted')).toBe(true);
    expect(getAcceptedCinematicClipsBySite('portal')).toHaveLength(1);
    expect(getAcceptedCinematicClipsBySite('2026-06-uk')).toHaveLength(4);
    expect(getAcceptedCinematicClipsBySite('2026-07-tengchong')).toHaveLength(4);
    expect(getAcceptedCinematicClipsBySite('2026-09-yunnan')).toHaveLength(4);
  });

  it('groups accepted clips by collision-free trip slug and supports legacy alias lookup', () => {
    expect(cinematicClipGroups.map((group) => group.id)).toEqual([
      'portal',
      '2026-06-uk',
      '2026-07-tengchong',
      '2026-09-yunnan'
    ]);
    expect(getAcceptedCinematicClipsBySite('portal').map((clip) => clip.code)).toEqual(['P01']);
    expect(getAcceptedCinematicClipsBySite('2026-06-uk').map((clip) => clip.code)).toEqual([
      'UK01',
      'UK02',
      'UK03',
      'UK04'
    ]);
    // Legacy alias lookup also resolves cleanly
    expect(getAcceptedCinematicClipsBySite('uk').map((clip) => clip.code)).toEqual([
      'UK01',
      'UK02',
      'UK03',
      'UK04'
    ]);
    expect(getAcceptedCinematicClipsBySite('2026-07-tengchong').map((clip) => clip.code)).toEqual([
      'TC01',
      'TC02',
      'TC03',
      'TC04'
    ]);
    expect(getAcceptedCinematicClipsBySite('2026-09-yunnan').map((clip) => clip.code)).toEqual([
      'YN01',
      'YN02',
      'YN03',
      'YN04'
    ]);
  });

  it('tracks four planned clips for each cinematic journey edition', () => {
    expect(cinematicSeries.map((series) => series.id)).toEqual([
      '2026-06-uk',
      '2026-07-tengchong',
      '2026-09-yunnan'
    ]);
    expect(cinematicSeries.every((series) => series.plannedClips === 4)).toBe(true);
  });

  it('resolves chapter CTAs to unified same-origin /trips/YYYY-MM-<place>/ routes', () => {
    expect(cinematicChapters.map((chapter) => chapter.href)).toEqual([
      '/trips/2026-06-uk/',
      '/trips/2026-07-tengchong/',
      '/trips/2026-09-yunnan/'
    ]);
  });

  it('keeps media identifiers and public paths unique', () => {
    const ids = [
      ...cinematicClips.map((clip) => clip.id),
      ...cinematicChapters.map((chapter) => chapter.id)
    ];
    const codes = cinematicClips.map((clip) => clip.code);
    const publicPaths = [
      ...cinematicClips.flatMap((clip) => [clip.poster, clip.video, clip.mobileVideo]),
      ...cinematicChapters.flatMap((chapter) => [
        chapter.desktopImage,
        chapter.mobileImage,
        chapter.poster
      ])
    ];

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(codes).size).toBe(codes.length);
    expect(publicPaths.every((path) => path.startsWith('/assets/generated/'))).toBe(true);
    expect(publicPaths.every(publicAssetExists)).toBe(true);
    expect(cinematicClips.every((clip) => clip.video.includes('/optimized/video/'))).toBe(true);
    expect(cinematicClips.every((clip) => clip.mobileVideo.includes('/optimized/video/'))).toBe(true);
  });

  it('uses a dedicated mobile chapter image for Tengchong', () => {
    const tengchong = cinematicChapters.find((chapter) => chapter.id === 'tengchong-cinematic-chapter');

    expect(tengchong?.mobileImage).toBe('/assets/generated/cinematic-atlas/web/tengchong-chapter-mobile-v1.webp');
    expect(tengchong?.mobileImage).not.toBe(tengchong?.poster);
  });

  it('omits the removed pre-trip disclosure text from all cinematic clips and chapters', () => {
    for (const chapter of cinematicChapters) {
      expect(chapter.disclosure).not.toContain('旅前想象 · 生成式影像 · 非实拍记录');
      expect(chapter.disclosure).not.toContain('旅前想象');
    }
    for (const clip of cinematicClips) {
      expect(clip.disclosure).not.toContain('旅前想象 · 生成式影像 · 非实拍记录');
      expect(clip.disclosure).not.toContain('旅前想象');
    }
    expect(
      getAcceptedCinematicClipsBySite('2026-09-yunnan').every((clip) => clip.disclosure === '')
    ).toBe(true);
  });
});
