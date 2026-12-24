import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { journeys } from './journeys';
import { topics } from './topics';

const publicAssetExists = (assetPath: string) =>
  existsSync(resolve('public', assetPath.replace(/^\//, '')));

describe('journey catalog & asset integrity', () => {
  it('registers all four active trips with collision-free /trips/YYYY-MM-<place>/ mounts', () => {
    expect(journeys.map((journey) => journey.slug)).toEqual([
      '2026-06-uk',
      '2026-07-tengchong',
      '2026-09-yunnan',
      '2027-01-guangzhou'
    ]);
    for (const journey of journeys) {
      expect(journey.mountPath).toBe(`/trips/${journey.slug}/`);
      expect(journey.links[0].href).toBe(`/trips/${journey.slug}/`);
      expect(journey.links.every((link) => link.href.startsWith(`/trips/${journey.slug}/`))).toBe(true);
      expect(journey.destination.id.length).toBeGreaterThan(0);
      expect(journey.themes.includes(journey.theme)).toBe(true);
    }
  });

  it('verifies responsive cover & landscape route preview WebPs exist in public/', () => {
    const allPublicPaths = new Set<string>();

    for (const journey of journeys) {
      allPublicPaths.add(journey.coverImage);
      for (const candidate of journey.coverImageSrcSet.split(',')) {
        allPublicPaths.add(candidate.trim().split(/\s+/)[0]);
      }

      expect(journey.routePreview.image).toContain('/optimized/image/');
      expect(journey.routePreview.image.endsWith('-large-v1.webp')).toBe(true);
      expect(journey.routePreview.srcSet).toContain('640w');
      expect(journey.routePreview.srcSet).toContain('1200w');
      expect(journey.routePreview.width).toBe(1200);
      expect(journey.routePreview.height).toBe(630);

      allPublicPaths.add(journey.routePreview.image);
      for (const candidate of journey.routePreview.srcSet.split(',')) {
        allPublicPaths.add(candidate.trim().split(/\s+/)[0]);
      }
    }

    for (const topic of topics) {
      allPublicPaths.add(topic.image);
      for (const candidate of topic.imageSrcSet.split(',')) {
        allPublicPaths.add(candidate.trim().split(/\s+/)[0]);
      }
    }

    expect(new Set(journeys.map((j) => j.routePreview.image)).size).toBe(journeys.length);
    for (const assetPath of allPublicPaths) {
      expect(publicAssetExists(assetPath), `Missing public asset: ${assetPath}`).toBe(true);
    }
  });

  it('verifies index.html preloaded hero assets exist in public/', () => {
    const html = readFileSync(resolve('index.html'), 'utf8');
    const preloads = Array.from(html.matchAll(/href="(\/assets\/[^"]+)"/g)).map((m) => m[1]);
    expect(preloads.length).toBeGreaterThan(0);
    for (const preloadPath of preloads) {
      expect(publicAssetExists(preloadPath), `Missing index.html asset: ${preloadPath}`).toBe(true);
    }
  });

  it('omits the removed pre-trip disclosure text from all journeys', () => {
    for (const journey of journeys) {
      expect(journey.routePreview.disclosure).not.toContain('旅前想象 · 生成式影像 · 非实拍记录');
      expect(journey.routePreview.disclosure).not.toContain('旅前想象');
      expect(journey.disclosure.badgeText ?? '').not.toContain('旅前想象');
      expect(journey.disclosure.isPreTrip).not.toBe(true);
    }
  });
});
