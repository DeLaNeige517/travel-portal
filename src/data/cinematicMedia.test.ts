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
    expect(acceptedCinematicClips.filter((clip) => clip.site === 'portal')).toHaveLength(1);
    expect(acceptedCinematicClips.filter((clip) => clip.site === 'uk')).toHaveLength(4);
    expect(acceptedCinematicClips.filter((clip) => clip.site === 'tengchong')).toHaveLength(4);
    expect(acceptedCinematicClips.filter((clip) => clip.site === 'yunnan')).toHaveLength(4);
  });

  it('groups accepted clips without exposing unavailable routes as media', () => {
    expect(cinematicClipGroups.map((group) => group.id)).toEqual([
      'portal',
      'uk',
      'tengchong',
      'yunnan'
    ]);
    expect(getAcceptedCinematicClipsBySite('portal').map((clip) => clip.code)).toEqual(['P01']);
    expect(getAcceptedCinematicClipsBySite('uk').map((clip) => clip.code)).toEqual([
      'UK01',
      'UK02',
      'UK03',
      'UK04'
    ]);
    expect(getAcceptedCinematicClipsBySite('tengchong').map((clip) => clip.code)).toEqual([
      'TC01',
      'TC02',
      'TC03',
      'TC04'
    ]);
    expect(getAcceptedCinematicClipsBySite('yunnan').map((clip) => clip.code)).toEqual([
      'YN01',
      'YN02',
      'YN03',
      'YN04'
    ]);
  });

  it('tracks four planned clips for each journey site', () => {
    expect(cinematicSeries.map((series) => series.id)).toEqual(['uk', 'tengchong', 'yunnan']);
    expect(cinematicSeries.every((series) => series.plannedClips === 4)).toBe(true);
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

  it('requires explicit disclosure for non-documentary chapters', () => {
    const nonDocumentary = cinematicChapters.filter((chapter) => chapter.status !== 'accepted');
    expect(nonDocumentary).toHaveLength(2);
    expect(nonDocumentary.every((chapter) => chapter.disclosure.includes('非实拍'))).toBe(true);
    expect(cinematicChapters.find((chapter) => chapter.status === 'concept')?.disclosure).toContain('生成式影像');
  });

  it('labels every generated clip as non-documentary media', () => {
    expect(cinematicClips.every((clip) => clip.disclosure.includes('生成式影像'))).toBe(true);
    expect(cinematicClips.every((clip) => clip.disclosure.includes('非实拍记录'))).toBe(true);
    expect(
      getAcceptedCinematicClipsBySite('yunnan').every((clip) => clip.disclosure.includes('旅前想象'))
    ).toBe(true);
  });
});
