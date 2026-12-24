import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  injectTripBridgeIntoHtml,
  isExcludedForTrip,
  isGloballyBlocked,
  loadPortalAndTripConfigs,
  rewriteRootAbsolutePathsInHtml
} from './trip-config-loader.mjs';

function buildGitAuthArgs(gitConfig) {
  const token = process.env.TRIPS_GITHUB_TOKEN || process.env.GITHUB_TOKEN || '';
  if (!token) {
    if (gitConfig?.private) {
      throw new Error(
        `Private repository "${gitConfig.repo}" requires TRIPS_GITHUB_TOKEN (or GITHUB_TOKEN) in git source mode.`
      );
    }
    return [];
  }
  const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
  return ['-c', `http.extraheader=AUTHORIZATION: basic ${basic}`];
}

function fetchTripFromGit(rootDir, trip, logger) {
  const gitCfg = trip.site?.git;
  if (!gitCfg?.repo || !gitCfg?.ref) {
    throw new Error(`Trip "${trip.slug}" is missing site.git.repo or site.git.ref for git source mode.`);
  }

  const cacheDir = resolve(rootDir, 'output', 'trips-cache', trip.slug);
  mkdirSync(cacheDir, { recursive: true });
  const authArgs = buildGitAuthArgs(gitCfg);

  if (!existsSync(join(cacheDir, '.git'))) {
    execFileSync('git', ['init', '-q'], { cwd: cacheDir, stdio: 'pipe' });
    execFileSync('git', ['remote', 'add', 'origin', gitCfg.repo], { cwd: cacheDir, stdio: 'pipe' });
  } else {
    execFileSync('git', ['remote', 'set-url', 'origin', gitCfg.repo], { cwd: cacheDir, stdio: 'pipe' });
  }

  logger.log(`[assemble] fetching ${trip.slug} (${gitCfg.ref}) via git...`);
  execFileSync(
    'git',
    [...authArgs, 'fetch', '--depth', '1', 'origin', gitCfg.ref],
    { cwd: cacheDir, stdio: 'pipe' }
  );
  execFileSync('git', ['checkout', '-q', '--force', 'FETCH_HEAD'], { cwd: cacheDir, stdio: 'pipe' });
  return cacheDir;
}

function resolveTripSourceDir(rootDir, trip, sourceMode, logger) {
  const localCandidate = trip.site?.localPath
    ? resolve(rootDir, trip.site.localPath)
    : null;

  if (sourceMode === 'local') {
    if (!localCandidate || !existsSync(localCandidate)) {
      throw new Error(
        `Trip "${trip.slug}" localPath not found: ${localCandidate ?? '(unset)'}`
      );
    }
    return localCandidate;
  }

  if (sourceMode === 'git') {
    return fetchTripFromGit(rootDir, trip, logger);
  }

  // auto mode: prefer local sibling repo when present, otherwise fetch via git
  if (localCandidate && existsSync(localCandidate)) {
    return localCandidate;
  }
  return fetchTripFromGit(rootDir, trip, logger);
}

function prepareTripBuildRoot(rootDir, trip, sourceDir, logger) {
  const build = trip.site?.build ?? { kind: 'static', root: '.' };
  if (build.kind === 'command') {
    if (!build.command || !build.outDir) {
      throw new Error(`Trip "${trip.slug}" with build.kind="command" must define command and outDir.`);
    }
    const stagingDir = resolve(rootDir, 'output', 'trips-staging', trip.slug);
    rmSync(stagingDir, { recursive: true, force: true });
    mkdirSync(stagingDir, { recursive: true });
    cpSync(sourceDir, stagingDir, { recursive: true });

    logger.log(`[assemble] building ${trip.slug} with "${build.command}"...`);
    execFileSync('sh', ['-c', build.command], {
      cwd: stagingDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        PUBLIC_BASE_PATH: `/trips/${trip.slug}/`
      }
    });

    const outDir = resolve(stagingDir, build.outDir);
    if (!existsSync(outDir)) {
      throw new Error(`Trip "${trip.slug}" build outDir not found: ${outDir}`);
    }
    return outDir;
  }

  const subRoot = build.root && build.root !== '.' ? resolve(sourceDir, build.root) : sourceDir;
  if (!existsSync(subRoot)) {
    throw new Error(`Trip "${trip.slug}" static root not found: ${subRoot}`);
  }
  return subRoot;
}

function walkAndCopyFiltered({
  sourceRoot,
  realSourceRoot,
  currentDir,
  destRoot,
  trip,
  stats
}) {
  const entries = readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const absEntry = join(currentDir, entry.name);
    const relPosix = relative(sourceRoot, absEntry).replace(/\\/g, '/');

    if (isExcludedForTrip(relPosix, trip.site?.exclude, trip.site?.include)) {
      stats.skipped += 1;
      continue;
    }

    const lstat = lstatSync(absEntry);
    if (lstat.isSymbolicLink()) {
      const targetReal = realpathSync(absEntry);
      if (targetReal !== realSourceRoot && !targetReal.startsWith(`${realSourceRoot}/`)) {
        throw new Error(
          `Security error: symlink "${relPosix}" in trip "${trip.slug}" escapes source root (${targetReal})`
        );
      }
    }

    if (lstat.isDirectory()) {
      walkAndCopyFiltered({
        sourceRoot,
        realSourceRoot,
        currentDir: absEntry,
        destRoot,
        trip,
        stats
      });
      continue;
    }

    if (!lstat.isFile()) continue;

    const destPath = join(destRoot, relPosix);
    mkdirSync(dirname(destPath), { recursive: true });

    const redaction = trip.site?.redactions?.find((r) => r.file === relPosix);
    if (redaction) {
      writeFileSync(destPath, redaction.replacement, 'utf8');
      stats.redacted += 1;
      stats.copied += 1;
      stats.bytes += Buffer.byteLength(redaction.replacement, 'utf8');
      continue;
    }

    const ext = extname(absEntry).toLowerCase();
    if (ext === '.html' || ext === '.htm') {
      let html = readFileSync(absEntry, 'utf8');
      if (trip.site?.rewriteBasePaths) {
        html = rewriteRootAbsolutePathsInHtml(html, `/trips/${trip.slug}/`);
      }
      html = injectTripBridgeIntoHtml(html, trip);
      writeFileSync(destPath, html, 'utf8');
      stats.htmlInjected += 1;
      stats.copied += 1;
      stats.bytes += Buffer.byteLength(html, 'utf8');
    } else {
      copyFileSync(absEntry, destPath);
      stats.copied += 1;
      stats.bytes += statSync(destPath).size;
    }
  }
}

export function assembleSingleTrip({
  rootDir,
  distDir,
  trip,
  sourceMode = 'auto',
  logger = console
}) {
  if (trip.site?.mode !== 'mounted') {
    return { slug: trip.slug, skipped: true, reason: 'external' };
  }

  const sourceDir = resolveTripSourceDir(rootDir, trip, sourceMode, logger);
  const buildRoot = prepareTripBuildRoot(rootDir, trip, sourceDir, logger);
  const realBuildRoot = realpathSync(buildRoot);

  const destRoot = resolve(distDir, 'trips', trip.slug);
  rmSync(destRoot, { recursive: true, force: true });
  mkdirSync(destRoot, { recursive: true });

  const stats = {
    slug: trip.slug,
    copied: 0,
    skipped: 0,
    htmlInjected: 0,
    redacted: 0,
    bytes: 0
  };

  walkAndCopyFiltered({
    sourceRoot: buildRoot,
    realSourceRoot: realBuildRoot,
    currentDir: buildRoot,
    destRoot,
    trip,
    stats
  });

  const entryFile = join(destRoot, trip.site?.entry || 'index.html');
  if (!existsSync(entryFile)) {
    throw new Error(`Assembled trip "${trip.slug}" is missing entry file ${entryFile}`);
  }

  return stats;
}

function collectReferencedPortalAssets(rootDir, distDir) {
  const referenced = new Set();
  const assetRegex = /\/assets\/generated\/[A-Za-z0-9_./-]+/g;

  const scanText = (text) => {
    for (const match of text.matchAll(assetRegex)) {
      referenced.add(match[0]);
    }
  };

  // Scan portal & trip configs
  const { portal, enabledTrips } = loadPortalAndTripConfigs(rootDir);
  scanText(JSON.stringify(portal));
  scanText(JSON.stringify(enabledTrips));

  // Scan built portal HTML, CSS, and JS under dist/
  const portalFilesToScan = [join(distDir, 'index.html'), join(distDir, '404.html')];
  const appAssetsDir = join(distDir, 'assets', 'app');
  if (existsSync(appAssetsDir)) {
    for (const file of readdirSync(appAssetsDir)) {
      if (/\.(js|css|html|json)$/i.test(file)) {
        portalFilesToScan.push(join(appAssetsDir, file));
      }
    }
  }
  for (const filePath of portalFilesToScan) {
    if (existsSync(filePath)) {
      scanText(readFileSync(filePath, 'utf8'));
    }
  }

  return referenced;
}

/**
 * Cleans dist/ ONLY (never modifies public/):
 * 1. Removes globally blocked clutter (e.g. .DS_Store copied from public/)
 * 2. Prunes unreferenced legacy files inside dist/assets/generated/ (e.g. legacy MP4s/JPGs)
 */
export function pruneDistHygiene({ rootDir, distDir, logger = console }) {
  const removed = [];

  const sweepBlocked = (dir) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      const rel = relative(distDir, abs).replace(/\\/g, '/');
      if (isGloballyBlocked(rel)) {
        rmSync(abs, { recursive: true, force: true });
        removed.push(rel);
      } else if (entry.isDirectory()) {
        sweepBlocked(abs);
      }
    }
  };
  sweepBlocked(distDir);

  const generatedDir = join(distDir, 'assets', 'generated');
  if (existsSync(generatedDir)) {
    const referenced = collectReferencedPortalAssets(rootDir, distDir);
    const sweepUnreferenced = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const abs = join(dir, entry.name);
        if (entry.isDirectory()) {
          sweepUnreferenced(abs);
          if (readdirSync(abs).length === 0) {
            rmSync(abs, { recursive: true, force: true });
          }
        } else if (entry.isFile()) {
          const publicRel = `/${relative(distDir, abs).replace(/\\/g, '/')}`;
          if (!referenced.has(publicRel)) {
            rmSync(abs, { force: true });
            removed.push(publicRel.slice(1));
          }
        }
      }
    };
    sweepUnreferenced(generatedDir);
  }

  if (removed.length > 0) {
    logger.log(`[hygiene] pruned ${removed.length} unreferenced/blocked artifact(s) from dist/`);
  }
  return removed;
}

function writeLegacyAliasRedirects({ rootDir, distDir, enabledTrips, logger = console }) {
  const rules = [];
  for (const trip of enabledTrips) {
    if (trip.site?.mode !== 'mounted') continue;
    for (const alias of trip.legacySlugAliases ?? []) {
      rules.push(`/trips/${alias} /trips/${trip.slug}/ 301`);
      rules.push(`/trips/${alias}/* /trips/${trip.slug}/:splat 301`);
    }
  }
  const redirectsPath = join(distDir, '_redirects');
  const publicRedirectsPath = join(rootDir, 'public', '_redirects');
  const baseContent = existsSync(publicRedirectsPath)
    ? readFileSync(publicRedirectsPath, 'utf8').trimEnd()
    : '';

  if (rules.length === 0) {
    if (baseContent) {
      writeFileSync(redirectsPath, `${baseContent}\n`, 'utf8');
    } else {
      rmSync(redirectsPath, { force: true });
    }
    return [];
  }

  const generatedBlock = [
    '# Auto-generated legacy trip slug aliases (from content/trips/*/trip.config.json)',
    ...rules
  ].join('\n');
  const content = baseContent ? `${baseContent}\n\n${generatedBlock}\n` : `${generatedBlock}\n`;
  writeFileSync(redirectsPath, content, 'utf8');
  logger.log(`[assemble] wrote ${rules.length} legacy alias redirect rule(s) to dist/_redirects`);
  return rules;
}

export function assembleAllTrips({
  rootDir = process.cwd(),
  distDir = resolve(rootDir, 'dist'),
  sourceMode = process.env.TRIPS_SOURCE || 'auto',
  logger = console
} = {}) {
  const { enabledTrips } = loadPortalAndTripConfigs(rootDir);
  const tripsDistRoot = resolve(distDir, 'trips');
  rmSync(tripsDistRoot, { recursive: true, force: true });

  const results = [];
  for (const trip of enabledTrips) {
    if (trip.site?.mode !== 'mounted') continue;
    const stats = assembleSingleTrip({
      rootDir,
      distDir,
      trip,
      sourceMode,
      logger
    });
    results.push(stats);
    logger.log(
      `[assemble] /trips/${stats.slug}/ -> ${stats.copied} files (${(stats.bytes / 1048576).toFixed(2)} MiB), ` +
        `${stats.htmlInjected} HTML bridged, ${stats.skipped} excluded`
    );
  }

  const redirects = writeLegacyAliasRedirects({ rootDir, distDir, enabledTrips, logger });
  const pruned = pruneDistHygiene({ rootDir, distDir, logger });
  return { results, redirects, pruned };
}

function parseCliArgs(argv) {
  let sourceMode = process.env.TRIPS_SOURCE || 'auto';
  for (const arg of argv) {
    if (arg.startsWith('--source=')) {
      sourceMode = arg.slice('--source='.length);
    }
  }
  if (!['auto', 'local', 'git'].includes(sourceMode)) {
    throw new Error(`Invalid --source="${sourceMode}". Expected auto, local, or git.`);
  }
  return { sourceMode };
}

const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const { sourceMode } = parseCliArgs(process.argv.slice(2));
  assembleAllTrips({ sourceMode });
}
