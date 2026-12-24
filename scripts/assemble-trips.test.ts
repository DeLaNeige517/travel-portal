import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { assembleAllTrips, assembleSingleTrip } from './assemble-trips.mjs';
import {
  detectRootAbsoluteAssetPaths,
  injectTripBridgeIntoHtml,
  isExcludedForTrip,
  isGloballyBlocked,
  rewriteRootAbsolutePathsInHtml
} from './trip-config-loader.mjs';
import { verifyDist } from './verify-dist.mjs';

const tempDirs: string[] = [];

function createTempDir(prefix: string) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('unified trip assembly & security gates', () => {
  it('blocks sensitive, VCS, and tooling files regardless of trip excludes', () => {
    expect(isGloballyBlocked('trip-local.js')).toBe(true);
    expect(isGloballyBlocked('nested/trip-local.js')).toBe(true);
    expect(isGloballyBlocked('.env')).toBe(true);
    expect(isGloballyBlocked('.env.production')).toBe(true);
    expect(isGloballyBlocked('.DS_Store')).toBe(true);
    expect(isGloballyBlocked('assets/.DS_Store')).toBe(true);
    expect(isGloballyBlocked('.gitignore')).toBe(true);
    expect(isGloballyBlocked('nested/.gitignore')).toBe(true);
    expect(isGloballyBlocked('.gitattributes')).toBe(true);
    expect(isGloballyBlocked('.editorconfig')).toBe(true);
    expect(isGloballyBlocked('.git/config')).toBe(true);
    expect(isGloballyBlocked('.playwright-cli/trace.zip')).toBe(true);
    expect(isGloballyBlocked('exports/offline.html')).toBe(true);
    expect(isGloballyBlocked('output/trip-print.pdf')).toBe(true);
    expect(isGloballyBlocked('trip-config.js')).toBe(false);
    expect(isGloballyBlocked('assets/maps/overview.webp')).toBe(false);

    expect(isExcludedForTrip('assets/ai-food-maps/previous-rounds/old.png', ['assets/ai-food-maps/previous-rounds/**'])).toBe(true);
    expect(isExcludedForTrip('README.md', ['*.md'])).toBe(true);
    expect(isExcludedForTrip('food-maps.html', ['*.md'])).toBe(false);
  });

  it('injects bridge stylesheet and script idempotently with trip attributes', () => {
    const sample = '<!doctype html><html><head><title>GZ</title></head><body><h1>Hi</h1></body></html>';
    const trip = {
      slug: 'guangzhou',
      theme: { colorScheme: 'dark' },
      site: { bridge: { enabled: true, returnPillPosition: 'bottom-left', mobileOffsetBottom: 20 } }
    };

    const once = injectTripBridgeIntoHtml(sample, trip);
    expect(once).toContain('<link rel="icon" type="image/png" href="/favicon.png" />');
    expect(once).toContain('/__portal-bridge/trip-bridge.css');
    expect(once).toContain('/__portal-bridge/trip-bridge.js');
    expect(once).toContain('data-trip-slug="guangzhou"');
    expect(once).toContain('data-trip-scheme="dark"');
    expect(once).toContain('data-pill-position="bottom-left"');
    expect(once).toContain('data-mobile-offset-bottom="20"');
    expect(detectRootAbsoluteAssetPaths(once)).toEqual([]);

    // Does not inject fallback favicon when page already declares its own icon
    const withOwnIcon = '<!doctype html><html><head><link rel="icon" href="data:image/svg+xml,..." /></head><body></body></html>';
    const bridgedOwnIcon = injectTripBridgeIntoHtml(withOwnIcon, trip);
    expect(bridgedOwnIcon).not.toContain('href="/favicon.png"');

    // Idempotent second call
    expect(injectTripBridgeIntoHtml(once, trip)).toBe(once);
  });

  it('detects and rewrites root-absolute asset paths while preserving bridge and home links', () => {
    const html = [
      '<link rel="stylesheet" href="/__portal-bridge/trip-bridge.css" />',
      '<a href="/">Home</a>',
      '<img src="/assets/hero.webp" />',
      '<style>.bg { background: url("/media/bg.jpg"); }</style>'
    ].join('\n');

    expect(detectRootAbsoluteAssetPaths(html)).toEqual([
      'src="/assets/hero.webp"',
      'url("/media/bg.jpg")'
    ]);

    const rewritten = rewriteRootAbsolutePathsInHtml(html, '/trips/demo/');
    expect(rewritten).toContain('href="/__portal-bridge/trip-bridge.css"');
    expect(rewritten).toContain('href="/"');
    expect(rewritten).toContain('src="/trips/demo/assets/hero.webp"');
    expect(rewritten).toContain('url("/trips/demo/media/bg.jpg")');
    expect(detectRootAbsoluteAssetPaths(rewritten)).toEqual([]);
  });

  it('assembles a trip cleanly, excludes blocklisted files, keeps trip-config.js, and rejects symlink escapes', () => {
    const workDir = createTempDir('portal-assemble-');
    const sourceDir = join(workDir, 'sample-trip');
    const distDir = join(workDir, 'dist');
    const outsideSecret = join(workDir, 'outside-secret.txt');

    mkdirSync(join(sourceDir, 'exports'), { recursive: true });
    mkdirSync(join(sourceDir, 'assets'), { recursive: true });
    writeFileSync(outsideSecret, 'TOP SECRET', 'utf8');
    writeFileSync(join(sourceDir, 'index.html'), '<!doctype html><html><head></head><body><script src="trip-config.js"></script></body></html>');
    writeFileSync(join(sourceDir, 'trip-config.js'), 'globalThis.GZ_PRIVATE_TRIP = { ok: true };');
    writeFileSync(join(sourceDir, 'trip-local.js'), 'SECRET_LOCAL_OVERRIDE');
    writeFileSync(join(sourceDir, '.DS_Store'), 'junk');
    writeFileSync(join(sourceDir, '.gitignore'), 'node_modules/\n');
    writeFileSync(join(sourceDir, 'exports', 'offline.html'), 'offline');
    writeFileSync(join(sourceDir, 'README.md'), '# docs');
    writeFileSync(join(sourceDir, 'assets', 'photo.webp'), 'webp-bytes');

    const trip = {
      slug: 'sample',
      theme: { colorScheme: 'dark' },
      site: {
        mode: 'mounted',
        entry: 'index.html',
        localPath: sourceDir,
        exclude: ['*.md'],
        bridge: { enabled: true, returnPillPosition: 'bottom-left', mobileOffsetBottom: 20 }
      }
    };

    const stats = assembleSingleTrip({
      rootDir: workDir,
      distDir,
      trip,
      sourceMode: 'local',
      logger: { log() {} }
    });

    expect(stats.copied).toBe(3); // index.html, trip-config.js, assets/photo.webp
    expect(stats.htmlInjected).toBe(1);
    expect(readFileSync(join(distDir, 'trips', 'sample', 'index.html'), 'utf8')).toContain('trip-bridge.js');
    expect(readFileSync(join(distDir, 'trips', 'sample', 'trip-config.js'), 'utf8')).toContain('GZ_PRIVATE_TRIP');

    // Add escaping symlink and assert assembly rejects it
    symlinkSync(outsideSecret, join(sourceDir, 'escape.txt'));
    expect(() =>
      assembleSingleTrip({
        rootDir: workDir,
        distDir,
        trip,
        sourceMode: 'local',
        logger: { log() {} }
      })
    ).toThrow(/escapes source root/);
  });

  it('verifyDist catches secret/path leaks, blocked files, bad _headers, and missing files', () => {
    const fakeRoot = createTempDir('portal-verify-');
    const distDir = join(fakeRoot, 'dist');
    mkdirSync(join(fakeRoot, 'content', 'trips', 'demo'), { recursive: true });
    mkdirSync(join(distDir, 'trips', 'demo'), { recursive: true });
    mkdirSync(join(distDir, '__portal-bridge'), { recursive: true });

    writeFileSync(
      join(fakeRoot, 'content', 'portal.config.json'),
      JSON.stringify({ schemaVersion: 1, media: {}, portalCinematic: { clips: [] } })
    );
    writeFileSync(
      join(fakeRoot, 'content', 'trips', 'demo', 'trip.config.json'),
      JSON.stringify({
        slug: 'demo',
        enabled: true,
        catalog: { startDate: '2026-01-01' },
        site: { mode: 'mounted', entry: 'index.html', subPages: ['missing.html'] }
      })
    );

    writeFileSync(join(distDir, 'index.html'), '<html><body>/Users/alice/leak</body></html>');
    writeFileSync(join(distDir, '404.html'), '<html></html>');
    writeFileSync(join(distDir, '__portal-bridge', 'trip-bridge.js'), '// bridge');
    writeFileSync(join(distDir, '_headers'), '/trips/*/assets/*\n  Cache-Control: immutable\n/\n  Cache-Control: immutable\n');
    writeFileSync(join(distDir, 'trips', 'demo', 'index.html'), '<html><body><img src="/assets/bad.png" /></body></html>');
    writeFileSync(join(distDir, 'trips', 'demo', 'trip-local.js'), 'secret');

    const report = verifyDist({ rootDir: fakeRoot, distDir });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.includes('trip-local.js'))).toBe(true);
    expect(report.errors.some((e) => e.includes('/Users/'))).toBe(true);
    expect(report.errors.some((e) => e.includes('mid-path wildcard'))).toBe(true);
    expect(report.errors.some((e) => e.includes('immutable'))).toBe(true);
    expect(report.errors.some((e) => e.includes('missing.html'))).toBe(true);
    expect(report.errors.some((e) => e.includes('root-absolute'))).toBe(true);
  });

  it('keeps dist/_redirects idempotent across repeated assembleAllTrips runs', () => {
    const workDir = createTempDir('portal-redirects-');
    const sourceDir = join(workDir, 'demo-repo');
    const distDir = join(workDir, 'dist');

    mkdirSync(join(workDir, 'content', 'trips', '2027-05-demo'), { recursive: true });
    mkdirSync(sourceDir, { recursive: true });
    mkdirSync(distDir, { recursive: true });

    writeFileSync(
      join(workDir, 'content', 'portal.config.json'),
      JSON.stringify({ schemaVersion: 1, media: {}, portalCinematic: { clips: [] } })
    );
    writeFileSync(
      join(workDir, 'content', 'trips', '2027-05-demo', 'trip.config.json'),
      JSON.stringify({
        schemaVersion: 1,
        slug: '2027-05-demo',
        legacySlugAliases: ['demo'],
        enabled: true,
        catalog: { startDate: '2027-05-01' },
        theme: { colorScheme: 'light' },
        site: { mode: 'mounted', entry: 'index.html', localPath: sourceDir }
      })
    );
    writeFileSync(join(sourceDir, 'index.html'), '<html><head></head><body>ok</body></html>');

    assembleAllTrips({ rootDir: workDir, distDir, sourceMode: 'local', logger: { log() {} } });
    const first = readFileSync(join(distDir, '_redirects'), 'utf8');
    assembleAllTrips({ rootDir: workDir, distDir, sourceMode: 'local', logger: { log() {} } });
    const second = readFileSync(join(distDir, '_redirects'), 'utf8');

    expect(second).toBe(first);
    expect(second.match(/\/trips\/demo /g)?.length).toBe(1);
  });
});
