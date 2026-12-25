import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  acceptedCinematicClips,
  cinematicChapters,
  getAcceptedCinematicClipsBySite,
} from '../data/cinematicMedia';
import { journeys } from '../data/journeys';
import { topics } from '../data/topics';
import {
  buildAdjacentVideoPreloadQueue,
  buildIdleImagePreloadQueue,
  buildMediaPreloadQueue,
  preloadMediaSequence,
  scheduleIdleTask,
  shouldPreloadImages,
  shouldPreloadVideo,
} from './mediaPreloader';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('network-aware preload guards', () => {
  it('blocks video preloading on saveData, slow-2g, 2g, and 3g connections', () => {
    expect(shouldPreloadVideo({ saveData: true, effectiveType: '4g' })).toBe(false);
    expect(shouldPreloadVideo({ saveData: false, effectiveType: 'slow-2g' })).toBe(false);
    expect(shouldPreloadVideo({ saveData: false, effectiveType: '2g' })).toBe(false);
    expect(shouldPreloadVideo({ saveData: false, effectiveType: '3g' })).toBe(false);
    expect(shouldPreloadVideo({ saveData: false, effectiveType: '3G' })).toBe(false);
  });

  it('allows video preloading on 4g or when Network Information API is unavailable', () => {
    expect(shouldPreloadVideo({ saveData: false, effectiveType: '4g' })).toBe(true);
    expect(shouldPreloadVideo(null)).toBe(true);
    expect(shouldPreloadVideo({})).toBe(true);
  });

  it('skips idle image preloading only when explicit saveData is enabled', () => {
    expect(shouldPreloadImages({ saveData: true, effectiveType: '4g' })).toBe(false);
    expect(shouldPreloadImages({ saveData: false, effectiveType: '3g' })).toBe(true);
    expect(shouldPreloadImages(null)).toBe(true);
  });
});

describe('scheduleIdleTask', () => {
  it('uses requestIdleCallback when available and supports cancellation', () => {
    const cancelSpy = vi.fn();
    let capturedCallback: (() => void) | undefined;
    const requestSpy = vi.fn((cb: () => void) => {
      capturedCallback = cb;
      return 42;
    });

    vi.stubGlobal('requestIdleCallback', requestSpy);
    vi.stubGlobal('cancelIdleCallback', cancelSpy);

    const task = vi.fn();
    const cancel = scheduleIdleTask(task, 1200);

    expect(requestSpy).toHaveBeenCalledTimes(1);
    cancel();
    expect(cancelSpy).toHaveBeenCalledWith(42);

    // Guard flag prevents execution even if callback fires late
    capturedCallback?.();
    expect(task).not.toHaveBeenCalled();
  });

  it('falls back to setTimeout when requestIdleCallback is unavailable', () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestIdleCallback', undefined);

    const task = vi.fn();
    const cancel = scheduleIdleTask(task, 1500);

    vi.advanceTimersByTime(100);
    expect(task).not.toHaveBeenCalled();

    vi.advanceTimersByTime(200);
    expect(task).toHaveBeenCalledTimes(1);

    // Cancelling before timer fires prevents execution
    const cancelledTask = vi.fn();
    const cancelSecond = scheduleIdleTask(cancelledTask, 1500);
    cancel();
    cancelSecond();
    vi.advanceTimersByTime(500);
    expect(cancelledTask).not.toHaveBeenCalled();
  });
});

describe('tiered idle image preload queue', () => {
  it('never includes videos and keeps next-screen imagery ahead of below-fold imagery', () => {
    const queue = buildIdleImagePreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      isMobile: false,
      journeys,
      topics,
    });

    expect(queue.every((resource) => resource.kind === 'image')).toBe(true);

    const mapIdx = queue.findIndex(
      (resource) => resource.src === '/assets/generated/optimized/image/journey-map-large-v1.webp'
    );
    const firstCoverIdx = queue.findIndex((resource) => resource.src === journeys[0].coverImage);
    const firstRouteIdx = queue.findIndex(
      (resource) => resource.src === journeys[0].routePreview.image
    );
    const firstPosterIdx = queue.findIndex(
      (resource) => resource.src === acceptedCinematicClips[0].poster
    );
    const firstChapterIdx = queue.findIndex(
      (resource) => resource.src === cinematicChapters[0].desktopImage
    );
    const firstTopicIdx = queue.findIndex((resource) => resource.src === topics[0].image);

    expect(mapIdx).toBe(0);
    expect(firstCoverIdx).toBeGreaterThan(mapIdx);
    expect(firstRouteIdx).toBeGreaterThan(firstCoverIdx);
    expect(firstPosterIdx).toBeGreaterThan(firstRouteIdx);
    expect(firstChapterIdx).toBeGreaterThan(firstPosterIdx);
    expect(firstTopicIdx).toBeGreaterThan(firstChapterIdx);
  });

  it('separates next-screen tier from below-fold cinema/archive tier cleanly', () => {
    const nextScreen = buildIdleImagePreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      isMobile: true,
      journeys,
      topics,
      tier: 'next-screen',
    });
    const belowFold = buildIdleImagePreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      isMobile: true,
      journeys,
      topics,
      tier: 'below-fold',
    });

    const nextSrcs = nextScreen.map((item) => item.src);
    const belowSrcs = belowFold.map((item) => item.src);

    expect(nextSrcs).toContain('/assets/generated/optimized/image/journey-map-large-v1.webp');
    expect(nextSrcs).toEqual(expect.arrayContaining(journeys.map((j) => j.coverImage)));
    expect(nextSrcs).toEqual(expect.arrayContaining(journeys.map((j) => j.routePreview.image)));
    expect(nextSrcs).not.toContain(acceptedCinematicClips[0].poster);
    expect(nextSrcs).not.toContain(topics[0].image);

    expect(belowSrcs).toEqual(expect.arrayContaining(acceptedCinematicClips.map((c) => c.poster)));
    expect(belowSrcs).toEqual(
      expect.arrayContaining(cinematicChapters.map((c) => c.mobileImage))
    );
    expect(belowSrcs).toEqual(expect.arrayContaining(topics.map((t) => t.image)));
    expect(belowSrcs).not.toContain('/assets/generated/optimized/image/journey-map-large-v1.webp');
  });

  it('deduplicates repeated image URLs and preserves route preview srcSets', () => {
    const duplicatedJourneys = [...journeys, journeys[0]];
    const queue = buildIdleImagePreloadQueue({
      chapters: [...cinematicChapters, cinematicChapters[0]],
      clips: [...acceptedCinematicClips, acceptedCinematicClips[0]],
      isMobile: false,
      journeys: duplicatedJourneys,
      topics: [...topics, topics[0]],
    });

    const srcs = queue.map((resource) => resource.src);
    expect(new Set(srcs).size).toBe(srcs.length);

    journeys.forEach((journey) => {
      const match = queue.find((resource) => resource.src === journey.routePreview.image);
      expect(match?.srcSet).toBe(journey.routePreview.srcSet);
    });
  });
});

describe('adjacent video preload queue', () => {
  it('queues only 1–2 adjacent videos in metadata mode for the active group', () => {
    const ukClips = getAcceptedCinematicClipsBySite('2026-06-uk');

    const singleAdjacent = buildAdjacentVideoPreloadQueue({
      groupClips: ukClips,
      activeClipId: ukClips[0].id,
      isMobile: false,
      maxCount: 1,
      connection: { saveData: false, effectiveType: '4g' },
    });
    expect(singleAdjacent).toEqual([
      {
        kind: 'video',
        src: ukClips[1].video,
        preloadMode: 'metadata',
      },
    ]);

    const pairAdjacent = buildAdjacentVideoPreloadQueue({
      groupClips: ukClips,
      activeClipId: ukClips[1].id,
      isMobile: true,
      maxCount: 2,
      connection: { saveData: false, effectiveType: '4g' },
    });
    expect(pairAdjacent).toEqual([
      {
        kind: 'video',
        src: ukClips[2].mobileVideo,
        preloadMode: 'metadata',
      },
      {
        kind: 'video',
        src: ukClips[0].mobileVideo,
        preloadMode: 'metadata',
      },
    ]);
  });

  it('returns empty queue for single-clip groups or constrained networks (saveData / 2g / 3g)', () => {
    const portalClips = getAcceptedCinematicClipsBySite('portal');
    const ukClips = getAcceptedCinematicClipsBySite('2026-06-uk');

    expect(
      buildAdjacentVideoPreloadQueue({
        groupClips: portalClips,
        activeClipId: portalClips[0].id,
        isMobile: false,
        connection: { saveData: false, effectiveType: '4g' },
      })
    ).toEqual([]);

    expect(
      buildAdjacentVideoPreloadQueue({
        groupClips: ukClips,
        activeClipId: ukClips[0].id,
        isMobile: false,
        connection: { saveData: true, effectiveType: '4g' },
      })
    ).toEqual([]);

    expect(
      buildAdjacentVideoPreloadQueue({
        groupClips: ukClips,
        activeClipId: ukClips[0].id,
        isMobile: true,
        connection: { saveData: false, effectiveType: '2g' },
      })
    ).toEqual([]);

    expect(
      buildAdjacentVideoPreloadQueue({
        groupClips: ukClips,
        activeClipId: ukClips[0].id,
        isMobile: true,
        connection: { saveData: false, effectiveType: '3g' },
      })
    ).toEqual([]);
  });

  it('never bulk-queues all 12 videos via backwards-compatible buildMediaPreloadQueue', () => {
    const ukClips = getAcceptedCinematicClipsBySite('2026-06-uk');
    const queue = buildMediaPreloadQueue({
      chapters: cinematicChapters,
      clips: acceptedCinematicClips,
      currentVideo: ukClips[0].video,
      isMobile: false,
      journeys,
      topics,
      connection: { saveData: false, effectiveType: '4g' },
    });

    const videos = queue.filter((resource) => resource.kind === 'video');
    expect(videos).toHaveLength(1);
    expect(videos[0]).toEqual({
      kind: 'video',
      src: ukClips[1].video,
      preloadMode: 'metadata',
    });
  });

  it('wraps from the last clip in a group back to the first clip without duplicating', () => {
    const ukClips = getAcceptedCinematicClipsBySite('2026-06-uk');
    const wrapped = buildAdjacentVideoPreloadQueue({
      groupClips: ukClips,
      activeClipId: ukClips[ukClips.length - 1].id,
      isMobile: false,
      maxCount: 2,
      connection: { saveData: false, effectiveType: '4g' },
    });

    expect(wrapped).toEqual([
      { kind: 'video', src: ukClips[0].video, preloadMode: 'metadata' },
      { kind: 'video', src: ukClips[ukClips.length - 2].video, preloadMode: 'metadata' },
    ]);
  });

  it('stops preloadMediaSequence immediately when AbortController aborts', async () => {
    const controller = new AbortController();
    const createdSrcs: string[] = [];

    class FakeImage {
      decoding = '';
      srcset = '';
      sizes = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private _src = '';
      get src() {
        return this._src;
      }
      set src(value: string) {
        this._src = value;
        if (value) {
          createdSrcs.push(value);
          // Abort mid-flight on the first image before onload fires
          controller.abort();
        }
      }
    }

    vi.stubGlobal('Image', FakeImage);

    await preloadMediaSequence(
      [
        { kind: 'image', src: '/img-1.webp' },
        { kind: 'image', src: '/img-2.webp' },
      ],
      controller.signal
    );

    expect(createdSrcs).toEqual(['/img-1.webp']);
  });
});
