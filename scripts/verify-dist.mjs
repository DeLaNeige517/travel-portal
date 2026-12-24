import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  CF_MAX_FILE_BYTES,
  CF_MAX_FILE_COUNT,
  CF_WARN_FILE_BYTES,
  detectRootAbsoluteAssetPaths,
  isGloballyBlocked,
  loadPortalAndTripConfigs
} from './trip-config-loader.mjs';

const SECRET_PATTERNS = [
  { label: 'macOS local user path (/Users/)', regex: /\/Users\/[A-Za-z0-9._-]+\// },
  { label: 'GitHub classic token (ghp_)', regex: /\bghp_[A-Za-z0-9]{20,}\b/ },
  { label: 'GitHub fine-grained token (github_pat_)', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { label: 'Private key header', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { label: 'Blocked local override reference (trip-local.js)', regex: /["'\/]trip-local\.js["'?#]/ }
];

const TEXT_EXTENSIONS = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.json']);

function listAllFiles(dir, rootDir = dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      listAllFiles(abs, rootDir, acc);
    } else if (entry.isFile()) {
      acc.push({
        abs,
        rel: relative(rootDir, abs).replace(/\\/g, '/'),
        size: statSync(abs).size
      });
    }
  }
  return acc;
}

function verifyHeadersFile(distDir, errors) {
  const headersPath = join(distDir, '_headers');
  if (!existsSync(headersPath)) {
    errors.push('Missing dist/_headers');
    return;
  }
  const content = readFileSync(headersPath, 'utf8');
  const lines = content.split(/\r?\n/);

  let currentRule = '';
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!rawLine.startsWith(' ') && !rawLine.startsWith('\t')) {
      currentRule = trimmed;
      if (/^\/trips\/\*\//.test(currentRule)) {
        errors.push(
          `dist/_headers uses unsupported mid-path wildcard "${currentRule}"; use named ":slug" placeholder instead`
        );
      }
      continue;
    }

    if (
      /immutable/i.test(trimmed) &&
      (currentRule === '/' || currentRule.endsWith('.html') || currentRule.endsWith('/'))
    ) {
      errors.push(`dist/_headers must not mark HTML rule "${currentRule}" as immutable`);
    }
  }

  if (!content.includes('/assets/app/*')) {
    errors.push('dist/_headers is missing immutable rule for /assets/app/*');
  }
  if (!content.includes('/assets/generated/optimized/*')) {
    errors.push('dist/_headers is missing immutable rule for /assets/generated/optimized/*');
  }
  if (!content.includes('X-Frame-Options: SAMEORIGIN')) {
    errors.push('dist/_headers is missing X-Frame-Options: SAMEORIGIN for mounted trips');
  }
  if (!content.includes("frame-ancestors 'self'")) {
    errors.push("dist/_headers is missing Content-Security-Policy frame-ancestors 'self'");
  }
}

export function verifyDist({
  rootDir = process.cwd(),
  distDir = resolve(rootDir, 'dist')
} = {}) {
  const errors = [];
  const warnings = [];

  if (!existsSync(distDir)) {
    return {
      ok: false,
      errors: [`Build directory does not exist: ${distDir}`],
      warnings,
      summary: { totalFiles: 0, totalBytes: 0, maxFileBytes: 0, maxFileRel: '' }
    };
  }

  const files = listAllFiles(distDir);
  let totalBytes = 0;
  let maxFileBytes = 0;
  let maxFileRel = '';

  if (files.length >= CF_MAX_FILE_COUNT) {
    errors.push(`Cloudflare Pages file count limit exceeded: ${files.length} >= ${CF_MAX_FILE_COUNT}`);
  }

  for (const file of files) {
    totalBytes += file.size;
    if (file.size > maxFileBytes) {
      maxFileBytes = file.size;
      maxFileRel = file.rel;
    }

    if (file.size > CF_MAX_FILE_BYTES) {
      errors.push(
        `Cloudflare Pages 25 MiB limit exceeded: ${file.rel} (${(file.size / 1048576).toFixed(2)} MiB)`
      );
    } else if (file.size >= CF_WARN_FILE_BYTES) {
      warnings.push(
        `File approaching 25 MiB cap: ${file.rel} (${(file.size / 1048576).toFixed(2)} MiB)`
      );
    }

    if (isGloballyBlocked(file.rel)) {
      errors.push(`Blocked artifact leaked into dist/: ${file.rel}`);
    }

    if (TEXT_EXTENSIONS.has(extname(file.rel).toLowerCase())) {
      const text = readFileSync(file.abs, 'utf8');
      for (const pattern of SECRET_PATTERNS) {
        if (pattern.regex.test(text)) {
          errors.push(`Sensitive pattern (${pattern.label}) detected in dist/${file.rel}`);
        }
      }
    }
  }

  // Verify core portal artifacts
  for (const required of ['index.html', '404.html', '_headers', '__portal-bridge/trip-bridge.js']) {
    if (!existsSync(join(distDir, required))) {
      errors.push(`Missing required dist/${required}`);
    }
  }

  verifyHeadersFile(distDir, errors);

  // Verify every enabled mounted trip & portal media references
  const { portal, enabledTrips } = loadPortalAndTripConfigs(rootDir);

  for (const trip of enabledTrips) {
    if (trip.site?.mode !== 'mounted') continue;
    const entry = trip.site.entry || 'index.html';
    const entryPath = join(distDir, 'trips', trip.slug, entry);
    if (!existsSync(entryPath)) {
      errors.push(`Missing mounted trip entry: dist/trips/${trip.slug}/${entry}`);
      continue;
    }

    for (const subPage of trip.site.subPages ?? []) {
      const subPath = join(distDir, 'trips', trip.slug, subPage);
      if (!existsSync(subPath)) {
        errors.push(`Missing declared sub-page: dist/trips/${trip.slug}/${subPage}`);
      }
    }

    // Inspect all HTML files in dist/trips/<slug>/
    const tripDir = join(distDir, 'trips', trip.slug);
    const tripHtmlFiles = listAllFiles(tripDir, distDir).filter((f) => /\.(html|htm)$/i.test(f.rel));
    for (const htmlFile of tripHtmlFiles) {
      const html = readFileSync(htmlFile.abs, 'utf8');
      if (!html.includes('/__portal-bridge/trip-bridge.js')) {
        errors.push(`Missing injected bridge script in dist/${htmlFile.rel}`);
      }
      const rootHits = detectRootAbsoluteAssetPaths(html);
      if (rootHits.length > 0) {
        errors.push(
          `Unrewritten root-absolute asset path(s) in dist/${htmlFile.rel}: ${rootHits.slice(0, 5).join(', ')}`
        );
      }
    }
  }

  // Verify every /assets/... reference in portal config, enabled trips' client media, and built portal bundle exists in dist/
  const portalRefs = new Set();
  const assetRegex = /(?:^|["'\s(,])(\/assets\/[A-Za-z0-9_./-]+)/g;
  const collectRefs = (text) => {
    for (const match of text.matchAll(assetRegex)) {
      const clean = match[1].replace(/[),;]+$/, '');
      if (clean.includes('.')) {
        portalRefs.add(clean);
      }
    }
  };

  collectRefs(JSON.stringify(portal));
  collectRefs(
    JSON.stringify(
      enabledTrips.map((trip) => ({
        media: trip.media,
        cinematic: trip.cinematic
      }))
    )
  );

  const indexHtmlPath = join(distDir, 'index.html');
  if (existsSync(indexHtmlPath)) {
    collectRefs(readFileSync(indexHtmlPath, 'utf8'));
  }
  const appAssetsDir = join(distDir, 'assets', 'app');
  if (existsSync(appAssetsDir)) {
    for (const entry of readdirSync(appAssetsDir)) {
      if (/\.(js|css)$/i.test(entry)) {
        collectRefs(readFileSync(join(appAssetsDir, entry), 'utf8'));
      }
    }
  }

  for (const ref of portalRefs) {
    const abs = join(distDir, ref.replace(/^\//, ''));
    if (!existsSync(abs)) {
      errors.push(`Broken portal asset reference in dist: ${ref}`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      totalFiles: files.length,
      totalBytes,
      maxFileBytes,
      maxFileRel,
      mountedTrips: enabledTrips.filter((t) => t.site?.mode === 'mounted').map((t) => t.slug)
    }
  };
}

const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const report = verifyDist();
  console.log(
    `[verify-dist] files=${report.summary.totalFiles}/${CF_MAX_FILE_COUNT}, ` +
      `total=${(report.summary.totalBytes / 1048576).toFixed(2)} MiB, ` +
      `max=${(report.summary.maxFileBytes / 1048576).toFixed(2)} MiB (${report.summary.maxFileRel}), ` +
      `trips=[${(report.summary.mountedTrips ?? []).join(', ')}]`
  );
  for (const warning of report.warnings) {
    console.warn(`[verify-dist] WARN: ${warning}`);
  }
  if (!report.ok) {
    for (const error of report.errors) {
      console.error(`[verify-dist] ERROR: ${error}`);
    }
    process.exit(1);
  }
  console.log('[verify-dist] PASS');
}
