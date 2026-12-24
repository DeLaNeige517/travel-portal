import { portalFacets, portalFilterLabels, trips, type PortalTrip } from './registry';
import type { TripBridgeConfig, TripDestination, TripThemeTokens } from './tripSchema';

export type JourneyLinkKind = 'external-site' | 'primary' | 'deep-link';

export type JourneyLink = {
  label: string;
  href: string;
  path: string;
  icon: 'map' | 'food' | 'calendar' | 'check' | 'film' | 'compass' | 'book';
  kind: JourneyLinkKind;
};

export type JourneyRoutePreview = {
  image: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  disclosure: string;
};

export type Journey = {
  id: string;
  slug: string;
  legacySlugAliases: string[];
  mountPath: string;
  siteMode: 'mounted' | 'external';
  destination: TripDestination;
  visitIndex: number;
  destinationVisitCount: number;
  regionVisitIndex: number;
  regionVisitCount: number;
  title: string;
  localTitle: string;
  coverDisplayLines?: string[];
  editionLabel?: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  displayDate: string;
  durationLabel: string;
  places: string[];
  route: string;
  compactRoute: string;
  tags: string[];
  region: string;
  theme: string;
  themes: string[];
  tone: string;
  themeTokens: TripThemeTokens;
  bridge: TripBridgeConfig;
  atlas: PortalTrip['atlas'];
  disclosure: PortalTrip['disclosure'];
  coverImage: string;
  coverImageSrcSet: string;
  coverImageWidth: number;
  coverImageHeight: number;
  coverImageAlt: string;
  routePreview: JourneyRoutePreview;
  summary: string;
  links: JourneyLink[];
};

export function toJourney(trip: PortalTrip): Journey {
  return {
    id: trip.id,
    slug: trip.slug,
    legacySlugAliases: trip.legacySlugAliases,
    mountPath: trip.mountPath,
    siteMode: trip.siteMode,
    destination: trip.destination,
    visitIndex: trip.visitIndex,
    destinationVisitCount: trip.destinationVisitCount,
    regionVisitIndex: trip.regionVisitIndex,
    regionVisitCount: trip.regionVisitCount,
    title: trip.catalog.title,
    localTitle: trip.catalog.localTitle,
    coverDisplayLines: trip.catalog.coverDisplayLines,
    editionLabel: trip.catalog.editionLabel,
    subtitle: trip.catalog.subtitle,
    startDate: trip.catalog.startDate,
    endDate: trip.catalog.endDate,
    displayDate: trip.catalog.displayDate,
    durationLabel: trip.catalog.durationLabel,
    places: trip.catalog.places,
    route: trip.catalog.route,
    compactRoute: trip.catalog.compactRoute,
    tags: trip.catalog.tags,
    region: trip.catalog.region,
    theme: trip.catalog.theme,
    themes: trip.catalog.themes,
    tone: trip.destination.id,
    themeTokens: trip.theme,
    bridge: trip.bridge,
    atlas: trip.atlas,
    disclosure: trip.disclosure,
    coverImage: trip.media.cover.src,
    coverImageSrcSet: trip.media.cover.srcSet,
    coverImageWidth: trip.media.cover.width,
    coverImageHeight: trip.media.cover.height,
    coverImageAlt: trip.media.cover.alt,
    routePreview: {
      image: trip.media.routePreview.src,
      srcSet: trip.media.routePreview.srcSet,
      width: trip.media.routePreview.width,
      height: trip.media.routePreview.height,
      alt: trip.media.routePreview.alt,
      disclosure: trip.disclosure.routePreviewText
    },
    summary: trip.catalog.summary,
    links: trip.links.map((link) => ({
      label: link.label,
      href: link.href,
      path: link.path,
      icon: link.icon,
      kind: link.kind === 'primary' ? 'primary' : 'deep-link'
    }))
  };
}

export const journeys: Journey[] = trips.map(toJourney);

export const filterLabels: readonly string[] = portalFilterLabels;
export const journeyFacets = portalFacets;

export type FilterLabel = string;
