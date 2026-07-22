import type { CinematicChapter, CinematicClip } from '../data/cinematicMedia';
import type { Journey } from '../data/journeys';
import type { Topic } from '../data/topics';

export type MediaPreloadResource = {
  kind: 'image' | 'video';
  src: string;
  srcSet?: string;
  sizes?: string;
};

type MediaPreloadOptions = {
  chapters: CinematicChapter[];
  clips: CinematicClip[];
  currentVideo: string;
  isMobile: boolean;
  journeys: Journey[];
  topics: Topic[];
};

function uniqueResources(resources: MediaPreloadResource[]) {
  const seen = new Set<string>();

  return resources.filter((resource) => {
    if (seen.has(resource.src)) return false;
    seen.add(resource.src);
    return true;
  });
}

export function buildMediaPreloadQueue({
  chapters,
  clips,
  currentVideo,
  isMobile,
  journeys,
  topics
}: MediaPreloadOptions) {
  const heroImage = isMobile
    ? '/assets/generated/optimized/image/hero-atlas-mobile-v1.webp'
    : '/assets/generated/optimized/image/hero-atlas-desktop-v1.webp';
  const chapterImages = chapters.map((chapter) => isMobile ? chapter.mobileImage : chapter.desktopImage);

  return uniqueResources([
    { kind: 'image', src: heroImage },
    { kind: 'image', src: '/assets/generated/optimized/image/paper-texture-v1.webp' },
    {
      kind: 'image',
      src: '/assets/generated/optimized/image/journey-map-large-v1.webp',
      srcSet: '/assets/generated/optimized/image/journey-map-small-v1.webp 640w, /assets/generated/optimized/image/journey-map-large-v1.webp 1280w',
      sizes: '(max-width: 640px) calc(100vw - 36px), (max-width: 980px) calc(100vw - 48px), 720px'
    },
    ...journeys.map((journey) => ({
      kind: 'image' as const,
      src: journey.coverImage,
      srcSet: journey.coverImageSrcSet,
      sizes: '(max-width: 640px) 84vw, (max-width: 980px) 42vw, 360px'
    })),
    ...journeys.map((journey) => ({
      kind: 'image' as const,
      src: journey.routePreview.image,
      srcSet: journey.routePreview.srcSet,
      sizes: '(max-width: 640px) calc(100vw - 86px), (max-width: 980px) calc(100vw - 112px), 420px'
    })),
    ...clips
      .map((clip) => isMobile ? clip.mobileVideo : clip.video)
      .filter((video) => video !== currentVideo)
      .map((src) => ({ kind: 'video' as const, src })),
    ...clips.map((clip) => ({ kind: 'image' as const, src: clip.poster })),
    ...chapterImages.map((src) => ({ kind: 'image' as const, src })),
    ...chapters.map((chapter) => ({ kind: 'image' as const, src: chapter.poster })),
    ...topics.map((topic) => ({
      kind: 'image' as const,
      src: topic.image,
      srcSet: topic.imageSrcSet,
      sizes: '(max-width: 640px) 64vw, 260px'
    }))
  ]);
}

function preloadImage(resource: MediaPreloadResource, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const image = new Image();

    const finish = () => {
      image.onload = null;
      image.onerror = null;
      signal.removeEventListener('abort', finish);
      resolve();
    };

    image.decoding = 'async';
    image.onload = finish;
    image.onerror = finish;
    signal.addEventListener('abort', finish, { once: true });
    if (resource.srcSet) image.srcset = resource.srcSet;
    if (resource.sizes) image.sizes = resource.sizes;
    image.src = resource.src;
  });
}

function preloadVideo(resource: MediaPreloadResource, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const video = document.createElement('video');
    const timeout = window.setTimeout(finish, 45_000);

    function finish() {
      window.clearTimeout(timeout);
      video.removeEventListener('canplaythrough', finish);
      video.removeEventListener('error', finish);
      signal.removeEventListener('abort', finish);
      video.remove();
      video.removeAttribute('src');
      video.load();
      resolve();
    }

    video.setAttribute('aria-hidden', 'true');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;';
    video.addEventListener('canplaythrough', finish, { once: true });
    video.addEventListener('error', finish, { once: true });
    signal.addEventListener('abort', finish, { once: true });
    document.body.append(video);
    video.src = resource.src;
    video.load();
  });
}

export async function preloadMediaSequence(resources: MediaPreloadResource[], signal: AbortSignal) {
  for (const resource of resources) {
    if (signal.aborted) return;

    if (resource.kind === 'video') {
      await preloadVideo(resource, signal);
    } else {
      await preloadImage(resource, signal);
    }
  }
}
