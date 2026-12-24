export type AtlasPanelMode = 'overview' | 'journey';

export type AtlasPanelAction =
  | { type: 'showOverview' }
  | { type: 'showJourney' };

export type AtlasLabelAlign = 'nw' | 'ne' | 'sw' | 'se';

export type AtlasPointInput = {
  id: string;
  x: number;
  y: number;
  destinationId?: string;
  label?: string;
  labelAlign?: AtlasLabelAlign;
};

export type AtlasCluster = {
  id: string;
  destinationId?: string;
  label: string;
  x: number;
  y: number;
  labelAlign: AtlasLabelAlign;
  memberIds: string[];
  count: number;
};

export type AtlasSvgPoint = {
  id: string;
  cx: number;
  cy: number;
};

export type AtlasRouteArc = {
  id: string;
  fromId: string;
  toId: string;
  d: string;
  length: number;
  midX: number;
  midY: number;
};

export const ATLAS_VIEWBOX = {
  width: 1000,
  height: 618,
} as const;

export function atlasPanelReducer(_mode: AtlasPanelMode, action: AtlasPanelAction): AtlasPanelMode {
  return action.type === 'showJourney' ? 'journey' : 'overview';
}

export function toAtlasSvgCoords(point: Pick<AtlasPointInput, 'x' | 'y'>): { cx: number; cy: number } {
  const clampedX = Math.min(100, Math.max(0, point.x));
  const clampedY = Math.min(100, Math.max(0, point.y));
  return {
    cx: Number(((clampedX / 100) * ATLAS_VIEWBOX.width).toFixed(1)),
    cy: Number(((clampedY / 100) * ATLAS_VIEWBOX.height).toFixed(1)),
  };
}

/**
 * Computes smooth quadratic Bezier rhumb arcs linking chronological atlas stops.
 * Works cleanly for any number of configured trips (0, 1, 4, or 20+),
 * skipping zero-length hops when consecutive visits share the same coordinates.
 */
export function buildAtlasRouteArcs(points: AtlasPointInput[]): AtlasRouteArc[] {
  if (points.length < 2) return [];

  const arcs: AtlasRouteArc[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const start = toAtlasSvgCoords(points[i]);
    const end = toAtlasSvgCoords(points[i + 1]);
    const dx = end.cx - start.cx;
    const dy = end.cy - start.cy;
    const chord = Math.hypot(dx, dy);

    if (chord < 2) continue;

    const lift = Math.min(110, Math.max(22, chord * 0.22));
    const nx = -dy / chord;
    const ny = dx / chord;
    const dir = ny > 0.2 ? -1 : 1;
    const midX = Number(((start.cx + end.cx) / 2 + nx * lift * dir * 0.45).toFixed(1));
    const midY = Number(
      Math.max(24, Math.min(ATLAS_VIEWBOX.height - 24, (start.cy + end.cy) / 2 - Math.abs(lift * 0.65))).toFixed(1)
    );

    const polyLen =
      Math.hypot(midX - start.cx, midY - start.cy) + Math.hypot(end.cx - midX, end.cy - midY);
    const length = Math.round((chord + polyLen) / 2);

    arcs.push({
      id: `${points[i].id}--${points[i + 1].id}`,
      fromId: points[i].id,
      toId: points[i + 1].id,
      d: `M ${start.cx} ${start.cy} Q ${midX} ${midY} ${end.cx} ${end.cy}`,
      length,
      midX,
      midY,
    });
  }

  return arcs;
}

const ALIGN_VECTORS: Record<AtlasLabelAlign, { dx: number; dy: number }> = {
  ne: { dx: 1, dy: -1 },
  nw: { dx: -1, dy: -1 },
  se: { dx: 1, dy: 1 },
  sw: { dx: -1, dy: 1 },
};

/**
 * Resolves a collision-safe label quadrant (`nw` | `ne` | `sw` | `se`) for an atlas marker.
 * Honors explicit config `labelAlign`; otherwise pushes the label away from neighboring pins
 * and map edges so dense regions (e.g. Tengchong / Yunnan / Guangzhou) never overlap.
 */
export function resolveAtlasLabelAlign(
  point: AtlasPointInput,
  allPoints: AtlasPointInput[]
): AtlasLabelAlign {
  if (point.labelAlign) {
    return point.labelAlign;
  }

  let repelX = 0;
  let repelY = 0;

  for (const other of allPoints) {
    if (other.id === point.id) continue;
    const dx = point.x - other.x;
    const dy = point.y - other.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0 && dist < 24) {
      const weight = (24 - dist) / 24;
      repelX += (dx / dist) * weight;
      repelY += (dy / dist) * weight;
    }
  }

  if (point.x > 76) repelX -= 1.4;
  if (point.x < 22) repelX += 1.4;
  if (point.y < 22) repelY += 1.4;
  if (point.y > 78) repelY -= 1.4;

  if (Math.abs(repelX) < 0.05 && Math.abs(repelY) < 0.05) {
    return 'ne';
  }

  const candidates: AtlasLabelAlign[] = ['ne', 'nw', 'se', 'sw'];
  let best: AtlasLabelAlign = 'ne';
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const align of candidates) {
    const vec = ALIGN_VECTORS[align];
    const score = vec.dx * repelX + vec.dy * repelY;
    if (score > bestScore) {
      bestScore = score;
      best = align;
    }
  }

  return best;
}

/**
 * Clusters repeat visits sharing the same `destinationId` OR within `proximityThreshold`
 * coordinate units (`0..100` atlas space) into non-overlapping Destination Cluster Pins.
 */
export function buildAtlasClusters(
  points: AtlasPointInput[],
  proximityThreshold = 6
): AtlasCluster[] {
  const buckets: {
    id: string;
    destinationId?: string;
    label: string;
    labelAlign?: AtlasLabelAlign;
    members: AtlasPointInput[];
  }[] = [];

  for (const point of points) {
    const match = buckets.find((bucket) => {
      if (point.destinationId && bucket.destinationId && point.destinationId === bucket.destinationId) {
        return true;
      }
      const avgX = bucket.members.reduce((sum, item) => sum + item.x, 0) / bucket.members.length;
      const avgY = bucket.members.reduce((sum, item) => sum + item.y, 0) / bucket.members.length;
      return Math.hypot(point.x - avgX, point.y - avgY) < proximityThreshold;
    });

    if (match) {
      match.members.push(point);
      if (!match.labelAlign && point.labelAlign) {
        match.labelAlign = point.labelAlign;
      }
    } else {
      buckets.push({
        id: point.destinationId ? `dest-${point.destinationId}` : point.id,
        destinationId: point.destinationId,
        label: point.label ?? point.id,
        labelAlign: point.labelAlign,
        members: [point],
      });
    }
  }

  const centroids: AtlasPointInput[] = buckets.map((bucket) => ({
    id: bucket.id,
    destinationId: bucket.destinationId,
    label: bucket.label,
    labelAlign: bucket.labelAlign,
    x: Number(
      (bucket.members.reduce((sum, item) => sum + item.x, 0) / bucket.members.length).toFixed(2)
    ),
    y: Number(
      (bucket.members.reduce((sum, item) => sum + item.y, 0) / bucket.members.length).toFixed(2)
    ),
  }));

  return buckets.map((bucket, index) => {
    const centroid = centroids[index];
    return {
      id: bucket.id,
      destinationId: bucket.destinationId,
      label: bucket.label,
      x: centroid.x,
      y: centroid.y,
      labelAlign: resolveAtlasLabelAlign(centroid, centroids),
      memberIds: bucket.members.map((member) => member.id),
      count: bucket.members.length,
    };
  });
}
