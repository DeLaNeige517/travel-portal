import { describe, expect, it } from 'vitest';
import { journeys } from '../data/journeys';
import { filterJourneys, sortJourneysByStartDate } from './journeyFilters';

describe('journey portal data behavior', () => {
  it('sorts journeys by accurate source-derived start date', () => {
    const sorted = sortJourneysByStartDate(journeys);
    expect(sorted.map((journey) => journey.id)).toEqual([
      'uk-travel-journal-2026',
      'tengchong-2026',
      'yunnan-national-day-2026'
    ]);
    expect(sorted.map((journey) => journey.startDate)).toEqual(['2026-06-06', '2026-07-14', '2026-09-28']);
  });

  it('filters by region and theme labels', () => {
    expect(filterJourneys(journeys, '英国', '').map((journey) => journey.id)).toEqual(['uk-travel-journal-2026']);
    expect(filterJourneys(journeys, '美食', '').map((journey) => journey.id)).toEqual(['tengchong-2026']);
    expect(filterJourneys(journeys, '山水自然', '').map((journey) => journey.id)).toEqual(['yunnan-national-day-2026']);
  });

  it('searches title, places, route, tags, and summary', () => {
    expect(filterJourneys(journeys, '全部', 'Cornwall').map((journey) => journey.id)).toEqual(['uk-travel-journal-2026']);
    expect(filterJourneys(journeys, '全部', '热海').map((journey) => journey.id)).toEqual(['tengchong-2026']);
    expect(filterJourneys(journeys, '全部', '丽江').map((journey) => journey.id)).toEqual(['yunnan-national-day-2026']);
  });
});
