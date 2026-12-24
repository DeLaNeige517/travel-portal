import type { FilterLabel, Journey } from '../data/journeys';

export type JourneySortOrder = 'asc' | 'desc';

export type JourneyFacetFilter = {
  region?: string;
  destinationId?: string;
  theme?: string;
  year?: string;
  query?: string;
  order?: JourneySortOrder;
};

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export function sortJourneysByStartDate(
  items: Journey[],
  order: JourneySortOrder = 'asc'
): Journey[] {
  return [...items].sort((a, b) => {
    const cmp = a.startDate.localeCompare(b.startDate);
    if (cmp !== 0) {
      return order === 'desc' ? -cmp : cmp;
    }
    return a.slug.localeCompare(b.slug);
  });
}

export function matchesTheme(journey: Journey, theme: string): boolean {
  if (!theme || theme === '全部') return true;
  if (theme === '美食' || theme === '美食地图') {
    return (
      journey.theme.includes('美食') ||
      journey.themes.some((entry) => entry.includes('美食')) ||
      journey.tags.some((tag) => tag.includes('美食'))
    );
  }
  return (
    journey.theme === theme ||
    journey.themes.includes(theme) ||
    journey.tags.includes(theme)
  );
}

export function matchesPlaceOrRegion(journey: Journey, placeOrRegion: string): boolean {
  if (!placeOrRegion || placeOrRegion === '全部') return true;
  return (
    journey.region === placeOrRegion ||
    journey.destination.id === placeOrRegion ||
    journey.destination.name === placeOrRegion ||
    journey.destination.region === placeOrRegion ||
    journey.destination.country === placeOrRegion
  );
}

export function matchesFilter(journey: Journey, filter: FilterLabel): boolean {
  if (!filter || filter === '全部') return true;
  return (
    matchesPlaceOrRegion(journey, filter) ||
    matchesTheme(journey, filter) ||
    journey.editionLabel === filter
  );
}

export function matchesSearch(journey: Journey, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const haystack = [
    journey.slug,
    ...journey.legacySlugAliases,
    journey.destination.id,
    journey.destination.name,
    journey.destination.region,
    journey.destination.country ?? '',
    journey.editionLabel ?? '',
    journey.title,
    journey.localTitle,
    journey.subtitle,
    journey.displayDate,
    journey.startDate,
    journey.endDate,
    journey.region,
    journey.theme,
    ...journey.themes,
    journey.route,
    journey.compactRoute,
    journey.summary,
    ...journey.places,
    ...journey.tags,
    ...journey.links.map((link) => link.label)
  ]
    .join(' ')
    .toLocaleLowerCase();
  return haystack.includes(q);
}

export function filterJourneys(
  items: Journey[],
  filter: FilterLabel,
  query: string,
  order: JourneySortOrder = 'asc'
): Journey[] {
  return sortJourneysByStartDate(items, order).filter(
    (journey) => matchesFilter(journey, filter) && matchesSearch(journey, query)
  );
}

export function filterJourneysByFacets(
  items: Journey[],
  facets: JourneyFacetFilter
): Journey[] {
  const {
    region = '全部',
    destinationId = '全部',
    theme = '全部',
    year = '全部',
    query = '',
    order = 'asc'
  } = facets;

  return sortJourneysByStartDate(items, order).filter((journey) => {
    if (region && region !== '全部' && journey.destination.region !== region) {
      return false;
    }
    if (destinationId && destinationId !== '全部' && journey.destination.id !== destinationId) {
      return false;
    }
    if (theme && theme !== '全部' && !matchesTheme(journey, theme)) {
      return false;
    }
    if (year && year !== '全部' && !journey.startDate.startsWith(year)) {
      return false;
    }
    return matchesSearch(journey, query);
  });
}
