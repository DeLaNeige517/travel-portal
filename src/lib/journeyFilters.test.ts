import { describe, expect, it } from 'vitest';
import { journeys, type Journey } from '../data/journeys';
import { filterJourneys, filterJourneysByFacets, sortJourneysByStartDate } from './journeyFilters';

describe('journey portal data behavior', () => {
  it('sorts journeys chronologically (asc and desc) by ISO startDate', () => {
    const sortedAsc = sortJourneysByStartDate(journeys, 'asc');
    expect(sortedAsc.map((journey) => journey.id)).toEqual([
      'uk-travel-journal-2026',
      'tengchong-2026',
      'yunnan-national-day-2026',
      'guangzhou-new-year-2027'
    ]);
    expect(sortedAsc.map((journey) => journey.startDate)).toEqual([
      '2026-06-06',
      '2026-07-14',
      '2026-09-28',
      '2027-01-01'
    ]);

    const sortedDesc = sortJourneysByStartDate(journeys, 'desc');
    expect(sortedDesc.map((journey) => journey.id)).toEqual([
      'guangzhou-new-year-2027',
      'yunnan-national-day-2026',
      'tengchong-2026',
      'uk-travel-journal-2026'
    ]);
  });

  it('filters by open-string regions, destinations, themes, and tags', () => {
    expect(filterJourneys(journeys, '英国', '').map((journey) => journey.id)).toEqual([
      'uk-travel-journal-2026'
    ]);
    expect(filterJourneys(journeys, '广东', '').map((journey) => journey.id)).toEqual([
      'guangzhou-new-year-2027'
    ]);
    expect(filterJourneys(journeys, '广州', '').map((journey) => journey.id)).toEqual([
      'guangzhou-new-year-2027'
    ]);
    expect(filterJourneys(journeys, '美食', '').map((journey) => journey.id)).toEqual([
      'tengchong-2026',
      'guangzhou-new-year-2027'
    ]);
    expect(filterJourneys(journeys, '山水自然', '').map((journey) => journey.id)).toEqual([
      'yunnan-national-day-2026'
    ]);
    expect(filterJourneys(journeys, '城市漫游', '').map((journey) => journey.id)).toEqual([
      'uk-travel-journal-2026',
      'guangzhou-new-year-2027'
    ]);
  });

  it('supports independent faceted filtering across repeat visits to the same destination with different themes', () => {
    const gzBase = journeys.find((j) => j.slug === '2027-01-guangzhou')!;
    const gzRepeat: Journey = {
      ...gzBase,
      id: 'guangzhou-photo-2028',
      slug: '2028-05-guangzhou-photo',
      mountPath: '/trips/2028-05-guangzhou-photo/',
      visitIndex: 2,
      destinationVisitCount: 2,
      title: '广州骑楼建筑摄影志',
      localTitle: '2028 初夏广州建筑摄影志',
      editionLabel: '初夏骑楼摄影篇',
      startDate: '2028-05-12',
      endDate: '2028-05-15',
      displayDate: '2028.05.12-05.15',
      theme: '建筑摄影',
      themes: ['建筑摄影', '城市漫游'],
      tags: ['广东', '广州', '建筑摄影']
    };
    const pool = [...journeys, gzRepeat];

    // All visits to Guangzhou across years/themes
    expect(
      filterJourneysByFacets(pool, { destinationId: 'guangzhou' }).map((j) => j.slug)
    ).toEqual(['2027-01-guangzhou', '2028-05-guangzhou-photo']);

    // Filter Guangzhou specifically by theme
    expect(
      filterJourneysByFacets(pool, { destinationId: 'guangzhou', theme: '建筑摄影' }).map((j) => j.slug)
    ).toEqual(['2028-05-guangzhou-photo']);

    expect(
      filterJourneysByFacets(pool, { destinationId: 'guangzhou', theme: '美食' }).map((j) => j.slug)
    ).toEqual(['2027-01-guangzhou']);

    // Filter Yunnan region by year + theme
    expect(
      filterJourneysByFacets(pool, { region: '云南', theme: '山水自然' }).map((j) => j.slug)
    ).toEqual(['2026-09-yunnan']);

    // Filter by year
    expect(
      filterJourneysByFacets(pool, { year: '2028' }).map((j) => j.slug)
    ).toEqual(['2028-05-guangzhou-photo']);
  });

  it('searches title, destination, editionLabel, places, route, tags, deep-link labels, and summary', () => {
    expect(filterJourneys(journeys, '全部', 'Cornwall').map((journey) => journey.id)).toEqual([
      'uk-travel-journal-2026'
    ]);
    expect(filterJourneys(journeys, '全部', '热海').map((journey) => journey.id)).toEqual([
      'tengchong-2026'
    ]);
    expect(filterJourneys(journeys, '全部', '丽江').map((journey) => journey.id)).toEqual([
      'yunnan-national-day-2026'
    ]);
    expect(filterJourneys(journeys, '全部', '永庆坊').map((journey) => journey.id)).toEqual([
      'guangzhou-new-year-2027'
    ]);
    expect(filterJourneys(journeys, '全部', '早茶慢游篇').map((journey) => journey.id)).toEqual([
      'guangzhou-new-year-2027'
    ]);
  });
});
