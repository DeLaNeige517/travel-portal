import { describe, expect, it } from 'vitest';
import { acceptedCinematicClips, cinematicChapters } from '../data/cinematicMedia';
import { journeys } from '../data/journeys';
import { topics } from '../data/topics';
import { buildMediaPreloadQueue } from './mediaPreloader';

describe('media preload queue', () => {
  it('queues every non-default mobile video in registry order and all page imagery', () => {
    const currentVideo = acceptedCinematicClips[0].mobileVideo;
    const queue = buildMediaPreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      currentVideo,
      isMobile: true,
      journeys,
      topics
    });
    const videos = queue.filter((resource) => resource.kind === 'video').map((resource) => resource.src);
    const images = queue.filter((resource) => resource.kind === 'image').map((resource) => resource.src);

    expect(videos).toEqual(acceptedCinematicClips.slice(1).map((clip) => clip.mobileVideo));
    expect(images).toContain('/assets/generated/optimized/image/hero-atlas-mobile-v1.webp');
    expect(images).toContain('/assets/generated/optimized/image/journey-map-large-v1.webp');
    expect(images).toEqual(expect.arrayContaining(journeys.map((journey) => journey.coverImage)));
    expect(images).toEqual(expect.arrayContaining(topics.map((topic) => topic.image)));
    expect(images).toEqual(expect.arrayContaining(cinematicChapters.map((chapter) => chapter.mobileImage)));
  });

  it('uses desktop video and hero derivatives outside the mobile breakpoint', () => {
    const currentVideo = acceptedCinematicClips[0].video;
    const queue = buildMediaPreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      currentVideo,
      isMobile: false,
      journeys,
      topics
    });
    const videos = queue.filter((resource) => resource.kind === 'video').map((resource) => resource.src);
    const images = queue.filter((resource) => resource.kind === 'image').map((resource) => resource.src);

    expect(videos).toEqual(acceptedCinematicClips.slice(1).map((clip) => clip.video));
    expect(images).toContain('/assets/generated/optimized/image/hero-atlas-desktop-v1.webp');
    expect(images).toEqual(expect.arrayContaining(cinematicChapters.map((chapter) => chapter.desktopImage)));
  });
});
