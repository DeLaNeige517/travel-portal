import { normalizeTripMountPath, resolveTripHref } from '../lib/tripNavigation';

export type TripDisclosureLevel = 'documentary' | 'retelling' | 'atmosphere' | 'pre-trip-concept';
export type TripColorScheme = 'light' | 'dark';
export type TripLabelAlign = 'nw' | 'ne' | 'sw' | 'se';
export type TripPillPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type TripLinkIcon = 'map' | 'food' | 'calendar' | 'check' | 'film' | 'compass' | 'book';
export type TripBadgeTone = 'slate' | 'terracotta' | 'cerulean' | 'amber' | 'jade';
export type TopicIcon = 'map' | 'food' | 'mountain' | 'city' | 'check' | 'review';
export type CinematicClipStatus = 'accepted' | 'revision_required';
export type CinematicChapterStatus = 'accepted' | 'atmosphere' | 'concept';

export type TripDestination = {
  id: string;
  name: string;
  region: string;
  country?: string;
};

export type ResponsiveImageAsset = {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
};

export type TripDeepLink = {
  label: string;
  path: string;
  icon: TripLinkIcon;
  kind: 'primary' | 'deep-link';
};

export type TripResolvedLink = TripDeepLink & {
  href: string;
};

export type TripThemeTokens = {
  accent: string;
  accentSoft: string;
  surface: string;
  ink: string;
  colorScheme: TripColorScheme;
  badgeTone?: TripBadgeTone;
};

export type TripAtlasConfig = {
  label: string;
  timelineTitle: string;
  coordinates: {
    x: number;
    y: number;
    lat?: number;
    lng?: number;
  };
  labelAlign?: TripLabelAlign;
  heroPin?: {
    x: number;
    y: number;
  };
  stops: string[];
};

export type TripCinematicClipConfig = {
  id: string;
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  disclosure: string;
  video: string;
  mobileVideo: string;
  poster: string;
  status: CinematicClipStatus;
};

export type TripCinematicChapterConfig = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  poster: string;
  imageAlt: string;
  linkLabel: string;
  status: CinematicChapterStatus;
  disclosure: string;
};

export type TripCinematicConfig = {
  groupLabel: string;
  plannedClips: number;
  chapter?: TripCinematicChapterConfig;
  clips: TripCinematicClipConfig[];
};

export type TripBridgeConfig = {
  enabled: boolean;
  returnPillPosition: TripPillPosition;
  mobileOffsetBottom?: number;
  mobileOffsetTop?: number;
};

export type TripSiteDeployConfig = {
  mode: 'mounted' | 'external';
  externalUrl?: string;
  entry?: string;
  subPages?: string[];
  localPath?: string;
  git?: {
    repo: string;
    ref: string;
    private?: boolean;
  };
  build?: {
    kind: 'static' | 'command';
    root?: string;
    command?: string;
    outDir?: string;
  };
  include?: string[];
  exclude?: string[];
  rewriteBasePaths?: boolean;
  redactions?: Array<{
    file: string;
    replacement: string;
  }>;
  bridge?: Partial<TripBridgeConfig>;
};

export type TripConfig = {
  schemaVersion: 1;
  slug: string;
  legacySlugAliases?: string[];
  id: string;
  enabled: boolean;
  order?: number;
  destination: TripDestination;
  catalog: {
    title: string;
    localTitle: string;
    coverDisplayLines?: string[];
    editionLabel?: string;
    subtitle: string;
    startDate: string;
    endDate: string;
    displayDate: string;
    durationLabel: string;
    region: string;
    theme: string;
    themes: string[];
    tags: string[];
    places: string[];
    route: string;
    compactRoute: string;
    summary: string;
  };
  disclosure: {
    level: TripDisclosureLevel;
    routePreviewText: string;
    badgeText?: string;
    isPreTrip?: boolean;
  };
  theme: TripThemeTokens;
  media: {
    cover: ResponsiveImageAsset;
    routePreview: ResponsiveImageAsset;
  };
  atlas: TripAtlasConfig;
  links: TripDeepLink[];
  cinematic?: TripCinematicConfig;
  source: {
    dateEvidence: string;
  };
  site: TripSiteDeployConfig;
};

export type PortalTopicConfig = {
  label: string;
  description: string;
  icon: TopicIcon;
  filterKey: string;
  image: string;
  imageSrcSet: string;
  imageWidth: number;
  imageHeight: number;
};

export type PortalConfig = {
  schemaVersion: 1;
  brand: {
    name: string;
    englishTitle: string;
    seal: string;
    eyebrow: string;
    lede: string;
    colophon: string;
    origin: string;
  };
  defaultFeaturedSlug: string;
  media: {
    heroDesktop: string;
    heroMobile: string;
    paperTexture: string;
    overviewMap: ResponsiveImageAsset;
  };
  filterPresets: string[];
  topics: PortalTopicConfig[];
  portalCinematic: {
    groupLabel: string;
    clips: TripCinematicClipConfig[];
  };
};

export type PortalCinematicClip = TripCinematicClipConfig & {
  site: string;
  tripSlug?: string;
};

export type PortalCinematicChapter = TripCinematicChapterConfig & {
  tripSlug: string;
  tripId: string;
  href: string;
};

export type PortalCinematicGroup = {
  id: string;
  label: string;
};

export type PortalCinematicSeries = {
  id: string;
  label: string;
  plannedClips: number;
};

export type RegistryFacetItem = {
  id: string;
  label: string;
  count: number;
  tripSlugs: string[];
  region?: string;
};

export type PortalFacets = {
  destinations: RegistryFacetItem[];
  regions: RegistryFacetItem[];
  themes: RegistryFacetItem[];
  years: RegistryFacetItem[];
};

/**
 * Sanitized browser-safe trip model.
 * Explicitly omits build-only fields (localPath, git, exclude, redactions, dateEvidence).
 */
export type PortalTrip = {
  slug: string;
  legacySlugAliases: string[];
  id: string;
  mountPath: string;
  siteMode: 'mounted' | 'external';
  subPages: string[];
  destination: TripDestination;
  visitIndex: number;
  destinationVisitCount: number;
  regionVisitIndex: number;
  regionVisitCount: number;
  catalog: TripConfig['catalog'];
  disclosure: TripConfig['disclosure'];
  theme: TripThemeTokens;
  media: TripConfig['media'];
  atlas: TripAtlasConfig;
  links: TripResolvedLink[];
  bridge: TripBridgeConfig;
  cinematic?: {
    groupLabel: string;
    plannedClips: number;
    chapter?: PortalCinematicChapter;
    clips: PortalCinematicClip[];
  };
};

export type PortalRegistryPayload = {
  portal: PortalConfig;
  trips: PortalTrip[];
  facets: PortalFacets;
  filterLabels: string[];
  clips: PortalCinematicClip[];
  acceptedClips: PortalCinematicClip[];
  clipGroups: PortalCinematicGroup[];
  series: PortalCinematicSeries[];
  chapters: PortalCinematicChapter[];
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EDITION_SLUG_PATTERN = /^\d{4}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DISCLOSURE_LEVELS = new Set<TripDisclosureLevel>(['documentary', 'retelling', 'atmosphere', 'pre-trip-concept']);
const COLOR_SCHEMES = new Set<TripColorScheme>(['light', 'dark']);
const LABEL_ALIGNS = new Set<TripLabelAlign>(['nw', 'ne', 'sw', 'se']);
const PILL_POSITIONS = new Set<TripPillPosition>(['top-left', 'top-right', 'bottom-left', 'bottom-right']);
const LINK_ICONS = new Set<TripLinkIcon>(['map', 'food', 'calendar', 'check', 'film', 'compass', 'book']);
const TOPIC_ICONS = new Set<TopicIcon>(['map', 'food', 'mountain', 'city', 'check', 'review']);
const CLIP_STATUSES = new Set<CinematicClipStatus>(['accepted', 'revision_required']);
const CHAPTER_STATUSES = new Set<CinematicChapterStatus>(['accepted', 'atmosphere', 'concept']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid config: "${field}" must be a non-empty string`);
  }
  return value;
}

function assertOptionalString(value: unknown, field: string): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new Error(`Invalid config: "${field}" must be a string when provided`);
  }
  return value.trim();
}

function assertStringArray(value: unknown, field: string, minLength = 1): string[] {
  if (!Array.isArray(value) || value.length < minLength) {
    throw new Error(`Invalid config: "${field}" must be an array with at least ${minLength} item(s)`);
  }
  return value.map((item, idx) => assertNonEmptyString(item, `${field}[${idx}]`));
}

function assertFiniteNumber(value: unknown, field: string, min?: number, max?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid config: "${field}" must be a finite number`);
  }
  if (min !== undefined && value < min) {
    throw new Error(`Invalid config: "${field}" must be >= ${min} (received ${value})`);
  }
  if (max !== undefined && value > max) {
    throw new Error(`Invalid config: "${field}" must be <= ${max} (received ${value})`);
  }
  return value;
}

function assertIsoDate(value: unknown, field: string): string {
  const str = assertNonEmptyString(value, field);
  if (!ISO_DATE_PATTERN.test(str)) {
    throw new Error(`Invalid config: "${field}" must use ISO YYYY-MM-DD format (received "${str}")`);
  }
  const [year, month, day] = str.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(`Invalid config: "${field}" is not a valid calendar date ("${str}")`);
  }
  return str;
}

function assertPublicPath(value: unknown, field: string): string {
  const str = assertNonEmptyString(value, field);
  if (!str.startsWith('/assets/')) {
    throw new Error(`Invalid config: "${field}" must start with "/assets/" (received "${str}")`);
  }
  return str;
}

function validateResponsiveImage(raw: unknown, field: string): ResponsiveImageAsset {
  if (!isRecord(raw)) {
    throw new Error(`Invalid config: "${field}" must be an object`);
  }
  const src = assertPublicPath(raw.src, `${field}.src`);
  const srcSet = assertNonEmptyString(raw.srcSet, `${field}.srcSet`);
  const candidates = srcSet.split(',').map((entry) => entry.trim()).filter(Boolean);
  if (candidates.length === 0) {
    throw new Error(`Invalid config: "${field}.srcSet" must include at least one source candidate`);
  }
  for (const candidate of candidates) {
    const [candidatePath, descriptor] = candidate.split(/\s+/);
    if (!candidatePath?.startsWith('/assets/') || !descriptor) {
      throw new Error(`Invalid config: "${field}.srcSet" has malformed candidate "${candidate}"`);
    }
  }
  return {
    src,
    srcSet,
    width: assertFiniteNumber(raw.width, `${field}.width`, 1),
    height: assertFiniteNumber(raw.height, `${field}.height`, 1),
    alt: assertNonEmptyString(raw.alt, `${field}.alt`)
  };
}

function validateClipConfig(raw: unknown, field: string): TripCinematicClipConfig {
  if (!isRecord(raw)) {
    throw new Error(`Invalid config: "${field}" must be an object`);
  }
  const status = assertNonEmptyString(raw.status, `${field}.status`) as CinematicClipStatus;
  if (!CLIP_STATUSES.has(status)) {
    throw new Error(`Invalid config: "${field}.status" must be "accepted" or "revision_required"`);
  }
  return {
    id: assertNonEmptyString(raw.id, `${field}.id`),
    code: assertNonEmptyString(raw.code, `${field}.code`),
    eyebrow: assertNonEmptyString(raw.eyebrow, `${field}.eyebrow`),
    title: assertNonEmptyString(raw.title, `${field}.title`),
    description: assertNonEmptyString(raw.description, `${field}.description`),
    disclosure: assertOptionalString(raw.disclosure, `${field}.disclosure`),
    video: assertPublicPath(raw.video, `${field}.video`),
    mobileVideo: assertPublicPath(raw.mobileVideo, `${field}.mobileVideo`),
    poster: assertPublicPath(raw.poster, `${field}.poster`),
    status
  };
}

export function isEditionSlug(slug: string): boolean {
  return EDITION_SLUG_PATTERN.test(slug);
}

export function validatePortalConfig(raw: unknown): PortalConfig {
  if (!isRecord(raw)) {
    throw new Error('Invalid portal.config.json: root must be an object');
  }
  if (raw.schemaVersion !== 1) {
    throw new Error('Invalid portal.config.json: schemaVersion must be 1');
  }
  if (!isRecord(raw.brand)) {
    throw new Error('Invalid portal.config.json: brand must be an object');
  }
  if (!isRecord(raw.media)) {
    throw new Error('Invalid portal.config.json: media must be an object');
  }
  if (!Array.isArray(raw.topics) || raw.topics.length === 0) {
    throw new Error('Invalid portal.config.json: topics must be a non-empty array');
  }
  if (!isRecord(raw.portalCinematic)) {
    throw new Error('Invalid portal.config.json: portalCinematic must be an object');
  }

  const topics: PortalTopicConfig[] = raw.topics.map((topic, index) => {
    if (!isRecord(topic)) {
      throw new Error(`Invalid portal.config.json: topics[${index}] must be an object`);
    }
    const icon = assertNonEmptyString(topic.icon, `topics[${index}].icon`) as TopicIcon;
    if (!TOPIC_ICONS.has(icon)) {
      throw new Error(`Invalid portal.config.json: topics[${index}].icon "${icon}" is unsupported`);
    }
    return {
      label: assertNonEmptyString(topic.label, `topics[${index}].label`),
      description: assertNonEmptyString(topic.description, `topics[${index}].description`),
      icon,
      filterKey: assertNonEmptyString(topic.filterKey, `topics[${index}].filterKey`),
      image: assertPublicPath(topic.image, `topics[${index}].image`),
      imageSrcSet: assertNonEmptyString(topic.imageSrcSet, `topics[${index}].imageSrcSet`),
      imageWidth: assertFiniteNumber(topic.imageWidth, `topics[${index}].imageWidth`, 1),
      imageHeight: assertFiniteNumber(topic.imageHeight, `topics[${index}].imageHeight`, 1)
    };
  });

  const clipsRaw = raw.portalCinematic.clips;
  if (!Array.isArray(clipsRaw)) {
    throw new Error('Invalid portal.config.json: portalCinematic.clips must be an array');
  }

  return {
    schemaVersion: 1,
    brand: {
      name: assertNonEmptyString(raw.brand.name, 'brand.name'),
      englishTitle: assertNonEmptyString(raw.brand.englishTitle, 'brand.englishTitle'),
      seal: assertNonEmptyString(raw.brand.seal, 'brand.seal'),
      eyebrow: assertNonEmptyString(raw.brand.eyebrow, 'brand.eyebrow'),
      lede: assertNonEmptyString(raw.brand.lede, 'brand.lede'),
      colophon: assertNonEmptyString(raw.brand.colophon, 'brand.colophon'),
      origin: assertNonEmptyString(raw.brand.origin, 'brand.origin')
    },
    defaultFeaturedSlug: assertNonEmptyString(raw.defaultFeaturedSlug, 'defaultFeaturedSlug'),
    media: {
      heroDesktop: assertPublicPath(raw.media.heroDesktop, 'media.heroDesktop'),
      heroMobile: assertPublicPath(raw.media.heroMobile, 'media.heroMobile'),
      paperTexture: assertPublicPath(raw.media.paperTexture, 'media.paperTexture'),
      overviewMap: validateResponsiveImage(raw.media.overviewMap, 'media.overviewMap')
    },
    filterPresets: assertStringArray(raw.filterPresets, 'filterPresets', 1),
    topics,
    portalCinematic: {
      groupLabel: assertNonEmptyString(raw.portalCinematic.groupLabel, 'portalCinematic.groupLabel'),
      clips: clipsRaw.map((clip, i) => validateClipConfig(clip, `portalCinematic.clips[${i}]`))
    }
  };
}

export function validateTripConfig(raw: unknown, expectedSlug?: string): TripConfig {
  if (!isRecord(raw)) {
    throw new Error('Invalid trip config: root must be an object');
  }
  if (raw.schemaVersion !== 1) {
    throw new Error('Invalid trip config: schemaVersion must be 1');
  }

  const slug = assertNonEmptyString(raw.slug, 'slug');
  if (!EDITION_SLUG_PATTERN.test(slug)) {
    throw new Error(
      `Invalid trip config: slug "${slug}" must use edition format YYYY-MM-<place> (or YYYY-MM-<place>-<theme>)`
    );
  }
  if (expectedSlug && slug !== expectedSlug) {
    throw new Error(`Invalid trip config: slug "${slug}" does not match folder name "${expectedSlug}"`);
  }

  let legacySlugAliases: string[] | undefined;
  if (raw.legacySlugAliases !== undefined) {
    legacySlugAliases = assertStringArray(raw.legacySlugAliases, `${slug}.legacySlugAliases`, 0);
    for (const alias of legacySlugAliases) {
      if (!SLUG_PATTERN.test(alias)) {
        throw new Error(`Invalid trip config: legacySlugAliases entry "${alias}" must match ${SLUG_PATTERN}`);
      }
      if (alias === slug) {
        throw new Error(`Invalid trip config: legacySlugAliases cannot duplicate canonical slug "${slug}"`);
      }
    }
  }

  const id = assertNonEmptyString(raw.id, `${slug}.id`);
  if (typeof raw.enabled !== 'boolean') {
    throw new Error(`Invalid trip config: "${slug}.enabled" must be boolean`);
  }

  if (!isRecord(raw.destination)) {
    throw new Error(`Invalid trip config: "${slug}.destination" must be an object`);
  }
  const destId = assertNonEmptyString(raw.destination.id, `${slug}.destination.id`);
  if (!SLUG_PATTERN.test(destId)) {
    throw new Error(`Invalid trip config: "${slug}.destination.id" "${destId}" must be a lowercase slug`);
  }
  const destination: TripDestination = {
    id: destId,
    name: assertNonEmptyString(raw.destination.name, `${slug}.destination.name`),
    region: assertNonEmptyString(raw.destination.region, `${slug}.destination.region`),
    country: typeof raw.destination.country === 'string' && raw.destination.country.trim().length > 0
      ? raw.destination.country
      : undefined
  };

  if (!isRecord(raw.catalog)) {
    throw new Error(`Invalid trip config: "${slug}.catalog" must be an object`);
  }
  const startDate = assertIsoDate(raw.catalog.startDate, `${slug}.catalog.startDate`);
  const endDate = assertIsoDate(raw.catalog.endDate, `${slug}.catalog.endDate`);
  if (endDate < startDate) {
    throw new Error(`Invalid trip config: "${slug}" endDate (${endDate}) cannot precede startDate (${startDate})`);
  }

  const catalogRegion = assertNonEmptyString(raw.catalog.region, `${slug}.catalog.region`);
  if (catalogRegion !== destination.region) {
    throw new Error(
      `Invalid trip config: "${slug}" catalog.region ("${catalogRegion}") must match destination.region ("${destination.region}")`
    );
  }

  const primaryTheme = assertNonEmptyString(raw.catalog.theme, `${slug}.catalog.theme`);
  const rawThemes = raw.catalog.themes !== undefined
    ? assertStringArray(raw.catalog.themes, `${slug}.catalog.themes`, 1)
    : [primaryTheme];
  const normalizedThemes = Array.from(new Set([primaryTheme, ...rawThemes]));

  let disclosureLevel: TripDisclosureLevel = 'atmosphere';
  let routePreviewText = '';
  let badgeText: string | undefined;
  let isPreTrip: boolean | undefined;
  if (raw.disclosure !== undefined) {
    if (!isRecord(raw.disclosure)) {
      throw new Error(`Invalid trip config: "${slug}.disclosure" must be an object`);
    }
    if (raw.disclosure.level !== undefined) {
      const candidate = assertNonEmptyString(raw.disclosure.level, `${slug}.disclosure.level`) as TripDisclosureLevel;
      if (!DISCLOSURE_LEVELS.has(candidate)) {
        throw new Error(`Invalid trip config: "${slug}.disclosure.level" "${candidate}" is unsupported`);
      }
      disclosureLevel = candidate;
    }
    routePreviewText = assertOptionalString(raw.disclosure.routePreviewText, `${slug}.disclosure.routePreviewText`);
    badgeText = typeof raw.disclosure.badgeText === 'string' && raw.disclosure.badgeText.trim().length > 0
      ? raw.disclosure.badgeText.trim()
      : undefined;
    isPreTrip = typeof raw.disclosure.isPreTrip === 'boolean' ? raw.disclosure.isPreTrip : undefined;
  }

  if (!isRecord(raw.theme)) {
    throw new Error(`Invalid trip config: "${slug}.theme" must be an object`);
  }
  const colorScheme = assertNonEmptyString(raw.theme.colorScheme, `${slug}.theme.colorScheme`) as TripColorScheme;
  if (!COLOR_SCHEMES.has(colorScheme)) {
    throw new Error(`Invalid trip config: "${slug}.theme.colorScheme" must be "light" or "dark"`);
  }

  if (!isRecord(raw.media)) {
    throw new Error(`Invalid trip config: "${slug}.media" must be an object`);
  }
  const cover = validateResponsiveImage(raw.media.cover, `${slug}.media.cover`);
  const routePreview = validateResponsiveImage(raw.media.routePreview, `${slug}.media.routePreview`);

  if (!isRecord(raw.atlas) || !isRecord(raw.atlas.coordinates)) {
    throw new Error(`Invalid trip config: "${slug}.atlas.coordinates" must be an object`);
  }
  const coordX = assertFiniteNumber(raw.atlas.coordinates.x, `${slug}.atlas.coordinates.x`, 0, 100);
  const coordY = assertFiniteNumber(raw.atlas.coordinates.y, `${slug}.atlas.coordinates.y`, 0, 100);
  let labelAlign: TripLabelAlign | undefined;
  if (raw.atlas.labelAlign !== undefined) {
    const candidate = assertNonEmptyString(raw.atlas.labelAlign, `${slug}.atlas.labelAlign`) as TripLabelAlign;
    if (!LABEL_ALIGNS.has(candidate)) {
      throw new Error(`Invalid trip config: "${slug}.atlas.labelAlign" must be nw|ne|sw|se`);
    }
    labelAlign = candidate;
  }
  let heroPin: { x: number; y: number } | undefined;
  if (raw.atlas.heroPin !== undefined) {
    if (!isRecord(raw.atlas.heroPin)) {
      throw new Error(`Invalid trip config: "${slug}.atlas.heroPin" must be an object`);
    }
    heroPin = {
      x: assertFiniteNumber(raw.atlas.heroPin.x, `${slug}.atlas.heroPin.x`, 0, 100),
      y: assertFiniteNumber(raw.atlas.heroPin.y, `${slug}.atlas.heroPin.y`, 0, 100)
    };
  }

  if (!Array.isArray(raw.links) || raw.links.length === 0) {
    throw new Error(`Invalid trip config: "${slug}.links" must be a non-empty array`);
  }
  const links: TripDeepLink[] = raw.links.map((link, idx) => {
    if (!isRecord(link)) {
      throw new Error(`Invalid trip config: "${slug}.links[${idx}]" must be an object`);
    }
    const icon = assertNonEmptyString(link.icon, `${slug}.links[${idx}].icon`) as TripLinkIcon;
    if (!LINK_ICONS.has(icon)) {
      throw new Error(`Invalid trip config: "${slug}.links[${idx}].icon" "${icon}" is unsupported`);
    }
    const kind = assertNonEmptyString(link.kind, `${slug}.links[${idx}].kind`);
    if (kind !== 'primary' && kind !== 'deep-link') {
      throw new Error(`Invalid trip config: "${slug}.links[${idx}].kind" must be "primary" or "deep-link"`);
    }
    if (typeof link.path !== 'string') {
      throw new Error(`Invalid trip config: "${slug}.links[${idx}].path" must be a string`);
    }
    if (/^https?:\/\//i.test(link.path)) {
      throw new Error(`Invalid trip config: "${slug}.links[${idx}].path" must be relative, not an absolute URL`);
    }
    return {
      label: assertNonEmptyString(link.label, `${slug}.links[${idx}].label`),
      path: link.path,
      icon,
      kind
    };
  });

  if (!isRecord(raw.site)) {
    throw new Error(`Invalid trip config: "${slug}.site" must be an object`);
  }
  const siteMode = assertNonEmptyString(raw.site.mode, `${slug}.site.mode`);
  if (siteMode !== 'mounted' && siteMode !== 'external') {
    throw new Error(`Invalid trip config: "${slug}.site.mode" must be "mounted" or "external"`);
  }
  if (siteMode === 'external') {
    assertNonEmptyString(raw.site.externalUrl, `${slug}.site.externalUrl`);
  }
  if (raw.site.git !== undefined) {
    if (!isRecord(raw.site.git)) {
      throw new Error(`Invalid trip config: "${slug}.site.git" must be an object`);
    }
    assertNonEmptyString(raw.site.git.repo, `${slug}.site.git.repo`);
    const gitRef = assertNonEmptyString(raw.site.git.ref, `${slug}.site.git.ref`);
    if (/^[0-9a-f]{7,39}$/i.test(gitRef)) {
      throw new Error(
        `Invalid trip config: "${slug}.site.git.ref" ("${gitRef}") must be a full 40-char commit SHA, branch, or tag (GitHub shallow fetch rejects abbreviated SHAs)`
      );
    }
  }
  if (raw.site.bridge !== undefined) {
    if (!isRecord(raw.site.bridge)) {
      throw new Error(`Invalid trip config: "${slug}.site.bridge" must be an object`);
    }
    if (raw.site.bridge.returnPillPosition !== undefined) {
      const pos = assertNonEmptyString(raw.site.bridge.returnPillPosition, `${slug}.site.bridge.returnPillPosition`) as TripPillPosition;
      if (!PILL_POSITIONS.has(pos)) {
        throw new Error(`Invalid trip config: "${slug}.site.bridge.returnPillPosition" "${pos}" is unsupported`);
      }
    }
    if (raw.site.bridge.mobileOffsetBottom !== undefined) {
      assertFiniteNumber(raw.site.bridge.mobileOffsetBottom, `${slug}.site.bridge.mobileOffsetBottom`, 0, 240);
    }
    if (raw.site.bridge.mobileOffsetTop !== undefined) {
      assertFiniteNumber(raw.site.bridge.mobileOffsetTop, `${slug}.site.bridge.mobileOffsetTop`, 0, 240);
    }
  }

  let cinematic: TripCinematicConfig | undefined;
  if (raw.cinematic !== undefined) {
    if (!isRecord(raw.cinematic)) {
      throw new Error(`Invalid trip config: "${slug}.cinematic" must be an object`);
    }
    let chapter: TripCinematicChapterConfig | undefined;
    if (raw.cinematic.chapter !== undefined) {
      if (!isRecord(raw.cinematic.chapter)) {
        throw new Error(`Invalid trip config: "${slug}.cinematic.chapter" must be an object`);
      }
      const status = assertNonEmptyString(raw.cinematic.chapter.status, `${slug}.cinematic.chapter.status`) as CinematicChapterStatus;
      if (!CHAPTER_STATUSES.has(status)) {
        throw new Error(`Invalid trip config: "${slug}.cinematic.chapter.status" "${status}" is unsupported`);
      }
      chapter = {
        id: assertNonEmptyString(raw.cinematic.chapter.id, `${slug}.cinematic.chapter.id`),
        eyebrow: assertNonEmptyString(raw.cinematic.chapter.eyebrow, `${slug}.cinematic.chapter.eyebrow`),
        title: assertNonEmptyString(raw.cinematic.chapter.title, `${slug}.cinematic.chapter.title`),
        description: assertNonEmptyString(raw.cinematic.chapter.description, `${slug}.cinematic.chapter.description`),
        desktopImage: assertPublicPath(raw.cinematic.chapter.desktopImage, `${slug}.cinematic.chapter.desktopImage`),
        mobileImage: assertPublicPath(raw.cinematic.chapter.mobileImage, `${slug}.cinematic.chapter.mobileImage`),
        poster: assertPublicPath(raw.cinematic.chapter.poster, `${slug}.cinematic.chapter.poster`),
        imageAlt: assertNonEmptyString(raw.cinematic.chapter.imageAlt, `${slug}.cinematic.chapter.imageAlt`),
        linkLabel: assertNonEmptyString(raw.cinematic.chapter.linkLabel, `${slug}.cinematic.chapter.linkLabel`),
        status,
        disclosure: assertOptionalString(raw.cinematic.chapter.disclosure, `${slug}.cinematic.chapter.disclosure`)
      };
    }
    const rawClips = Array.isArray(raw.cinematic.clips) ? raw.cinematic.clips : [];
    cinematic = {
      groupLabel: assertNonEmptyString(raw.cinematic.groupLabel, `${slug}.cinematic.groupLabel`),
      plannedClips: assertFiniteNumber(raw.cinematic.plannedClips, `${slug}.cinematic.plannedClips`, 0),
      chapter,
      clips: rawClips.map((clip, i) => validateClipConfig(clip, `${slug}.cinematic.clips[${i}]`))
    };
  }

  if (!isRecord(raw.source)) {
    throw new Error(`Invalid trip config: "${slug}.source" must be an object`);
  }

  return {
    schemaVersion: 1,
    slug,
    legacySlugAliases,
    id,
    enabled: raw.enabled,
    order: typeof raw.order === 'number' ? raw.order : undefined,
    destination,
    catalog: {
      title: assertNonEmptyString(raw.catalog.title, `${slug}.catalog.title`),
      localTitle: assertNonEmptyString(raw.catalog.localTitle, `${slug}.catalog.localTitle`),
      coverDisplayLines: raw.catalog.coverDisplayLines !== undefined
        ? assertStringArray(raw.catalog.coverDisplayLines, `${slug}.catalog.coverDisplayLines`, 1)
        : undefined,
      editionLabel: typeof raw.catalog.editionLabel === 'string' && raw.catalog.editionLabel.trim().length > 0
        ? raw.catalog.editionLabel
        : undefined,
      subtitle: assertNonEmptyString(raw.catalog.subtitle, `${slug}.catalog.subtitle`),
      startDate,
      endDate,
      displayDate: assertNonEmptyString(raw.catalog.displayDate, `${slug}.catalog.displayDate`),
      durationLabel: assertNonEmptyString(raw.catalog.durationLabel, `${slug}.catalog.durationLabel`),
      region: catalogRegion,
      theme: primaryTheme,
      themes: normalizedThemes,
      tags: assertStringArray(raw.catalog.tags, `${slug}.catalog.tags`, 1),
      places: assertStringArray(raw.catalog.places, `${slug}.catalog.places`, 1),
      route: assertNonEmptyString(raw.catalog.route, `${slug}.catalog.route`),
      compactRoute: assertNonEmptyString(raw.catalog.compactRoute, `${slug}.catalog.compactRoute`),
      summary: assertNonEmptyString(raw.catalog.summary, `${slug}.catalog.summary`)
    },
    disclosure: {
      level: disclosureLevel,
      routePreviewText,
      badgeText,
      isPreTrip
    },
    theme: {
      accent: assertNonEmptyString(raw.theme.accent, `${slug}.theme.accent`),
      accentSoft: assertNonEmptyString(raw.theme.accentSoft, `${slug}.theme.accentSoft`),
      surface: assertNonEmptyString(raw.theme.surface, `${slug}.theme.surface`),
      ink: assertNonEmptyString(raw.theme.ink, `${slug}.theme.ink`),
      colorScheme,
      badgeTone: typeof raw.theme.badgeTone === 'string' ? (raw.theme.badgeTone as TripBadgeTone) : undefined
    },
    media: {
      cover,
      routePreview
    },
    atlas: {
      label: assertNonEmptyString(raw.atlas.label, `${slug}.atlas.label`),
      timelineTitle: assertNonEmptyString(raw.atlas.timelineTitle, `${slug}.atlas.timelineTitle`),
      coordinates: {
        x: coordX,
        y: coordY,
        lat: typeof raw.atlas.coordinates.lat === 'number' ? raw.atlas.coordinates.lat : undefined,
        lng: typeof raw.atlas.coordinates.lng === 'number' ? raw.atlas.coordinates.lng : undefined
      },
      labelAlign,
      heroPin,
      stops: assertStringArray(raw.atlas.stops, `${slug}.atlas.stops`, 1)
    },
    links,
    cinematic,
    source: {
      dateEvidence: assertNonEmptyString(raw.source.dateEvidence, `${slug}.source.dateEvidence`)
    },
    site: raw.site as TripSiteDeployConfig
  };
}

export function validateTripCollection(portal: PortalConfig, trips: TripConfig[]): void {
  const seenRouteKeys = new Map<string, string>();
  const seenIds = new Set<string>();
  const seenClipIds = new Set<string>();
  const seenClipCodes = new Set<string>();
  const seenChapterIds = new Set<string>();

  for (const clip of portal.portalCinematic.clips) {
    if (seenClipIds.has(clip.id)) {
      throw new Error(`Duplicate cinematic clip id "${clip.id}"`);
    }
    if (seenClipCodes.has(clip.code)) {
      throw new Error(`Duplicate cinematic clip code "${clip.code}"`);
    }
    seenClipIds.add(clip.id);
    seenClipCodes.add(clip.code);
  }

  for (const trip of trips) {
    if (seenRouteKeys.has(trip.slug)) {
      throw new Error(`Duplicate trip slug "${trip.slug}" (conflicts with "${seenRouteKeys.get(trip.slug)}")`);
    }
    seenRouteKeys.set(trip.slug, trip.slug);

    for (const alias of trip.legacySlugAliases ?? []) {
      if (seenRouteKeys.has(alias)) {
        throw new Error(`Duplicate legacy slug alias "${alias}" (conflicts with "${seenRouteKeys.get(alias)}")`);
      }
      seenRouteKeys.set(alias, trip.slug);
    }

    if (seenIds.has(trip.id)) {
      throw new Error(`Duplicate trip id "${trip.id}"`);
    }
    seenIds.add(trip.id);

    if (trip.cinematic?.chapter) {
      if (seenChapterIds.has(trip.cinematic.chapter.id)) {
        throw new Error(`Duplicate cinematic chapter id "${trip.cinematic.chapter.id}"`);
      }
      seenChapterIds.add(trip.cinematic.chapter.id);
    }

    for (const clip of trip.cinematic?.clips ?? []) {
      if (seenClipIds.has(clip.id)) {
        throw new Error(`Duplicate cinematic clip id "${clip.id}"`);
      }
      if (seenClipCodes.has(clip.code)) {
        throw new Error(`Duplicate cinematic clip code "${clip.code}"`);
      }
      seenClipIds.add(clip.id);
      seenClipCodes.add(clip.code);
    }
  }
}

export function sanitizeTripForClient(
  trip: TripConfig,
  visitMeta: {
    visitIndex: number;
    destinationVisitCount: number;
    regionVisitIndex: number;
    regionVisitCount: number;
  } = { visitIndex: 1, destinationVisitCount: 1, regionVisitIndex: 1, regionVisitCount: 1 }
): PortalTrip {
  const mountPath = trip.site.mode === 'mounted'
    ? normalizeTripMountPath(trip.slug)
    : trip.site.externalUrl!;
  const resolveOpts = { mode: trip.site.mode, externalUrl: trip.site.externalUrl };
  const resolvedLinks: TripResolvedLink[] = trip.links.map((link) => ({
    ...link,
    href: resolveTripHref(trip.slug, link.path, resolveOpts)
  }));

  const bridge: TripBridgeConfig = {
    enabled: trip.site.bridge?.enabled ?? true,
    returnPillPosition: trip.site.bridge?.returnPillPosition ?? 'bottom-left',
    mobileOffsetBottom: trip.site.bridge?.mobileOffsetBottom,
    mobileOffsetTop: trip.site.bridge?.mobileOffsetTop
  };

  return {
    slug: trip.slug,
    legacySlugAliases: [...(trip.legacySlugAliases ?? [])],
    id: trip.id,
    mountPath,
    siteMode: trip.site.mode,
    subPages: [...(trip.site.subPages ?? [])],
    destination: { ...trip.destination },
    visitIndex: visitMeta.visitIndex,
    destinationVisitCount: visitMeta.destinationVisitCount,
    regionVisitIndex: visitMeta.regionVisitIndex,
    regionVisitCount: visitMeta.regionVisitCount,
    catalog: {
      ...trip.catalog,
      coverDisplayLines: trip.catalog.coverDisplayLines ? [...trip.catalog.coverDisplayLines] : undefined,
      themes: [...trip.catalog.themes],
      tags: [...trip.catalog.tags],
      places: [...trip.catalog.places]
    },
    disclosure: { ...trip.disclosure },
    theme: { ...trip.theme },
    media: {
      cover: { ...trip.media.cover },
      routePreview: { ...trip.media.routePreview }
    },
    atlas: {
      ...trip.atlas,
      coordinates: { ...trip.atlas.coordinates },
      heroPin: trip.atlas.heroPin ? { ...trip.atlas.heroPin } : undefined,
      stops: [...trip.atlas.stops]
    },
    links: resolvedLinks,
    bridge,
    cinematic: trip.cinematic
      ? {
          groupLabel: trip.cinematic.groupLabel,
          plannedClips: trip.cinematic.plannedClips,
          chapter: trip.cinematic.chapter
            ? {
                ...trip.cinematic.chapter,
                tripSlug: trip.slug,
                tripId: trip.id,
                href: resolveTripHref(trip.slug, '', resolveOpts)
              }
            : undefined,
          clips: trip.cinematic.clips.map((clip) => ({
            ...clip,
            site: trip.slug,
            tripSlug: trip.slug
          }))
        }
      : undefined
  };
}

function buildFacets(trips: PortalTrip[]): PortalFacets {
  const destMap = new Map<string, RegistryFacetItem>();
  const regionMap = new Map<string, RegistryFacetItem>();
  const themeMap = new Map<string, RegistryFacetItem>();
  const yearMap = new Map<string, RegistryFacetItem>();

  for (const trip of trips) {
    const dest = destMap.get(trip.destination.id);
    if (dest) {
      dest.count += 1;
      dest.tripSlugs.push(trip.slug);
    } else {
      destMap.set(trip.destination.id, {
        id: trip.destination.id,
        label: trip.destination.name,
        region: trip.destination.region,
        count: 1,
        tripSlugs: [trip.slug]
      });
    }

    const reg = regionMap.get(trip.destination.region);
    if (reg) {
      reg.count += 1;
      reg.tripSlugs.push(trip.slug);
    } else {
      regionMap.set(trip.destination.region, {
        id: trip.destination.region,
        label: trip.destination.region,
        count: 1,
        tripSlugs: [trip.slug]
      });
    }

    const normalizedTripThemes = new Set(
      trip.catalog.themes.map((t) => (t === '美食地图' ? '美食' : t))
    );
    for (const themeLabel of normalizedTripThemes) {
      const existing = themeMap.get(themeLabel);
      if (existing) {
        existing.count += 1;
        existing.tripSlugs.push(trip.slug);
      } else {
        themeMap.set(themeLabel, {
          id: themeLabel,
          label: themeLabel,
          count: 1,
          tripSlugs: [trip.slug]
        });
      }
    }

    const year = trip.catalog.startDate.slice(0, 4);
    const yr = yearMap.get(year);
    if (yr) {
      yr.count += 1;
      yr.tripSlugs.push(trip.slug);
    } else {
      yearMap.set(year, {
        id: year,
        label: `${year} 年`,
        count: 1,
        tripSlugs: [trip.slug]
      });
    }
  }

  return {
    destinations: Array.from(destMap.values()),
    regions: Array.from(regionMap.values()),
    themes: Array.from(themeMap.values()),
    years: Array.from(yearMap.values()).sort((a, b) => a.id.localeCompare(b.id))
  };
}

export function buildPortalRegistryPayload(
  rawPortal: unknown,
  rawTrips: Array<{ slug?: string; config: unknown }>
): PortalRegistryPayload {
  const portal = validatePortalConfig(rawPortal);
  const validatedTrips = rawTrips.map((entry) => validateTripConfig(entry.config, entry.slug));
  validateTripCollection(portal, validatedTrips);

  const enabledTrips = validatedTrips
    .filter((trip) => trip.enabled)
    .sort((a, b) => {
      const dateCmp = a.catalog.startDate.localeCompare(b.catalog.startDate);
      if (dateCmp !== 0) return dateCmp;
      return (a.order ?? 0) - (b.order ?? 0) || a.slug.localeCompare(b.slug);
    });

  // Compute repeat-visit chronological indices by destination.id and destination.region
  const destTotals = new Map<string, number>();
  const regionTotals = new Map<string, number>();
  for (const trip of enabledTrips) {
    destTotals.set(trip.destination.id, (destTotals.get(trip.destination.id) ?? 0) + 1);
    regionTotals.set(trip.destination.region, (regionTotals.get(trip.destination.region) ?? 0) + 1);
  }

  const destRunning = new Map<string, number>();
  const regionRunning = new Map<string, number>();

  const trips = enabledTrips.map((trip) => {
    const visitIndex = (destRunning.get(trip.destination.id) ?? 0) + 1;
    destRunning.set(trip.destination.id, visitIndex);
    const regionVisitIndex = (regionRunning.get(trip.destination.region) ?? 0) + 1;
    regionRunning.set(trip.destination.region, regionVisitIndex);

    return sanitizeTripForClient(trip, {
      visitIndex,
      destinationVisitCount: destTotals.get(trip.destination.id) ?? 1,
      regionVisitIndex,
      regionVisitCount: regionTotals.get(trip.destination.region) ?? 1
    });
  });

  const facets = buildFacets(trips);

  const filterSet = new Set<string>(portal.filterPresets);
  for (const trip of trips) {
    filterSet.add(trip.destination.region);
    for (const theme of trip.catalog.themes) {
      filterSet.add(theme === '美食地图' ? '美食' : theme);
    }
  }

  const portalClips: PortalCinematicClip[] = portal.portalCinematic.clips.map((clip) => ({
    ...clip,
    site: 'portal'
  }));

  const tripClips: PortalCinematicClip[] = trips.flatMap((trip) => trip.cinematic?.clips ?? []);
  const clips = [...portalClips, ...tripClips];
  const acceptedClips = clips.filter((clip) => clip.status === 'accepted');

  const clipGroups: PortalCinematicGroup[] = [
    { id: 'portal', label: portal.portalCinematic.groupLabel },
    ...trips
      .filter((trip) => trip.cinematic && trip.cinematic.clips.length > 0)
      .map((trip) => ({
        id: trip.slug,
        label: trip.cinematic!.groupLabel
      }))
  ];

  const series: PortalCinematicSeries[] = trips
    .filter((trip) => trip.cinematic && trip.cinematic.plannedClips > 0)
    .map((trip) => ({
      id: trip.slug,
      label: trip.cinematic!.groupLabel,
      plannedClips: trip.cinematic!.plannedClips
    }));

  const chapters: PortalCinematicChapter[] = trips
    .map((trip) => trip.cinematic?.chapter)
    .filter((chapter): chapter is PortalCinematicChapter => Boolean(chapter));

  return {
    portal,
    trips,
    facets,
    filterLabels: Array.from(filterSet),
    clips,
    acceptedClips,
    clipGroups,
    series,
    chapters
  };
}
