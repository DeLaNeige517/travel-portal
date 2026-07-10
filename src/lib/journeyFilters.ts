import type { FilterLabel, Journey } from '../data/journeys';

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export function sortJourneysByStartDate(items: Journey[]): Journey[] {
  return [...items].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function matchesFilter(journey: Journey, filter: FilterLabel): boolean {
  if (filter === '全部') return true;
  if (filter === '美食') return journey.tags.some((tag) => tag.includes('美食'));
  return journey.region === filter || journey.theme === filter || journey.tags.includes(filter);
}

export function matchesSearch(journey: Journey, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const haystack = [
    journey.title,
    journey.localTitle,
    journey.subtitle,
    journey.displayDate,
    journey.route,
    journey.compactRoute,
    journey.summary,
    ...journey.places,
    ...journey.tags
  ]
    .join(' ')
    .toLocaleLowerCase();
  return haystack.includes(q);
}

export function filterJourneys(items: Journey[], filter: FilterLabel, query: string): Journey[] {
  return sortJourneysByStartDate(items).filter((journey) => matchesFilter(journey, filter) && matchesSearch(journey, query));
}
