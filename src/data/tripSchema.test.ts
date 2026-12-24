import { describe, expect, it } from 'vitest';
import { getTripBySlug, portalFacets, portalRegistry, trips } from './registry';
import {
  buildPortalRegistryPayload,
  sanitizeTripForClient,
  validatePortalConfig,
  validateTripConfig
} from './tripSchema';

function makeValidTrip(overrides: Record<string, unknown> = {}) {
  const base = {
    schemaVersion: 1,
    slug: '2027-11-kyoto',
    id: 'kyoto-2027',
    enabled: true,
    destination: {
      id: 'kyoto',
      name: '京都',
      region: '日本',
      country: '日本'
    },
    catalog: {
      title: '京都秋行',
      localTitle: '京都秋行',
      editionLabel: '深秋庭院建筑篇',
      subtitle: 'Kyoto Autumn Notes',
      startDate: '2027-11-01',
      endDate: '2027-11-05',
      displayDate: '2027.11.01-11.05',
      durationLabel: '5 天',
      region: '日本',
      theme: '城市漫游',
      themes: ['城市漫游', '建筑'],
      tags: ['日本', '京都', '城市漫游'],
      places: ['京都', '宇治'],
      route: '上海 → 京都 → 宇治 → 上海',
      compactRoute: '京都 → 宇治',
      summary: '秋日古都漫游。'
    },
    disclosure: {
      level: 'atmosphere',
      routePreviewText: '氛围意象 · 生成式影像 · 非实拍记录',
      isPreTrip: false
    },
    theme: {
      accent: '#9b3d26',
      accentSoft: 'rgba(155, 61, 38, 0.14)',
      surface: '#f5efe4',
      ink: '#1a1815',
      colorScheme: 'light'
    },
    media: {
      cover: {
        src: '/assets/generated/optimized/image/journey-uk-large-v1.webp',
        srcSet: '/assets/generated/optimized/image/journey-uk-small-v1.webp 480w, /assets/generated/optimized/image/journey-uk-large-v1.webp 768w',
        width: 768,
        height: 1152,
        alt: '京都封面'
      },
      routePreview: {
        src: '/assets/generated/optimized/image/journey-uk-landscape-large-v1.webp',
        srcSet: '/assets/generated/optimized/image/journey-uk-landscape-small-v1.webp 640w, /assets/generated/optimized/image/journey-uk-landscape-large-v1.webp 1200w',
        width: 1200,
        height: 630,
        alt: '京都路线图'
      }
    },
    atlas: {
      label: '京都',
      timelineTitle: '京都旅行',
      coordinates: { x: 85, y: 45 },
      labelAlign: 'ne',
      heroPin: { x: 86, y: 44 },
      stops: ['京都', '宇治']
    },
    links: [
      { label: '查看完整旅程', path: '', icon: 'book', kind: 'primary' },
      { label: '每日行程', path: '#itinerary', icon: 'calendar', kind: 'deep-link' }
    ],
    source: {
      dateEvidence: '/Users/secret/private/path/should-be-stripped'
    },
    site: {
      mode: 'mounted',
      localPath: '/Users/secret/private/kyoto-repo',
      git: {
        repo: 'https://github.com/example/private-kyoto.git',
        ref: '0123456789abcdef0123456789abcdef01234567',
        private: true
      },
      exclude: ['*.md'],
      redactions: [{ file: 'trip-config.js', replacement: 'null;' }],
      bridge: {
        enabled: true,
        returnPillPosition: 'bottom-left',
        mobileOffsetBottom: 24
      }
    }
  };
  return { ...base, ...overrides };
}

describe('trip schema, repeat-visit model & registry sanitization', () => {
  it('loads all 4 active trips with collision-free YYYY-MM-<place> slugs and legacy alias lookup', () => {
    expect(trips.map((trip) => trip.slug)).toEqual([
      '2026-06-uk',
      '2026-07-tengchong',
      '2026-09-yunnan',
      '2027-01-guangzhou'
    ]);
    expect(trips.map((trip) => trip.mountPath)).toEqual([
      '/trips/2026-06-uk/',
      '/trips/2026-07-tengchong/',
      '/trips/2026-09-yunnan/',
      '/trips/2027-01-guangzhou/'
    ]);

    expect(getTripBySlug('uk')?.slug).toBe('2026-06-uk');
    expect(getTripBySlug('guangzhou')?.slug).toBe('2027-01-guangzhou');

    // Tengchong and Yunnan share region "云南" -> regionVisitIndex 1/2 and 2/2
    const tc = getTripBySlug('2026-07-tengchong')!;
    const yn = getTripBySlug('2026-09-yunnan')!;
    expect(tc.regionVisitIndex).toBe(1);
    expect(tc.regionVisitCount).toBe(2);
    expect(yn.regionVisitIndex).toBe(2);
    expect(yn.regionVisitCount).toBe(2);

    // Facets expose destinations, regions, themes, and years
    expect(portalFacets.regions.find((r) => r.id === '云南')?.count).toBe(2);
    expect(portalFacets.years.map((y) => y.id)).toEqual(['2026', '2027']);

    // Zero build/private metadata leaks and zero pre-trip disclosure strings
    const serialized = JSON.stringify(portalRegistry);
    expect(serialized).not.toContain('/Users/');
    expect(serialized).not.toContain('localPath');
    expect(serialized).not.toContain('dateEvidence');
    expect(serialized).not.toContain('github.com');
    expect(serialized).not.toContain('redactions');
    expect(serialized).not.toContain('旅前想象 · 生成式影像 · 非实拍记录');
    expect(serialized).not.toContain('旅前想象');
  });

  it('allows optional or empty disclosure fields in trip configs', () => {
    const withoutDisclosure = makeValidTrip({ disclosure: undefined });
    const validated = validateTripConfig(withoutDisclosure, '2027-11-kyoto');
    expect(validated.disclosure.routePreviewText).toBe('');
    expect(validated.disclosure.badgeText).toBeUndefined();
  });

  it('supports repeat visits to the SAME destination & coordinates with different edition slugs and themes', () => {
    const gzFirst = makeValidTrip({
      slug: '2027-01-guangzhou',
      id: 'gz-2027-01',
      destination: { id: 'guangzhou', name: '广州', region: '广东', country: '中国' },
      catalog: {
        ...makeValidTrip().catalog,
        title: '广州，不赶路',
        localTitle: '2027 元旦广州三日行笺',
        editionLabel: '元旦早茶慢游篇',
        startDate: '2027-01-01',
        endDate: '2027-01-03',
        displayDate: '2027.01.01-01.03',
        region: '广东',
        theme: '美食地图',
        themes: ['美食地图', '城市漫游'],
        tags: ['广东', '广州', '美食地图']
      },
      atlas: {
        label: '广州',
        timelineTitle: '广州元旦旅行',
        coordinates: { x: 76.5, y: 66.5 },
        labelAlign: 'se',
        stops: ['珠江新城', '荔湾']
      }
    });

    const gzSecond = makeValidTrip({
      slug: '2028-05-guangzhou-photo',
      id: 'gz-2028-05-photo',
      destination: { id: 'guangzhou', name: '广州', region: '广东', country: '中国' },
      catalog: {
        ...makeValidTrip().catalog,
        title: '广州骑楼建筑影像志',
        localTitle: '2028 初夏广州建筑摄影志',
        editionLabel: '初夏骑楼摄影篇',
        startDate: '2028-05-12',
        endDate: '2028-05-15',
        displayDate: '2028.05.12-05.15',
        region: '广东',
        theme: '建筑摄影',
        themes: ['建筑摄影', '城市漫游'],
        tags: ['广东', '广州', '建筑摄影']
      },
      atlas: {
        label: '广州',
        timelineTitle: '广州建筑摄影旅行',
        coordinates: { x: 76.5, y: 66.5 },
        labelAlign: 'se',
        stops: ['东山口', '沙面', '永庆坊']
      }
    });

    const payload = buildPortalRegistryPayload(validatePortalConfig(portalRegistry.portal), [
      { slug: '2028-05-guangzhou-photo', config: gzSecond },
      { slug: '2027-01-guangzhou', config: gzFirst }
    ]);

    expect(payload.trips.map((t) => t.slug)).toEqual([
      '2027-01-guangzhou',
      '2028-05-guangzhou-photo'
    ]);
    expect(payload.trips[0].visitIndex).toBe(1);
    expect(payload.trips[0].destinationVisitCount).toBe(2);
    expect(payload.trips[1].visitIndex).toBe(2);
    expect(payload.trips[1].destinationVisitCount).toBe(2);

    const gzDestFacet = payload.facets.destinations.find((d) => d.id === 'guangzhou');
    expect(gzDestFacet).toEqual({
      id: 'guangzhou',
      label: '广州',
      region: '广东',
      count: 2,
      tripSlugs: ['2027-01-guangzhou', '2028-05-guangzhou-photo']
    });
    expect(payload.facets.themes.find((t) => t.id === '建筑摄影')?.tripSlugs).toEqual([
      '2028-05-guangzhou-photo'
    ]);
    expect(payload.facets.themes.find((t) => t.id === '美食')?.tripSlugs).toEqual([
      '2027-01-guangzhou'
    ]);
  });

  it('strips build-only site & source metadata when sanitizing a trip for client use', () => {
    const valid = validateTripConfig(makeValidTrip(), '2027-11-kyoto');
    const sanitized = sanitizeTripForClient(valid);
    const json = JSON.stringify(sanitized);

    expect(sanitized.mountPath).toBe('/trips/2027-11-kyoto/');
    expect(sanitized.links[0].href).toBe('/trips/2027-11-kyoto/');
    expect(sanitized.links[1].href).toBe('/trips/2027-11-kyoto/#itinerary');
    expect(json).not.toContain('/Users/secret');
    expect(json).not.toContain('private-kyoto.git');
    expect(json).not.toContain('redactions');
  });

  it('rejects bare place slugs, mismatched folder slugs, bad dates, and region mismatch', () => {
    expect(() => validateTripConfig(makeValidTrip({ slug: 'kyoto' }))).toThrow(/YYYY-MM-<place>/);
    expect(() => validateTripConfig(makeValidTrip({ slug: '2027-11-kyoto' }), '2027-11-osaka')).toThrow(/folder name/);
    expect(() =>
      validateTripConfig(
        makeValidTrip({
          catalog: { ...makeValidTrip().catalog, startDate: '2027-02-30' }
        })
      )
    ).toThrow(/calendar date/);
    expect(() =>
      validateTripConfig(
        makeValidTrip({
          catalog: { ...makeValidTrip().catalog, startDate: '2027-11-10', endDate: '2027-11-05' }
        })
      )
    ).toThrow(/cannot precede startDate/);
    expect(() =>
      validateTripConfig(
        makeValidTrip({
          site: {
            ...makeValidTrip().site,
            git: { repo: 'https://github.com/example/private-kyoto.git', ref: '0e0f77d' }
          }
        })
      )
    ).toThrow(/40-char commit SHA/);

    expect(() =>
      validateTripConfig(
        makeValidTrip({
          destination: { id: 'kyoto', name: '京都', region: '关西' }
        })
      )
    ).toThrow(/must match destination.region/);
  });

  it('rejects out-of-bounds atlas coordinates, absolute URLs in link.path, and slug/alias collisions', () => {
    expect(() =>
      validateTripConfig(
        makeValidTrip({
          atlas: { ...makeValidTrip().atlas, coordinates: { x: 105, y: 50 } }
        })
      )
    ).toThrow(/<= 100/);

    expect(() =>
      validateTripConfig(
        makeValidTrip({
          links: [{ label: 'Bad', path: 'https://evil.example.com', icon: 'book', kind: 'primary' }]
        })
      )
    ).toThrow(/relative/);

    expect(() =>
      buildPortalRegistryPayload(validatePortalConfig(portalRegistry.portal), [
        { slug: '2027-11-kyoto', config: makeValidTrip({ legacySlugAliases: ['kyoto'] }) },
        {
          slug: '2028-04-kyoto',
          config: makeValidTrip({
            slug: '2028-04-kyoto',
            id: 'kyoto-2028',
            legacySlugAliases: ['kyoto']
          })
        }
      ])
    ).toThrow(/Duplicate legacy slug alias/);
  });
});
