import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadPortalAndTripConfigs } from './trip-config-loader.mjs';

const EDITION_SLUG_PATTERN = /^\d{4}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEST_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseArgs(argv) {
  const args = {};
  for (const token of argv) {
    if (!token.startsWith('--')) continue;
    const eqIndex = token.indexOf('=');
    if (eqIndex === -1) {
      args[token.slice(2)] = 'true';
    } else {
      args[token.slice(2, eqIndex)] = token.slice(eqIndex + 1);
    }
  }
  return args;
}

const USAGE =
  'Usage: npm run trip:new -- --place=<place-slug> [--theme-slug=<ascii-theme>] [--start=YYYY-MM-DD] [--end=YYYY-MM-DD] [--destination=<dest-id>] [--destination-name="地名"] [--region="地区"] [--theme="主题"] [--edition="篇名"] [--title="旅程标题"] [--repo="https://github.com/..."] [--local-path="../repo-dir"]\n' +
  'Or pass --slug=YYYY-MM-<place>[-<theme>] directly.';

function isValidIsoDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(USAGE);
    process.exit(0);
  }

  const args = parseArgs(argv);
  const startDate = args.start || '2027-05-01';
  const endDate = args.end || startDate;
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    console.error(`Invalid date: --start="${startDate}" and --end="${endDate}" must be valid ISO YYYY-MM-DD dates.`);
    process.exit(1);
  }
  if (endDate < startDate) {
    console.error(`Invalid date range: --end (${endDate}) cannot precede --start (${startDate}).`);
    process.exit(1);
  }
  const yearMonth = startDate.slice(0, 7);

  const placeSlug = (args.place || args.destination || '').trim().toLowerCase();
  const themeSlug = (args['theme-slug'] || '').trim().toLowerCase();
  const rawSlug = args.slug
    ? args.slug.trim().toLowerCase()
    : placeSlug
      ? `${yearMonth}-${placeSlug}${themeSlug ? `-${themeSlug}` : ''}`
      : '';

  if (!EDITION_SLUG_PATTERN.test(rawSlug)) {
    console.error(USAGE);
    process.exit(1);
  }

  const rootDir = process.cwd();
  const existing = loadPortalAndTripConfigs(rootDir).tripEntries;
  const occupied = new Set();
  for (const entry of existing) {
    occupied.add(entry.config.slug);
    for (const alias of entry.config.legacySlugAliases ?? []) {
      occupied.add(alias);
    }
  }

  if (occupied.has(rawSlug)) {
    console.error(`Slug collision: "${rawSlug}" is already used by an existing trip or alias.`);
    process.exit(1);
  }

  const tripDir = resolve(rootDir, 'content', 'trips', rawSlug);
  const configPath = join(tripDir, 'trip.config.json');
  if (existsSync(configPath)) {
    console.error(`Trip config already exists: ${configPath}`);
    process.exit(1);
  }

  const derivedDestId = (args.destination || placeSlug || rawSlug.replace(/^\d{4}-\d{2}-/, '')).toLowerCase();
  if (!DEST_ID_PATTERN.test(derivedDestId)) {
    console.error(`Invalid --destination id "${derivedDestId}" (must be lowercase ascii slug).`);
    process.exit(1);
  }

  const destinationName = args['destination-name'] || args.region || derivedDestId;
  const region = args.region || destinationName;
  const country = args.country || '中国';
  const theme = args.theme || '城市漫游';
  const editionLabel = args.edition || `${startDate.slice(0, 4)} ${theme}篇`;
  const title = args.title || `${destinationName} · ${theme}`;
  const repoUrl = args.repo || `https://github.com/DeLaNeige517/${rawSlug}.git`;
  const localPath = args['local-path'] || `../${rawSlug}`;

  const template = {
    schemaVersion: 1,
    slug: rawSlug,
    id: `${rawSlug}`,
    enabled: false,
    destination: {
      id: derivedDestId,
      name: destinationName,
      region,
      country
    },
    catalog: {
      title,
      localTitle: title,
      coverDisplayLines: [title],
      editionLabel,
      subtitle: 'Journey Notes',
      startDate,
      endDate,
      displayDate: `${startDate.replace(/-/g, '.')}-${endDate.slice(5).replace(/-/g, '.')}`,
      durationLabel: '5 天',
      region,
      theme,
      themes: [theme],
      tags: Array.from(new Set([region, destinationName, theme])),
      places: [destinationName],
      route: destinationName,
      compactRoute: destinationName,
      summary: '在此填写一段克制的旅行摘要。'
    },
    disclosure: {
      level: 'atmosphere',
      routePreviewText: '氛围意象 · 生成式影像 · 非实拍记录',
      isPreTrip: false
    },
    theme: {
      accent: '#1c4b66',
      accentSoft: 'rgba(28, 75, 102, 0.14)',
      surface: '#f5efe4',
      ink: '#1a1815',
      colorScheme: 'light',
      badgeTone: 'slate'
    },
    media: {
      cover: {
        src: `/assets/generated/optimized/image/journey-${rawSlug}-large-v1.webp`,
        srcSet: `/assets/generated/optimized/image/journey-${rawSlug}-small-v1.webp 480w, /assets/generated/optimized/image/journey-${rawSlug}-large-v1.webp 768w`,
        width: 768,
        height: 1152,
        alt: `${title}封面`
      },
      routePreview: {
        src: `/assets/generated/optimized/image/journey-${rawSlug}-landscape-large-v1.webp`,
        srcSet: `/assets/generated/optimized/image/journey-${rawSlug}-landscape-small-v1.webp 640w, /assets/generated/optimized/image/journey-${rawSlug}-landscape-large-v1.webp 1200w`,
        width: 1200,
        height: 630,
        alt: `${title}路线氛围画面`
      }
    },
    atlas: {
      label: destinationName,
      timelineTitle: `${destinationName}旅行`,
      coordinates: { x: 70, y: 55 },
      labelAlign: 'se',
      stops: [destinationName]
    },
    links: [
      { label: '查看完整旅程', path: '', icon: 'book', kind: 'primary' },
      { label: '每日行程', path: '#itinerary', icon: 'calendar', kind: 'deep-link' }
    ],
    source: {
      dateEvidence: 'TODO: record original date source from standalone trip repository'
    },
    site: {
      mode: 'mounted',
      entry: 'index.html',
      subPages: [],
      localPath,
      git: {
        repo: repoUrl,
        ref: 'main',
        private: true
      },
      build: {
        kind: 'static',
        root: '.'
      },
      exclude: ['*.md'],
      bridge: {
        enabled: true,
        returnPillPosition: 'bottom-left',
        mobileOffsetBottom: 20
      }
    }
  };

  mkdirSync(tripDir, { recursive: true });
  writeFileSync(configPath, `${JSON.stringify(template, null, 2)}\n`, 'utf8');

  console.log(`Created ${configPath} (enabled: false, canonical mount: /trips/${rawSlug}/)`);
  console.log('Standalone-repo onboarding steps:');
  console.log(`  1. Keep your trip website in its own standalone Git repo (${localPath} / ${repoUrl})`);
  console.log(`  2. Add responsive WebPs under public/assets/generated/optimized/image/journey-${rawSlug}-*-v1.webp`);
  console.log('  3. Pin site.git.ref to a verified commit SHA (and set site.build if using Vite/Astro/etc.)');
  console.log('  4. Flip "enabled": true and run npm test && npm run dev && npm run build');
}

main();
