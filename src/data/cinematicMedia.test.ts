import { describe, expect, it } from 'vitest';
import {
  acceptedCinematicClips,
  cinematicChapters,
  cinematicClips,
  cinematicSeries
} from './cinematicMedia';

describe('cinematic media registry', () => {
  it('publishes only accepted video variants', () => {
    expect(acceptedCinematicClips).toHaveLength(5);
    expect(acceptedCinematicClips.every((clip) => clip.status === 'accepted')).toBe(true);
    expect(acceptedCinematicClips.filter((clip) => clip.site === 'portal')).toHaveLength(1);
    expect(acceptedCinematicClips.filter((clip) => clip.site === 'uk')).toHaveLength(4);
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
      ...cinematicClips.flatMap((clip) => [clip.poster, clip.video]),
      ...cinematicChapters.flatMap((chapter) => [
        chapter.desktopImage,
        chapter.mobileImage,
        chapter.poster
      ])
    ];

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(codes).size).toBe(codes.length);
    expect(publicPaths.every((path) => path.startsWith('/assets/generated/cinematic-atlas/'))).toBe(true);
  });

  it('requires explicit disclosure for non-documentary chapters', () => {
    const nonDocumentary = cinematicChapters.filter((chapter) => chapter.status !== 'accepted');
    expect(nonDocumentary).toHaveLength(2);
    expect(nonDocumentary.every((chapter) => chapter.disclosure.includes('非实拍'))).toBe(true);
    expect(cinematicChapters.find((chapter) => chapter.status === 'concept')?.disclosure).toContain('生成式影像');
  });
});
