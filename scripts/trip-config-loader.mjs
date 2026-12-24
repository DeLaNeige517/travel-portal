import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, posix, resolve } from 'node:path';

export const CF_MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MiB (26,214,400 bytes)
export const CF_WARN_FILE_BYTES = 20 * 1024 * 1024; // 20 MiB warning threshold
export const CF_MAX_FILE_COUNT = 20_000;

export const GLOBAL_BLOCKED_SEGMENTS = new Set([
  '.git',
  '.github',
  'node_modules',
  '.playwright-cli',
  '.wrangler',
  '.superpowers',
  'output',
  'exports'
]);

export const GLOBAL_BLOCKED_PATTERNS = [
  '.DS_Store',
  '**/.DS_Store',
  '.gitignore',
  '**/.gitignore',
  '.gitattributes',
  '**/.gitattributes',
  '.editorconfig',
  '**/.editorconfig',
  '.env',
  '.env.*',
  '**/.env',
  '**/.env.*',
  'trip-local.js',
  '**/trip-local.js',
  '*.local.*',
  '**/*.local.*',
  '*.pem',
  '**/*.pem',
  '*.key',
  '**/*.key',
  '*.map',
  '**/*.map',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tsconfig.*.json'
];

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf'
};

export function getMimeType(filePath) {
  return MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function globToRegExp(pattern) {
  const normalized = pattern.replace(/\\/g, '/').replace(/^\.\//, '');
  let regexStr = '^';
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (ch === '*') {
      if (normalized[i + 1] === '*') {
        if (normalized[i + 2] === '/') {
          regexStr += '(?:.*/)?';
          i += 3;
        } else {
          regexStr += '.*';
          i += 2;
        }
      } else {
        regexStr += '[^/]*';
        i += 1;
      }
    } else if (ch === '?') {
      regexStr += '[^/]';
      i += 1;
    } else if ('\\^$.|+()[]{}'.includes(ch)) {
      regexStr += `\\${ch}`;
      i += 1;
    } else {
      regexStr += ch;
      i += 1;
    }
  }
  regexStr += '$';
  return new RegExp(regexStr);
}

export function matchesGlobPattern(relPath, pattern) {
  const cleanPath = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const cleanPattern = pattern.replace(/\\/g, '/').replace(/^\/+/, '');
  if (globToRegExp(cleanPattern).test(cleanPath)) {
    return true;
  }
  // If pattern has no slash (e.g. "*.md" or ".DS_Store"), also match basename at any depth
  if (!cleanPattern.includes('/')) {
    const base = posix.basename(cleanPath);
    return globToRegExp(cleanPattern).test(base);
  }
  return false;
}

export function isGloballyBlocked(relPath) {
  const clean = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = clean.split('/').filter(Boolean);
  for (const segment of segments) {
    if (GLOBAL_BLOCKED_SEGMENTS.has(segment)) {
      return true;
    }
  }
  return GLOBAL_BLOCKED_PATTERNS.some((pattern) => matchesGlobPattern(clean, pattern));
}

export function isExcludedForTrip(relPath, excludePatterns = [], includePatterns = undefined) {
  const clean = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!clean) return true;
  if (isGloballyBlocked(clean)) {
    return true;
  }
  if (Array.isArray(excludePatterns) && excludePatterns.some((pattern) => matchesGlobPattern(clean, pattern))) {
    return true;
  }
  if (Array.isArray(includePatterns) && includePatterns.length > 0) {
    return !includePatterns.some((pattern) => matchesGlobPattern(clean, pattern));
  }
  return false;
}

export function loadPortalAndTripConfigs(rootDir = process.cwd()) {
  const absRoot = resolve(rootDir);
  const portalPath = join(absRoot, 'content', 'portal.config.json');
  if (!existsSync(portalPath)) {
    throw new Error(`Missing portal config at ${portalPath}`);
  }
  const portal = JSON.parse(readFileSync(portalPath, 'utf8'));

  const tripsDir = join(absRoot, 'content', 'trips');
  if (!existsSync(tripsDir)) {
    throw new Error(`Missing trips directory at ${tripsDir}`);
  }

  const tripFolders = readdirSync(tripsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const tripEntries = [];
  for (const folder of tripFolders) {
    const configPath = join(tripsDir, folder, 'trip.config.json');
    if (!existsSync(configPath)) continue;
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    tripEntries.push({
      slug: folder,
      configPath,
      config
    });
  }

  const enabledTrips = tripEntries
    .map((entry) => entry.config)
    .filter((trip) => trip.enabled === true)
    .sort((a, b) => a.catalog.startDate.localeCompare(b.catalog.startDate));

  return {
    portalPath,
    portal,
    tripEntries,
    enabledTrips
  };
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectTripBridgeIntoHtml(html, trip) {
  if (html.includes('/__portal-bridge/trip-bridge.js')) {
    return html;
  }

  const slug = trip.slug;
  const scheme = trip.theme?.colorScheme === 'dark' ? 'dark' : 'light';
  const bridge = trip.site?.bridge ?? trip.bridge ?? {};
  const enabled = bridge.enabled !== false;
  const pillPosition = bridge.returnPillPosition || 'bottom-left';
  const mobileOffsetBottom =
    typeof bridge.mobileOffsetBottom === 'number' ? String(bridge.mobileOffsetBottom) : '';
  const mobileOffsetTop =
    typeof bridge.mobileOffsetTop === 'number' ? String(bridge.mobileOffsetTop) : '';

  const hasIconLink = /<link\b[^>]*\brel=(["'])[^"']*\bicon\b[^"']*\1/i.test(html);
  const headTags = [
    ...(hasIconLink ? [] : ['  <link rel="icon" type="image/png" href="/favicon.png" />']),
    '  <link rel="stylesheet" href="/__portal-bridge/trip-bridge.css" />'
  ].join('\n');
  const attrs = [
    'defer',
    'src="/__portal-bridge/trip-bridge.js"',
    `data-trip-slug="${escapeAttr(slug)}"`,
    `data-trip-scheme="${escapeAttr(scheme)}"`,
    `data-pill-position="${escapeAttr(pillPosition)}"`,
    `data-bridge-enabled="${enabled ? 'true' : 'false'}"`
  ];
  if (mobileOffsetBottom) {
    attrs.push(`data-mobile-offset-bottom="${escapeAttr(mobileOffsetBottom)}"`);
  }
  if (mobileOffsetTop) {
    attrs.push(`data-mobile-offset-top="${escapeAttr(mobileOffsetTop)}"`);
  }
  const scriptTag = `  <script ${attrs.join(' ')}></script>`;

  let result = html;
  if (/<\/head>/i.test(result)) {
    result = result.replace(/<\/head>/i, `${headTags}\n</head>`);
  } else {
    result = `${headTags}\n${result}`;
  }

  if (/<\/body>/i.test(result)) {
    result = result.replace(/<\/body>/i, `${scriptTag}\n</body>`);
  } else {
    result = `${result}\n${scriptTag}\n`;
  }

  return result;
}

const ROOT_ASSET_ATTR_REGEX = /\b(href|src|poster|action)=(["'])\/(?!\/|__portal-bridge\/|trips\/|favicon\.png\b)([^"'#?][^"']*)\2/gi;
const ROOT_ASSET_CSS_URL_REGEX = /url\(\s*(["']?)\/(?!\/|__portal-bridge\/|trips\/)([^"')]+)\1\s*\)/gi;

export function detectRootAbsoluteAssetPaths(html) {
  const hits = [];
  for (const match of html.matchAll(ROOT_ASSET_ATTR_REGEX)) {
    const attr = match[1].toLowerCase();
    const targetPath = match[3];
    // Allow explicit root portal link href="/" (already excluded because targetPath requires >=1 char)
    // Ignore explicit portal root index.html link if an anchor links home
    if (attr === 'href' && targetPath === 'index.html') continue;
    hits.push(`${attr}="/${targetPath}"`);
  }
  for (const match of html.matchAll(ROOT_ASSET_CSS_URL_REGEX)) {
    hits.push(`url("/${match[2]}")`);
  }
  return hits;
}

export function rewriteRootAbsolutePathsInHtml(html, mountPath) {
  const normalizedBase = mountPath.endsWith('/') ? mountPath : `${mountPath}/`;
  let rewritten = html.replace(
    ROOT_ASSET_ATTR_REGEX,
    (full, attr, quote, targetPath) => {
      if (attr.toLowerCase() === 'href' && targetPath === 'index.html') {
        return full;
      }
      return `${attr}=${quote}${normalizedBase}${targetPath}${quote}`;
    }
  );
  rewritten = rewritten.replace(
    ROOT_ASSET_CSS_URL_REGEX,
    (_full, quote, targetPath) => `url(${quote}${normalizedBase}${targetPath}${quote})`
  );
  return rewritten;
}
