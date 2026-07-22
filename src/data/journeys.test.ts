import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { journeys } from './journeys';

const publicAssetExists = (path: string) => existsSync(resolve('public', path.replace(/^\//, '')));

describe('journey route previews', () => {
  it('registers responsive, versioned landscape imagery for every journey', () => {
    const previews = journeys.map((journey) => journey.routePreview);
    const sourcePaths = previews.flatMap((preview) =>
      preview.srcSet.split(',').map((candidate) => candidate.trim().split(' ')[0])
    );
    const publicPaths = new Set([
      ...previews.map((preview) => preview.image),
      ...sourcePaths
    ]);

    expect(new Set(previews.map((preview) => preview.image)).size).toBe(journeys.length);
    expect(previews.every((preview) => preview.image.includes('/optimized/image/'))).toBe(true);
    expect(previews.every((preview) => preview.image.endsWith('-large-v1.webp'))).toBe(true);
    expect(previews.every((preview) => preview.srcSet.includes('640w'))).toBe(true);
    expect(previews.every((preview) => preview.srcSet.includes('1200w'))).toBe(true);
    expect(previews.every((preview) => preview.width === 1200 && preview.height === 630)).toBe(true);
    expect(Array.from(publicPaths).every(publicAssetExists)).toBe(true);
  });

  it('keeps generated-image disclosure visible in journey data', () => {
    expect(journeys.every((journey) => journey.routePreview.disclosure.includes('生成式影像'))).toBe(true);
    expect(
      journeys.find((journey) => journey.id === 'yunnan-national-day-2026')?.routePreview.disclosure
    ).toBe('旅前想象 · 生成式影像 · 非实拍记录');
  });
});
