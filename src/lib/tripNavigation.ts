export const PORTAL_PRODUCTION_ORIGIN = 'https://travel.lsyzyz.fun';

export type TripBridgeMessage =
  | {
      type: 'portal:ready';
      slug: string;
      href: string;
      title?: string;
      backgroundColor?: string;
    }
  | {
      type: 'portal:location';
      slug: string;
      href: string;
      title?: string;
    }
  | {
      type: 'portal:close';
      slug: string;
      reason: 'pill' | 'escape' | 'back-link';
    };

export type PortalHistoryState = {
  __portalTrip: {
    slug: string;
    href: string;
    scrollY: number;
  };
};

type ResolveTripHrefOptions = {
  mode?: 'mounted' | 'external';
  externalUrl?: string;
};

type ClickEventLike = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented?: boolean;
};

const prefetchedUrls = new Set<string>();

export function normalizeTripMountPath(slug: string): string {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, '');
  return `/trips/${cleanSlug}/`;
}

export function resolveTripHref(
  slug: string,
  path = '',
  options: ResolveTripHrefOptions = {}
): string {
  const base = options.mode === 'external' && options.externalUrl
    ? options.externalUrl.replace(/\/+$/, '') + '/'
    : normalizeTripMountPath(slug);

  const trimmed = path.trim();
  if (!trimmed || trimmed === '/') {
    return base;
  }
  if (trimmed.startsWith('#')) {
    return `${base}${trimmed}`;
  }
  if (trimmed.startsWith('?')) {
    return `${base}${trimmed}`;
  }
  return `${base}${trimmed.replace(/^\/+/, '')}`;
}

export function parseTripPathname(pathname: string): { slug: string; subPath: string } | null {
  const match = pathname.match(/^\/trips\/([a-z0-9-]+)(?:\/(.*))?$/);
  if (!match) return null;
  return {
    slug: match[1],
    subPath: match[2] ?? ''
  };
}

export function isPlainPrimaryClick(event: ClickEventLike): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function isTripBridgeMessage(value: unknown): value is TripBridgeMessage {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.slug !== 'string' || record.slug.length === 0) {
    return false;
  }
  if (record.type === 'portal:ready' || record.type === 'portal:location') {
    return typeof record.href === 'string' && record.href.startsWith('/');
  }
  if (record.type === 'portal:close') {
    return record.reason === 'pill' || record.reason === 'escape' || record.reason === 'back-link';
  }
  return false;
}

export function isValidBridgeEvent(
  event: Pick<MessageEvent, 'origin' | 'source' | 'data'>,
  expectedOrigin: string,
  expectedSource: MessageEventSource | null
): event is MessageEvent<TripBridgeMessage> {
  if (!expectedSource) return false;
  if (event.origin !== expectedOrigin) return false;
  if (event.source !== expectedSource) return false;
  return isTripBridgeMessage(event.data);
}

export function buildTripHistoryState(slug: string, href: string, scrollY: number): PortalHistoryState {
  return {
    __portalTrip: {
      slug,
      href,
      scrollY: Math.max(0, Math.round(scrollY))
    }
  };
}

export function isPortalHistoryState(state: unknown): state is PortalHistoryState {
  if (typeof state !== 'object' || state === null || Array.isArray(state)) {
    return false;
  }
  const inner = (state as Record<string, unknown>).__portalTrip;
  if (typeof inner !== 'object' || inner === null || Array.isArray(inner)) {
    return false;
  }
  const record = inner as Record<string, unknown>;
  return (
    typeof record.slug === 'string' &&
    typeof record.href === 'string' &&
    typeof record.scrollY === 'number'
  );
}

export function shouldAllowTripPrefetch(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return false;
  return true;
}

export function prefetchTripDocument(href: string): boolean {
  if (typeof document === 'undefined' || !shouldAllowTripPrefetch()) {
    return false;
  }
  const normalized = href.split('#')[0];
  if (!normalized || !normalized.startsWith('/trips/') || prefetchedUrls.has(normalized)) {
    return false;
  }

  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = 'document';
  link.href = normalized;
  document.head.append(link);
  prefetchedUrls.add(normalized);
  return true;
}

export function resetPrefetchedTripsForTest(): void {
  prefetchedUrls.clear();
}
