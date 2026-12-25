import type { CinematicChapter, CinematicClip } from '../data/cinematicMedia';
import type { Journey } from '../data/journeys';
import { portalConfig } from '../data/registry';
import type { Topic } from '../data/topics';

export type MediaPreloadResource = {
  kind: 'image' | 'video';
  src: string;
  srcSet?: string;
  sizes?: string;
  preloadMode?: 'none' | 'metadata' | 'auto';
};

export type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

export type IdleImagePreloadTier = 'next-screen' | 'below-fold' | 'all';

export type IdleImagePreloadOptions = {
  chapters: CinematicChapter[];
  clips: CinematicClip[];
  isMobile: boolean;
  journeys: Journey[];
  topics: Topic[];
  tier?: IdleImagePreloadTier;
};

export type AdjacentVideoPreloadOptions = {
  groupClips: CinematicClip[];
  activeClipId: string;
  isMobile: boolean;
  maxCount?: number;
  connection?: NetworkInformationLike | null;
};

export type MediaPreloadOptions = {
  chapters: CinematicChapter[];
  clips: CinematicClip[];
  currentVideo: string;
  isMobile: boolean;
  journeys: Journey[];
  topics: Topic[];
  connection?: NetworkInformationLike | null;
  maxAdjacentVideos?: number;
};

type IdleCallbackHandle = number;
type IdleSchedulerGlobal = typeof globalThis & {
  requestIdleCallback?: (
    callback: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
    options?: { timeout?: number }
  ) => IdleCallbackHandle;
  cancelIdleCallback?: (handle: IdleCallbackHandle) => void;
};

const ATLAS_IMAGE_SIZES =
  '(max-width: 640px) calc(100vw - 36px), (max-width: 1020px) calc(100vw - 48px), 860px';
const COVER_IMAGE_SIZES = '(max-width: 820px) 78vw, (max-width: 1280px) 38vw, 340px';
const TOPIC_IMAGE_SIZES = '(max-width: 640px) 46vw, 240px';

function uniqueResources(resources: MediaPreloadResource[]): MediaPreloadResource[] {
  const seen = new Set<string>();

  return resources.filter((resource) => {
    if (!resource.src || seen.has(resource.src)) return false;
    seen.add(resource.src);
    return true;
  });
}

export function getNetworkConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
}

export function shouldPreloadVideo(connection?: NetworkInformationLike | null): boolean {
  const conn = connection === undefined ? getNetworkConnection() : connection;
  if (!conn) return true;
  if (conn.saveData === true) return false;

  const effectiveType = conn.effectiveType?.toLowerCase() ?? '';
  if (effectiveType.includes('2g') || effectiveType.includes('3g')) {
    return false;
  }

  return true;
}

export function shouldPreloadImages(connection?: NetworkInformationLike | null): boolean {
  const conn = connection === undefined ? getNetworkConnection() : connection;
  if (!conn) return true;
  return conn.saveData !== true;
}

export function scheduleIdleTask(task: () => void, timeoutMs = 1500): () => void {
  const host = globalThis as IdleSchedulerGlobal;
  let cancelled = false;

  const run = () => {
    if (cancelled) return;
    task();
  };

  if (typeof host.requestIdleCallback === 'function') {
    const idleId = host.requestIdleCallback(run, { timeout: timeoutMs });
    return () => {
      if (cancelled) return;
      cancelled = true;
      host.cancelIdleCallback?.(idleId);
    };
  }

  const delay = Math.max(0, Math.min(timeoutMs, 240));
  const timerId = globalThis.setTimeout(run, delay);
  return () => {
    if (cancelled) return;
    cancelled = true;
    globalThis.clearTimeout(timerId);
  };
}

/**
 * Tiered idle image preload queue (never includes videos).
 * - `next-screen`: overview map, journey covers, and route postcard previews.
 * - `below-fold`: cinema clip posters, device-matched chapter plates/posters, and topic cards.
 * - `all`: both tiers combined in priority order.
 */
export function buildIdleImagePreloadQueue({
  chapters,
  clips,
  isMobile,
  journeys,
  topics,
  tier = 'all',
}: IdleImagePreloadOptions): MediaPreloadResource[] {
  const overviewMap = portalConfig.media.overviewMap;
  const nextScreenImages: MediaPreloadResource[] = [
    {
      kind: 'image',
      src: overviewMap.src,
      srcSet: overviewMap.srcSet,
      sizes: ATLAS_IMAGE_SIZES,
    },
    ...journeys.map((journey) => ({
      kind: 'image' as const,
      src: journey.coverImage,
      srcSet: journey.coverImageSrcSet,
      sizes: COVER_IMAGE_SIZES,
    })),
    ...journeys.map((journey) => ({
      kind: 'image' as const,
      src: journey.routePreview.image,
      srcSet: journey.routePreview.srcSet,
      sizes: ATLAS_IMAGE_SIZES,
    })),
  ];

  const belowFoldImages: MediaPreloadResource[] = [
    ...clips.map((clip) => ({ kind: 'image' as const, src: clip.poster })),
    ...chapters.map((chapter) => ({
      kind: 'image' as const,
      src: isMobile ? chapter.mobileImage : chapter.desktopImage,
    })),
    ...chapters.map((chapter) => ({ kind: 'image' as const, src: chapter.poster })),
    ...topics.map((topic) => ({
      kind: 'image' as const,
      src: topic.image,
      srcSet: topic.imageSrcSet,
      sizes: TOPIC_IMAGE_SIZES,
    })),
  ];

  if (tier === 'next-screen') {
    return uniqueResources(nextScreenImages);
  }
  if (tier === 'below-fold') {
    return uniqueResources(belowFoldImages);
  }
  return uniqueResources([...nextScreenImages, ...belowFoldImages]);
}

/**
 * Lightweight adjacent-video preload queue restricted to 1–2 neighbors within the active site group.
 * Always skips when on saveData / 2g / 3g, and marks resources with `preloadMode: 'metadata'`.
 */
export function buildAdjacentVideoPreloadQueue({
  groupClips,
  activeClipId,
  isMobile,
  maxCount = 1,
  connection,
}: AdjacentVideoPreloadOptions): MediaPreloadResource[] {
  if (!shouldPreloadVideo(connection) || groupClips.length <= 1 || maxCount <= 0) {
    return [];
  }

  const activeIndex = groupClips.findIndex((clip) => clip.id === activeClipId);
  const resolvedIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeClip = groupClips[resolvedIndex];
  const activeSrc = isMobile ? activeClip.mobileVideo : activeClip.video;
  const limit = Math.min(Math.max(0, Math.floor(maxCount)), 2, groupClips.length - 1);

  const neighborOffsets = [1, -1];
  const candidates: MediaPreloadResource[] = [];

  for (const offset of neighborOffsets) {
    if (candidates.length >= limit) break;
    const neighborIndex = (resolvedIndex + offset + groupClips.length) % groupClips.length;
    if (neighborIndex === resolvedIndex) continue;
    const neighbor = groupClips[neighborIndex];
    const src = isMobile ? neighbor.mobileVideo : neighbor.video;
    if (!src || src === activeSrc) continue;
    candidates.push({
      kind: 'video',
      src,
      preloadMode: 'metadata',
    });
  }

  return uniqueResources(candidates).slice(0, limit);
}

/**
 * Backwards-compatible composite queue combining tiered idle images with at most 1–2 adjacent
 * videos from the currently active clip's group (never bulk-queuing all 12 videos).
 */
export function buildMediaPreloadQueue({
  chapters,
  clips,
  currentVideo,
  isMobile,
  journeys,
  topics,
  connection,
  maxAdjacentVideos = 1,
}: MediaPreloadOptions): MediaPreloadResource[] {
  const idleImages = buildIdleImagePreloadQueue({
    chapters,
    clips,
    isMobile,
    journeys,
    topics,
    tier: 'all',
  });

  const activeClip = clips.find(
    (clip) => (isMobile ? clip.mobileVideo : clip.video) === currentVideo
  );
  const groupClips = activeClip
    ? clips.filter((clip) => clip.site === activeClip.site)
    : clips;

  const adjacentVideos = activeClip
    ? buildAdjacentVideoPreloadQueue({
        groupClips,
        activeClipId: activeClip.id,
        isMobile,
        maxCount: maxAdjacentVideos,
        connection,
      })
    : [];

  return uniqueResources([...idleImages, ...adjacentVideos]);
}

function preloadImage(resource: MediaPreloadResource, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();

  return new Promise<void>((resolve) => {
    const image = new Image();

    const finish = () => {
      image.onload = null;
      image.onerror = null;
      signal.removeEventListener('abort', onAbort);
      resolve();
    };

    const onAbort = () => {
      image.onload = null;
      image.onerror = null;
      image.src = '';
      resolve();
    };

    image.decoding = 'async';
    image.onload = finish;
    image.onerror = finish;
    signal.addEventListener('abort', onAbort, { once: true });
    if (resource.srcSet) image.srcset = resource.srcSet;
    if (resource.sizes) image.sizes = resource.sizes;
    image.src = resource.src;
  });
}

function preloadVideo(resource: MediaPreloadResource, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();

  const preloadMode = resource.preloadMode ?? 'metadata';
  if (preloadMode === 'none') return Promise.resolve();

  return new Promise<void>((resolve) => {
    const video = document.createElement('video');
    const readyEvent = preloadMode === 'metadata' ? 'loadedmetadata' : 'canplaythrough';
    const timeoutMs = preloadMode === 'metadata' ? 12_000 : 45_000;
    const timeout = window.setTimeout(finish, timeoutMs);

    function finish() {
      window.clearTimeout(timeout);
      video.removeEventListener(readyEvent, finish);
      video.removeEventListener('error', finish);
      signal.removeEventListener('abort', finish);
      video.pause();
      video.remove();
      video.removeAttribute('src');
      video.load();
      resolve();
    }

    video.setAttribute('aria-hidden', 'true');
    video.muted = true;
    video.playsInline = true;
    video.preload = preloadMode;
    video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;';
    video.addEventListener(readyEvent, finish, { once: true });
    video.addEventListener('error', finish, { once: true });
    signal.addEventListener('abort', finish, { once: true });
    document.body.append(video);
    video.src = resource.src;
    video.load();
  });
}

export async function preloadMediaSequence(
  resources: MediaPreloadResource[],
  signal: AbortSignal
): Promise<void> {
  for (const resource of resources) {
    if (signal.aborted) return;

    if (resource.kind === 'video') {
      if (!shouldPreloadVideo()) continue;
      await preloadVideo(resource, signal);
    } else {
      await preloadImage(resource, signal);
    }
  }
}
