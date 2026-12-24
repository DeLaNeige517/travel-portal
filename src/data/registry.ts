import registryPayload from 'virtual:portal-registry';
import type {
  PortalCinematicChapter,
  PortalCinematicClip,
  PortalCinematicGroup,
  PortalCinematicSeries,
  PortalConfig,
  PortalFacets,
  PortalRegistryPayload,
  PortalTopicConfig,
  PortalTrip,
  RegistryFacetItem,
  TripDestination
} from './tripSchema';

export const portalRegistry: PortalRegistryPayload = registryPayload;
export const portalConfig: PortalConfig = registryPayload.portal;
export const trips: PortalTrip[] = registryPayload.trips;
export const portalFacets: PortalFacets = registryPayload.facets;
export const portalTopics: PortalTopicConfig[] = registryPayload.portal.topics;
export const portalFilterLabels: string[] = registryPayload.filterLabels;
export const allCinematicClips: PortalCinematicClip[] = registryPayload.clips;
export const acceptedPortalClips: PortalCinematicClip[] = registryPayload.acceptedClips;
export const portalClipGroups: PortalCinematicGroup[] = registryPayload.clipGroups;
export const portalCinematicSeries: PortalCinematicSeries[] = registryPayload.series;
export const portalCinematicChapters: PortalCinematicChapter[] = registryPayload.chapters;

export function getTripBySlug(slugOrAlias: string): PortalTrip | undefined {
  return trips.find(
    (trip) => trip.slug === slugOrAlias || trip.legacySlugAliases.includes(slugOrAlias)
  );
}

export function getTripById(id: string): PortalTrip | undefined {
  return trips.find((trip) => trip.id === id);
}

export function getTripsByDestination(destinationId: string): PortalTrip[] {
  return trips.filter((trip) => trip.destination.id === destinationId);
}

export function getTripsByRegion(region: string): PortalTrip[] {
  return trips.filter((trip) => trip.destination.region === region);
}

export function getDefaultFeaturedTrip(): PortalTrip {
  return getTripBySlug(portalConfig.defaultFeaturedSlug) ?? trips[0];
}

export function getAcceptedClipsBySite(siteOrAlias: string): PortalCinematicClip[] {
  if (siteOrAlias === 'portal') {
    return acceptedPortalClips.filter((clip) => clip.site === 'portal');
  }
  const resolvedTrip = getTripBySlug(siteOrAlias);
  const canonicalSite = resolvedTrip?.slug ?? siteOrAlias;
  return acceptedPortalClips.filter((clip) => clip.site === canonicalSite);
}

export function getPortalTelemetry() {
  const uniqueDestinations = new Set(trips.map((trip) => trip.destination.id));
  const uniquePlaces = new Set(trips.flatMap((trip) => trip.catalog.places));
  return {
    tripCount: trips.length,
    destinationCount: uniqueDestinations.size,
    placeCount: uniquePlaces.size,
    clipCount: acceptedPortalClips.length
  };
}

export type {
  PortalCinematicChapter,
  PortalCinematicClip,
  PortalCinematicGroup,
  PortalCinematicSeries,
  PortalConfig,
  PortalFacets,
  PortalRegistryPayload,
  PortalTopicConfig,
  PortalTrip,
  RegistryFacetItem,
  TripDestination
};
