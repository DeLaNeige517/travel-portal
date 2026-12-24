import { createReadStream, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { buildPortalRegistryPayload } from '../src/data/tripSchema';
import {
  getMimeType,
  injectTripBridgeIntoHtml,
  isExcludedForTrip,
  loadPortalAndTripConfigs,
  rewriteRootAbsolutePathsInHtml
} from './trip-config-loader.mjs';

const VIRTUAL_MODULE_ID = 'virtual:portal-registry';
const RESOLVED_VIRTUAL_MODULE_ID = `\0${VIRTUAL_MODULE_ID}`;

type RawTripRecord = {
  slug: string;
  legacySlugAliases?: string[];
  enabled: boolean;
  theme?: { colorScheme?: string };
  site: {
    mode: 'mounted' | 'external';
    entry?: string;
    localPath?: string;
    build?: { kind?: string; root?: string; outDir?: string };
    include?: string[];
    exclude?: string[];
    rewriteBasePaths?: boolean;
    redactions?: Array<{ file: string; replacement: string }>;
    bridge?: Record<string, unknown>;
  };
};

function safeDecodePathname(rawPathname: string): string | null {
  try {
    return decodeURIComponent(rawPathname);
  } catch {
    return null;
  }
}

function findAliasTarget(enabledTrips: RawTripRecord[], segment: string): RawTripRecord | undefined {
  return enabledTrips.find(
    (item) =>
      item.site.mode === 'mounted' &&
      Array.isArray(item.legacySlugAliases) &&
      item.legacySlugAliases.includes(segment)
  );
}

function resolveTripDevRoot(rootDir: string, trip: RawTripRecord): string | null {
  const candidates: string[] = [];
  if (trip.site.localPath) {
    const base = resolve(rootDir, trip.site.localPath);
    if (trip.site.build?.kind === 'command' && trip.site.build.outDir) {
      candidates.push(resolve(base, trip.site.build.outDir));
    } else if (trip.site.build?.root && trip.site.build.root !== '.') {
      candidates.push(resolve(base, trip.site.build.root));
    } else {
      candidates.push(base);
    }
  }
  candidates.push(resolve(rootDir, 'output', 'trips-cache', trip.slug));

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function serveStaticFileWithRange(
  req: IncomingMessage,
  res: ServerResponse,
  absFilePath: string,
  mimeType: string
) {
  const stat = statSync(absFilePath);
  const rangeHeader = req.headers.range;

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");

  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    const [startRaw, endRaw] = rangeHeader.replace(/^bytes=/, '').split('-');
    const start = startRaw ? Number.parseInt(startRaw, 10) : 0;
    const end = endRaw ? Math.min(Number.parseInt(endRaw, 10), stat.size - 1) : stat.size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${stat.size}`);
      res.end();
      return;
    }

    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
    res.setHeader('Content-Length', String(end - start + 1));
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(absFilePath, { start, end }).pipe(res);
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(stat.size));
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(absFilePath).pipe(res);
}

export function tripMountsPlugin(): Plugin {
  let rootDir = process.cwd();

  function buildSerializedRegistry() {
    const { portal, tripEntries } = loadPortalAndTripConfigs(rootDir);
    const payload = buildPortalRegistryPayload(
      portal,
      tripEntries.map((entry) => ({ slug: entry.slug, config: entry.config }))
    );
    return `export default ${JSON.stringify(payload, null, 2)};\n`;
  }

  return {
    name: 'travel-portal-trip-mounts',

    configResolved(config) {
      rootDir = config.root;
    },

    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) {
        return RESOLVED_VIRTUAL_MODULE_ID;
      }
      return null;
    },

    load(id) {
      if (id !== RESOLVED_VIRTUAL_MODULE_ID) {
        return null;
      }
      const { portalPath, tripEntries } = loadPortalAndTripConfigs(rootDir);
      this.addWatchFile(portalPath);
      for (const entry of tripEntries) {
        this.addWatchFile(entry.configPath);
      }
      return buildSerializedRegistry();
    },

    configureServer(server) {
      const contentDir = resolve(rootDir, 'content');
      server.watcher.add(contentDir);

      const invalidateRegistry = (filePath: string) => {
        if (!filePath.startsWith(contentDir)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_MODULE_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
      };

      server.watcher.on('change', invalidateRegistry);
      server.watcher.on('add', invalidateRegistry);
      server.watcher.on('unlink', invalidateRegistry);

      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          next();
          return;
        }

        const parsedUrl = new URL(req.url, 'http://localhost');
        const pathname = safeDecodePathname(parsedUrl.pathname);
        if (pathname === null) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Bad Request');
          return;
        }

        // Enforce trailing slash for `/trips/<slug>` (and redirect legacy aliases to canonical slug)
        const bareSlugMatch = pathname.match(/^\/trips\/([a-z0-9-]+)$/);
        if (bareSlugMatch) {
          let targetSlug = bareSlugMatch[1];
          try {
            const loaded = loadPortalAndTripConfigs(rootDir).enabledTrips as RawTripRecord[];
            const aliasTrip = findAliasTarget(loaded, targetSlug);
            if (aliasTrip) {
              targetSlug = aliasTrip.slug;
            }
          } catch {
            // Fall through to canonical trailing-slash redirect
          }
          res.statusCode = 302;
          res.setHeader('Location', `/trips/${targetSlug}/${parsedUrl.search}`);
          res.end();
          return;
        }

        const mountMatch = pathname.match(/^\/trips\/([a-z0-9-]+)\/(.*)$/);
        if (!mountMatch) {
          next();
          return;
        }

        const [, slug, rawSubPath] = mountMatch;
        let enabledTrips: RawTripRecord[];
        try {
          enabledTrips = loadPortalAndTripConfigs(rootDir).enabledTrips as RawTripRecord[];
        } catch (err) {
          res.statusCode = 500;
          res.end(String(err));
          return;
        }

        const aliasTrip = findAliasTarget(enabledTrips, slug);
        if (aliasTrip) {
          res.statusCode = 302;
          res.setHeader('Location', `/trips/${aliasTrip.slug}/${rawSubPath}${parsedUrl.search}`);
          res.end();
          return;
        }

        const trip = enabledTrips.find((item) => item.slug === slug && item.site.mode === 'mounted');
        if (!trip) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(`Unknown mounted trip: ${slug}`);
          return;
        }

        const sourceRoot = resolveTripDevRoot(rootDir, trip);
        if (!sourceRoot) {
          res.statusCode = 503;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(
            `<!doctype html><meta charset="utf-8"><title>Trip Source Missing</title>` +
              `<body style="font-family:system-ui;padding:32px;background:#f5efe4;color:#1a1815">` +
              `<h1>Local source for /trips/${slug}/ not found</h1>` +
              `<p>Expected sibling repo at <code>${trip.site.localPath ?? '(unset)'}</code> or cached checkout in <code>output/trips-cache/${slug}</code>.</p>` +
              `<p><a href="/">← 返回行笺地图册</a></p></body>`
          );
          return;
        }

        const relPath = rawSubPath === '' || rawSubPath.endsWith('/')
          ? `${rawSubPath}${trip.site.entry ?? 'index.html'}`
          : rawSubPath;

        if (relPath.includes('..') || isExcludedForTrip(relPath, trip.site.exclude, trip.site.include)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Not found');
          return;
        }

        // Check configured public-mode redactions first
        const redaction = trip.site.redactions?.find((entry) => entry.file === relPath);
        if (redaction) {
          res.statusCode = 200;
          res.setHeader('Content-Type', getMimeType(relPath));
          res.setHeader('Cache-Control', 'no-store');
          res.end(redaction.replacement);
          return;
        }

        const candidateFile = resolve(sourceRoot, relPath);
        if (!existsSync(candidateFile)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Not found');
          return;
        }

        // Prevent symlink escape outside sourceRoot
        const realSourceRoot = realpathSync(sourceRoot);
        const realCandidate = realpathSync(candidateFile);
        if (realCandidate !== realSourceRoot && !realCandidate.startsWith(`${realSourceRoot}/`)) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        const stat = statSync(realCandidate);
        if (!stat.isFile()) {
          res.statusCode = 404;
          res.end('Not found');
          return;
        }

        const ext = extname(realCandidate).toLowerCase();
        if (ext === '.html' || ext === '.htm') {
          let html = readFileSync(realCandidate, 'utf8');
          if (trip.site.rewriteBasePaths) {
            html = rewriteRootAbsolutePathsInHtml(html, `/trips/${slug}/`);
          }
          html = injectTripBridgeIntoHtml(html, trip);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Frame-Options', 'SAMEORIGIN');
          res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
          res.end(req.method === 'HEAD' ? undefined : html);
          return;
        }

        serveStaticFileWithRange(req, res, realCandidate, getMimeType(realCandidate));
      });
    },

    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          next();
          return;
        }
        const parsedUrl = new URL(req.url, 'http://localhost');
        const pathname = safeDecodePathname(parsedUrl.pathname);
        if (pathname === null || pathname.includes('..')) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Bad Request');
          return;
        }

        const bareSlugMatch = pathname.match(/^\/trips\/([a-z0-9-]+)$/);
        if (bareSlugMatch) {
          let targetSlug = bareSlugMatch[1];
          try {
            const loaded = loadPortalAndTripConfigs(rootDir).enabledTrips as RawTripRecord[];
            const aliasTrip = findAliasTarget(loaded, targetSlug);
            if (aliasTrip) {
              targetSlug = aliasTrip.slug;
            }
          } catch {
            // Fall through
          }
          res.statusCode = 302;
          res.setHeader('Location', `/trips/${targetSlug}/${parsedUrl.search}`);
          res.end();
          return;
        }

        const previewMountMatch = pathname.match(/^\/trips\/([a-z0-9-]+)\/(.*)$/);
        if (previewMountMatch) {
          try {
            const loaded = loadPortalAndTripConfigs(rootDir).enabledTrips as RawTripRecord[];
            const aliasTrip = findAliasTarget(loaded, previewMountMatch[1]);
            if (aliasTrip) {
              res.statusCode = 302;
              res.setHeader(
                'Location',
                `/trips/${aliasTrip.slug}/${previewMountMatch[2]}${parsedUrl.search}`
              );
              res.end();
              return;
            }
          } catch {
            // Fall through
          }
        }

        if (pathname.startsWith('/trips/')) {
          res.setHeader('X-Frame-Options', 'SAMEORIGIN');
          res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
        }

        // Prevent accidental SPA fallback on missing static files under /trips/ or /assets/
        const distDir = resolve(rootDir, 'dist');
        if (pathname.startsWith('/trips/') || pathname.startsWith('/assets/')) {
          const targetPath = pathname.endsWith('/')
            ? join(distDir, pathname, 'index.html')
            : join(distDir, pathname);
          const isValidFile = existsSync(targetPath) && statSync(targetPath).isFile();
          if (!isValidFile) {
            const notFoundPath = join(distDir, '404.html');
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(existsSync(notFoundPath) ? readFileSync(notFoundPath, 'utf8') : 'Not found');
            return;
          }
        }

        next();
      });
    }
  };
}
