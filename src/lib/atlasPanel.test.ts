import { describe, expect, it } from 'vitest';
import {
  ATLAS_VIEWBOX,
  atlasPanelReducer,
  buildAtlasClusters,
  buildAtlasRouteArcs,
  resolveAtlasLabelAlign,
  toAtlasSvgCoords,
  type AtlasPointInput,
} from './atlasPanel';

describe('atlas panel mode', () => {
  it('shows a journey visual after a journey is selected and restores the overview map on request', () => {
    const journeyMode = atlasPanelReducer('overview', { type: 'showJourney' });

    expect(journeyMode).toBe('journey');
    expect(atlasPanelReducer(journeyMode, { type: 'showOverview' })).toBe('overview');
  });

  it('projects percentage coordinates cleanly into the SVG viewBox', () => {
    expect(toAtlasSvgCoords({ x: 50, y: 50 })).toEqual({
      cx: ATLAS_VIEWBOX.width / 2,
      cy: ATLAS_VIEWBOX.height / 2,
    });
    expect(toAtlasSvgCoords({ x: -10, y: 120 })).toEqual({
      cx: 0,
      cy: ATLAS_VIEWBOX.height,
    });
  });

  it('builds chronological quadratic Bezier route arcs and skips zero-length same-city hops', () => {
    expect(buildAtlasRouteArcs([])).toEqual([]);
    expect(buildAtlasRouteArcs([{ id: 'only', x: 20, y: 40 }])).toEqual([]);

    const points: AtlasPointInput[] = [
      { id: '2026-06-uk', x: 13, y: 34 },
      { id: '2026-07-tengchong', x: 67, y: 72 },
      { id: '2026-09-yunnan', x: 73, y: 59 },
      { id: '2027-01-guangzhou', x: 80, y: 70 },
      { id: '2028-05-guangzhou-photo', x: 80, y: 70 },
    ];

    const arcs = buildAtlasRouteArcs(points);
    expect(arcs).toHaveLength(3);
    for (const arc of arcs) {
      expect(arc.d).toMatch(/^M \d+(\.\d+)? \d+(\.\d+)? Q \d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)?$/);
      expect(arc.length).toBeGreaterThan(20);
    }
  });

  it('honors explicit labelAlign and automatically separates nearby China stops', () => {
    const points: AtlasPointInput[] = [
      { id: '2026-06-uk', x: 13, y: 34 },
      { id: '2026-07-tengchong', x: 67, y: 72 },
      { id: '2026-09-yunnan', x: 73, y: 59 },
      { id: '2027-01-guangzhou', x: 80, y: 70, labelAlign: 'se' },
    ];

    expect(resolveAtlasLabelAlign(points[3], points)).toBe('se');

    const tengchongAlign = resolveAtlasLabelAlign(points[1], points);
    const yunnanAlign = resolveAtlasLabelAlign(points[2], points);
    expect(tengchongAlign).not.toBe(yunnanAlign);
    expect(tengchongAlign).toBe('sw');
  });

  it('clusters repeat visits sharing the same destinationId or overlapping coordinates without collision', () => {
    const points: AtlasPointInput[] = [
      { id: '2026-06-uk', destinationId: 'uk', label: '英国', x: 13, y: 34 },
      { id: '2026-07-tengchong', destinationId: 'tengchong', label: '腾冲', x: 67, y: 72 },
      { id: '2026-09-yunnan', destinationId: 'yunnan', label: '云南', x: 73, y: 59 },
      { id: '2027-01-guangzhou', destinationId: 'guangzhou', label: '广州', x: 80, y: 70, labelAlign: 'se' },
      { id: '2028-05-guangzhou-photo', destinationId: 'guangzhou', label: '广州', x: 80, y: 70 },
    ];

    const clusters = buildAtlasClusters(points);
    expect(clusters).toHaveLength(4);

    const gzCluster = clusters.find((cluster) => cluster.destinationId === 'guangzhou');
    expect(gzCluster).toBeDefined();
    expect(gzCluster?.count).toBe(2);
    expect(gzCluster?.memberIds).toEqual(['2027-01-guangzhou', '2028-05-guangzhou-photo']);
    expect(gzCluster?.labelAlign).toBe('se');
  });
});
