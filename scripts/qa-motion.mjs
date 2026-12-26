#!/usr/bin/env node
/**
 * Motion Craft & CSS Hygiene Gate (`npm run qa:motion`)
 *
 * Performs both static stylesheet verification and live production-preview
 * browser verification against `dist/`:
 *   1. Static CSS rules across `src/styles.css` & `src/styles/*.css`:
 *      - 0 `transition: all` / `transition-property: all`
 *      - 0 bare `ease` timing functions
 *      - 0 whole-block `opacity: 0` scroll-reveal traps
 *      - 0 static `will-change` declarations (must be scoped to active animation states)
 *      - 0 `backdrop-filter` in journeys/theater/cinema/atlas/archive.css
 *   2. Runtime verification on `dist/` in real headless Chrome:
 *      - Mobile (<= 640px) `.masthead` has computed `backdropFilter === 'none'`
 *      - Idle page has 0 visible elements with `will-change !== 'auto'`
 *      - Scrolling full page reveals 0 whole-block sections trapped at `opacity: 0`
 *      - Switching books on 3D Stage triggers 0 layout-property transitions & no cascade explosion
 *      - Book-flip theater transition writes 0 layout properties (`left`/`top`/`width`/`height`/`borderRadius`) during rAF
 *      - Visible text font-size >= 12px & 0px horizontal overflow across 5 viewports
 *        (1440x900, 768x1024, 390x844, 360x780, 844x390)
 *      - `prefers-reduced-motion: reduce` degrades immediately across shelf, filter drawer, and theater
 */

import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const STYLES_DIR = path.join(ROOT_DIR, 'src', 'styles');
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const ZERO_BACKDROP_FILES = new Set([
  'journeys.css',
  'theater.css',
  'cinema.css',
  'atlas.css',
  'archive.css',
]);

const ALLOWED_ACTIVE_WILL_CHANGE_RE =
  /(\.isAnimating|\[data-phase=["']?(opening|turning|closing)["']?\])/;

const VIEWPORTS = [
  { name: 'Desktop 1440x900', width: 1440, height: 900, isMobile: false },
  { name: 'iPad Portrait 768x1024', width: 768, height: 1024, isMobile: false },
  { name: 'Mobile 390x844', width: 390, height: 844, isMobile: true },
  { name: 'Mobile Small 360x780', width: 360, height: 780, isMobile: true },
  { name: 'Mobile Landscape 844x390', width: 844, height: 390, isMobile: true },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseArgs(argv) {
  const opts = { url: null, port: null, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      opts.url = argv[++i];
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length);
    } else if (arg === '--port' && argv[i + 1]) {
      opts.port = Number(argv[++i]);
    } else if (arg.startsWith('--port=')) {
      opts.port = Number(arg.slice('--port='.length));
    } else if (arg === '--json') {
      opts.json = true;
    }
  }
  return opts;
}

function findFreePort(preferred = 4180) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', () => {
      const fallback = net.createServer();
      fallback.unref();
      fallback.on('error', reject);
      fallback.listen(0, '127.0.0.1', () => {
        const addr = fallback.address();
        const port = typeof addr === 'object' && addr ? addr.port : 4190;
        fallback.close(() => resolve(port));
      });
    });
    server.listen(preferred, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : preferred;
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { method: 'GET' });
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(150);
  }
  throw new Error(`Preview server did not respond 200 at ${url} within ${timeoutMs}ms`);
}

async function startPreviewServer(preferredPort) {
  if (!existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html not found. Run `npm run build` before `npm run qa:motion`.');
  }
  const port = preferredPort || (await findFreePort(4180));
  const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: ROOT_DIR,
      stdio: ['ignore', 'ignore', 'pipe'],
      detached: process.platform !== 'win32',
    }
  );

  let stderr = '';
  child.stderr?.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  const killTree = (sig) => {
    if (child.exitCode !== null) return;
    try {
      if (process.platform !== 'win32' && child.pid) {
        process.kill(-child.pid, sig);
      } else {
        child.kill(sig);
      }
    } catch {
      try {
        child.kill(sig);
      } catch {
        // already dead
      }
    }
  };

  const stop = async () => {
    if (child.exitCode !== null) return;
    killTree('SIGTERM');
    await Promise.race([
      new Promise((resolve) => child.once('exit', resolve)),
      sleep(1500).then(() => killTree('SIGKILL')),
    ]);
    child.stderr?.destroy();
    child.unref();
  };

  const url = `http://127.0.0.1:${port}`;
  try {
    await waitForServer(url);
  } catch (err) {
    await stop();
    throw new Error(`${err.message}\n${stderr.trim()}`);
  }

  return { url, stop };
}

function getExecutablePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  if (existsSync(MAC_CHROME)) {
    return MAC_CHROME;
  }
  return undefined;
}

function parseCssRules(source, fileLabel) {
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, ' ')
  );
  const rules = [];
  const stack = [];
  let buf = '';
  let line = 1;
  let selectorLine = 1;

  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (ch === '\n') {
      line += 1;
      buf += ch;
      continue;
    }
    if (ch === '{') {
      const header = buf.trim().replace(/\s+/g, ' ');
      stack.push({ header, line: selectorLine, decls: [] });
      buf = '';
      selectorLine = line;
      continue;
    }
    if (ch === '}') {
      const declTail = buf.trim();
      if (declTail && stack.length > 0) {
        stack[stack.length - 1].decls.push({ text: declTail, line });
      }
      const completed = stack.pop();
      if (completed) {
        const ancestors = stack.map((s) => s.header);
        rules.push({
          file: fileLabel,
          selector: completed.header,
          ancestors,
          line: completed.line,
          decls: completed.decls,
        });
      }
      buf = '';
      selectorLine = line;
      continue;
    }
    if (ch === ';') {
      const decl = buf.trim();
      if (decl && stack.length > 0) {
        stack[stack.length - 1].decls.push({ text: decl, line });
      }
      buf = '';
      selectorLine = line;
      continue;
    }
    if (!buf.trim() && !/\s/.test(ch)) {
      selectorLine = line;
    }
    buf += ch;
  }

  return rules;
}

function auditStaticCss() {
  const cssFiles = [
    path.join(ROOT_DIR, 'src', 'styles.css'),
    ...readdirSync(STYLES_DIR)
      .filter((f) => f.endsWith('.css'))
      .sort()
      .map((f) => path.join(STYLES_DIR, f)),
  ].filter((p) => existsSync(p));

  const findings = {
    transitionAll: [],
    bareEase: [],
    staticWillChange: [],
    forbiddenBackdropFilter: [],
    scrollRevealOpacityTrap: [],
  };

  for (const fullPath of cssFiles) {
    const rel = path.relative(ROOT_DIR, fullPath);
    const base = path.basename(fullPath);
    const content = readFileSync(fullPath, 'utf8');
    const rules = parseCssRules(content, rel);

    for (const rule of rules) {
      const inKeyframes = rule.ancestors.some((a) => a.startsWith('@keyframes'));
      const inReduced = rule.ancestors.some((a) => a.includes('prefers-reduced-motion'));

      for (const decl of rule.decls) {
        const colonIdx = decl.text.indexOf(':');
        if (colonIdx === -1) continue;
        const prop = decl.text.slice(0, colonIdx).trim().toLowerCase();
        const val = decl.text.slice(colonIdx + 1).trim();

        if (
          (prop === 'transition' && /(^|[\s,])all([\s,]|$)/i.test(val)) ||
          (prop === 'transition-property' && /(^|[\s,])all([\s,]|$)/i.test(val))
        ) {
          findings.transitionAll.push(`${rel}:${decl.line} ${rule.selector} { ${decl.text} }`);
        }

        if (
          !inReduced &&
          (prop === 'transition' ||
            prop === 'transition-timing-function' ||
            prop === 'animation' ||
            prop === 'animation-timing-function')
        ) {
          const valNoVars = val.replace(/var\([^)]*\)/g, '');
          if (/(^|[\s,])ease(?![-\w])/.test(valNoVars)) {
            findings.bareEase.push(`${rel}:${decl.line} ${rule.selector} { ${decl.text} }`);
          }
        }

        if (prop === 'will-change' && val.toLowerCase() !== 'auto') {
          if (!ALLOWED_ACTIVE_WILL_CHANGE_RE.test(rule.selector)) {
            findings.staticWillChange.push(
              `${rel}:${decl.line} ${rule.selector} { ${decl.text} }`
            );
          }
        }

        if (
          (prop === 'backdrop-filter' || prop === '-webkit-backdrop-filter') &&
          val.toLowerCase() !== 'none' &&
          ZERO_BACKDROP_FILES.has(base)
        ) {
          findings.forbiddenBackdropFilter.push(
            `${rel}:${decl.line} ${rule.selector} { ${decl.text} }`
          );
        }

        if (
          !inKeyframes &&
          prop === 'opacity' &&
          /^0(\.0+)?$/.test(val) &&
          /(section|reveal|scroll|band|header|cardGrid|sectionInner)/i.test(rule.selector) &&
          !/(::before|::after|Hint|Backdrop|Scrim|Modal|Theater|Drawer)/i.test(rule.selector)
        ) {
          findings.scrollRevealOpacityTrap.push(
            `${rel}:${decl.line} ${rule.selector} { ${decl.text} }`
          );
        }
      }
    }
  }

  return findings;
}

async function auditViewportTypographyAndOverflow(browser, baseUrl, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.isMobile ? 2 : 1,
    isMobile: vp.isMobile,
    hasTouch: vp.isMobile,
  });
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);

  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y <= h; y += Math.max(300, window.innerHeight * 0.7)) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(300);

  const metrics = await page.evaluate(() => {
    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    const activeWillChange = [];
    const smallFonts = [];
    const hiddenSections = [];

    for (const sec of document.querySelectorAll('main > section, footer')) {
      const s = getComputedStyle(sec);
      if (parseFloat(s.opacity) < 0.9) {
        hiddenSections.push({
          id: sec.id || sec.className,
          opacity: s.opacity,
        });
      }
    }

    const masthead = document.querySelector('.masthead');
    const mastheadBackdrop = masthead ? getComputedStyle(masthead).backdropFilter : 'none';

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    let el = walker.nextNode();
    while (el) {
      if (el instanceof HTMLElement) {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const isVis =
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          parseFloat(style.opacity) > 0.05 &&
          rect.width > 1 &&
          rect.height > 1;

        if (isVis && style.willChange && style.willChange !== 'auto') {
          activeWillChange.push(
            `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}: ${style.willChange}`
          );
        }

        if (isVis && !el.closest('[aria-hidden="true"]') && !el.classList.contains('skipLink')) {
          const directText = [...el.childNodes]
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent?.trim() || '')
            .join('');
          if (directText.length > 0) {
            const fs = parseFloat(style.fontSize);
            if (fs < 11.95) {
              smallFonts.push({
                selector: `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.') : ''}`,
                fontSize: Number(fs.toFixed(2)),
                text: directText.slice(0, 28),
              });
            }
          }
        }
      }
      el = walker.nextNode();
    }

    return {
      overflowPx,
      mastheadBackdrop,
      activeWillChange,
      smallFonts,
      hiddenSections,
    };
  });

  await context.close();
  return { name: vp.name, width: vp.width, height: vp.height, ...metrics };
}

async function auditRuntimeMotionBehavior(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Animation.enable');

  const animEvents = [];
  cdp.on('Animation.animationStarted', (ev) => {
    animEvents.push({
      type: ev.animation.type,
      name: ev.animation.name,
      duration: ev.animation.source?.duration ?? 0,
    });
  });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.getElementById('journeys')?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await page.waitForTimeout(400);

  // 1. Shelf book switch: ensure no cascading CSS transition explosion & zero layout transitions
  const beforeSwitch = animEvents.length;
  await page.locator('.folioStageArrow.isNext').click();
  await page.waitForTimeout(650);
  const switchAnims = animEvents.slice(beforeSwitch);
  const layoutProps = /^(width|height|top|left|right|bottom|margin|padding)/i;
  const layoutTransitions = switchAnims.filter(
    (a) => a.type === 'CSSTransition' && layoutProps.test(a.name)
  );

  // 2. Two-Stage Book Open + Page-Turn rAF zero-reflow mutation audit:
  //    Track layout properties AFTER one-time `primeBookLayers` makes `.theaterBook3d` visible.
  await page.evaluate(() => {
    window.__qaFlipLayoutWrites = [];
    const trackedProps = ['left', 'top', 'width', 'height', 'borderRadius', 'boxShadow'];
    const selector =
      '.theaterBook3d, .bookSpreadLeaf, .bookTurnUnderShadow, .bookTurnSheen, .bookInnerPage, .bookFrontLeaf, .bookVellumLeaf, .bookDropShadow, .bookRightPageThickness, .bookBottomPageThickness';
    let armed = false;
    const baseline = new WeakMap();

    const snapshot = (el) => {
      const vals = {};
      for (const p of trackedProps) vals[p] = el.style[p] || '';
      return vals;
    };

    const obs = new MutationObserver((records) => {
      const bookEl = document.querySelector('.theaterBook3d');
      if (!armed) {
        if (bookEl && bookEl.style.visibility === 'visible') {
          armed = true;
          for (const node of document.querySelectorAll(selector)) {
            if (node instanceof HTMLElement) baseline.set(node, snapshot(node));
          }
        }
        return;
      }

      const seen = new Set();
      for (const rec of records) {
        const el = rec.target;
        if (!(el instanceof HTMLElement) || seen.has(el) || !el.matches(selector)) continue;
        seen.add(el);
        const prev = baseline.get(el) || {};
        const curr = snapshot(el);
        for (const p of trackedProps) {
          if (prev[p] !== undefined && prev[p] !== curr[p]) {
            window.__qaFlipLayoutWrites.push({
              el: el.className,
              prop: p,
              from: prev[p],
              to: curr[p],
            });
          }
        }
        baseline.set(el, curr);
      }
    });

    obs.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['style'],
    });
    window.__qaStyleObs = obs;
  });

  const activeBox = await page
    .locator('.folioCardSlot.isStageActive .folioCoverTrigger')
    .first()
    .boundingBox();
  await page.mouse.click(activeBox.x + activeBox.width / 2, activeBox.y + activeBox.height / 2);
  // Stage 1 must settle into resting Editorial Overview (`preview`) and NOT auto-jump
  await page.waitForSelector('.tripTheaterRoot[data-phase="preview"]', { timeout: 6000 });
  await page.waitForTimeout(400);
  const overviewState = await page.evaluate(() => ({
    stayedInPreview:
      document.querySelector('.tripTheaterRoot')?.getAttribute('data-phase') === 'preview',
    hasStandaloneLink: Boolean(document.querySelector('.tripStandaloneLink')),
  }));

  // Stage 2: active user click on Primary CTA triggers 3D Page-Turn into live sub-site
  await page.locator('.bookInnerEnterBtn').click();
  await page.waitForSelector('.tripTheaterRoot[data-phase="open"]', { timeout: 6000 });
  const flipLayoutWrites = await page.evaluate(() => {
    window.__qaStyleObs?.disconnect();
    return window.__qaFlipLayoutWrites || [];
  });

  // 3. Sub-site iframe scroll regression guard (no-move wheel + CDP mouse scroll + PageDown + Escape)
  await page.waitForTimeout(250);
  const openTouchAction = await page.evaluate(() => {
    const root = document.querySelector('.tripTheaterRoot');
    return root ? getComputedStyle(root).touchAction : 'unknown';
  });
  // No-move wheel immediately after CTA click (without relocating pointer)
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(220);
  const iframeWheelScrollTop = await page.evaluate(
    () => document.querySelector('iframe.tripStageFrame')?.contentDocument?.scrollingElement?.scrollTop ?? 0
  );
  // CDP compositor scroll gesture (catches Blink hit-test stale cache bugs on macOS trackpad)
  await cdp.send('Input.synthesizeScrollGesture', {
    x: 720,
    y: 450,
    yDistance: -300,
    gestureSourceType: 'mouse',
  });
  await page.waitForTimeout(220);
  const iframeCdpScrollTop = await page.evaluate(
    () => document.querySelector('iframe.tripStageFrame')?.contentDocument?.scrollingElement?.scrollTop ?? 0
  );
  // Keyboard PageDown immediately works because iframe owns focus on `open`
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(180);
  const iframeKeyScrollTop = await page.evaluate(
    () => document.querySelector('iframe.tripStageFrame')?.contentDocument?.scrollingElement?.scrollTop ?? 0
  );

  // Escape from inside focused iframe still closes cleanly via trip-bridge.js
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tripTheaterRoot', { state: 'detached', timeout: 6000 });

  // Also verify wheel + CDP scroll on dark/GSAP sub-site (2027-01-guangzhou) via Master Ledger
  await page.evaluate(() => {
    document.getElementById('topics')?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await page.waitForTimeout(220);
  await page.locator('a.ledgerRow[href*="/trips/2027-01-guangzhou/"]').click();
  await page.waitForSelector('.tripTheaterRoot[data-phase="preview"]', { timeout: 6000 });
  await page.waitForTimeout(450);
  await page.locator('.bookInnerEnterBtn').click();
  await page.waitForSelector('.tripTheaterRoot[data-phase="open"]', { timeout: 6000 });
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(220);
  await cdp.send('Input.synthesizeScrollGesture', {
    x: 720,
    y: 450,
    yDistance: -300,
    gestureSourceType: 'mouse',
  });
  await page.waitForTimeout(220);
  const gzWheelScrollTop = await page.evaluate(
    () => document.querySelector('iframe.tripStageFrame')?.contentDocument?.scrollingElement?.scrollTop ?? 0
  );
  await page.locator('.tripReturnBtn').click();
  await page.waitForSelector('.tripTheaterRoot', { state: 'detached', timeout: 6000 });
  await context.close();

  return {
    switchAnimCount: switchAnims.length,
    switchLayoutTransitions: layoutTransitions,
    flipLayoutWrites,
    stayedInPreview: overviewState.stayedInPreview,
    hasStandaloneLink: overviewState.hasStandaloneLink,
    openTouchAction,
    iframeKeyScrollTop,
    iframeWheelScrollTop,
    iframeCdpScrollTop,
    gzWheelScrollTop,
  };
}

async function auditReducedMotion(browser, baseUrl) {
  const desktopCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const dPage = await desktopCtx.newPage();
  await dPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await dPage.evaluate(() => {
    document.getElementById('journeys')?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await dPage.waitForTimeout(250);

  await dPage.locator('.folioStageArrow.isNext').click();
  await dPage.waitForTimeout(120);
  const shelfReduced = await dPage.evaluate(() => {
    const slots = [...document.querySelectorAll('.folioCardSlot.isStageSlot')];
    const hasRotateY = slots.some((el) => /rotateY\(/i.test(el.style.transform || ''));
    const activeIdx = slots.findIndex((el) => el.classList.contains('isStageActive'));
    return { hasRotateY, activeIdx };
  });

  const activeBox = await dPage
    .locator('.folioCardSlot.isStageActive .folioCoverTrigger')
    .first()
    .boundingBox();
  await dPage.mouse.click(activeBox.x + activeBox.width / 2, activeBox.y + activeBox.height / 2);
  await dPage.waitForSelector('.tripTheaterRoot[data-phase="preview"]', { timeout: 4000 });
  const theaterReducedEarly = await dPage.evaluate(() => {
    const iframe = document.querySelector('iframe.tripStageFrame');
    const leaf = document.querySelector('.bookFrontLeaf');
    return {
      iframeSrcImmediate: Boolean(iframe?.getAttribute('src')),
      leafDisplay: leaf ? getComputedStyle(leaf).display : 'none',
    };
  });
  await dPage.locator('.bookInnerEnterBtn').click();
  await dPage.waitForSelector('.tripTheaterRoot[data-phase="open"]', { timeout: 6000 });
  await dPage.locator('.tripReturnBtn').click();
  await dPage.waitForSelector('.tripTheaterRoot', { state: 'detached', timeout: 6000 });
  await desktopCtx.close();

  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const mPage = await mobileCtx.newPage();
  await mPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await mPage.evaluate(() => {
    document.getElementById('journeys')?.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  await mPage.waitForTimeout(200);
  await mPage.locator('.mobileFilterTrigger').click();
  await mPage.waitForSelector('#journey-filter-drawer', { timeout: 3000 });
  const drawerAnimCount = await mPage.evaluate(() => {
    const sheet = document.querySelector('.filterDrawerSheet');
    if (!sheet) return -1;
    return sheet
      .getAnimations()
      .filter((a) => (Number(a.effect?.getTiming().duration) || 0) > 20).length;
  });
  await mPage.keyboard.press('Escape');
  await mPage.waitForSelector('#journey-filter-drawer', { state: 'detached', timeout: 2000 });
  await mPage.waitForTimeout(80);
  const focusReturned = await mPage.evaluate(
    () => document.activeElement?.classList.contains('mobileFilterTrigger') ?? false
  );
  await mobileCtx.close();

  return {
    shelfHasRotateY: shelfReduced.hasRotateY,
    theaterIframeImmediate: theaterReducedEarly.iframeSrcImmediate,
    theaterCoverHidden: theaterReducedEarly.leafDisplay === 'none',
    drawerLongAnims: drawerAnimCount,
    drawerFocusReturned: focusReturned,
  };
}

function pad(str, len) {
  return String(str).padEnd(len, ' ');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const staticFindings = auditStaticCss();

  let server = null;
  let browser = null;

  const cleanup = async () => {
    if (browser) {
      await Promise.race([browser.close().catch(() => {}), sleep(2500)]);
      browser = null;
    }
    if (server) {
      await server.stop().catch(() => {});
      server = null;
    }
  };

  process.on('SIGINT', async () => {
    await cleanup();
    process.exit(130);
  });
  process.on('SIGTERM', async () => {
    await cleanup();
    process.exit(143);
  });

  try {
    const baseUrl = opts.url
      ? opts.url.replace(/\/$/, '')
      : (server = await startPreviewServer(opts.port)).url;
    const executablePath = getExecutablePath();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });

    const viewportAudits = [];
    for (const vp of VIEWPORTS) {
      viewportAudits.push(await auditViewportTypographyAndOverflow(browser, baseUrl, vp));
    }

    const runtimeMotion = await auditRuntimeMotionBehavior(browser, baseUrl);
    const reducedMotion = await auditReducedMotion(browser, baseUrl);

    const mobile390 = viewportAudits.find((v) => v.width === 390);
    const totalOverflow = viewportAudits.reduce((s, v) => s + v.overflowPx, 0);
    const totalSmallFonts = viewportAudits.reduce((s, v) => s + v.smallFonts.length, 0);
    const totalHiddenSections = viewportAudits.reduce((s, v) => s + v.hiddenSections.length, 0);
    const totalIdleWillChange = viewportAudits.reduce((s, v) => s + v.activeWillChange.length, 0);

    const checks = [
      {
        label: 'Static CSS: 0 transition: all',
        actual: String(staticFindings.transitionAll.length),
        budget: '0',
        pass: staticFindings.transitionAll.length === 0,
      },
      {
        label: 'Static CSS: 0 bare ease',
        actual: String(staticFindings.bareEase.length),
        budget: '0',
        pass: staticFindings.bareEase.length === 0,
      },
      {
        label: 'Static CSS: 0 static will-change',
        actual: String(staticFindings.staticWillChange.length),
        budget: '0',
        pass: staticFindings.staticWillChange.length === 0,
      },
      {
        label: 'Static CSS: 0 forbidden backdrop-filter',
        actual: String(staticFindings.forbiddenBackdropFilter.length),
        budget: '0',
        pass: staticFindings.forbiddenBackdropFilter.length === 0,
      },
      {
        label: 'Static+Runtime: 0 opacity:0 scroll traps',
        actual: `static=${staticFindings.scrollRevealOpacityTrap.length}, runtime=${totalHiddenSections}`,
        budget: '0 / 0',
        pass:
          staticFindings.scrollRevealOpacityTrap.length === 0 && totalHiddenSections === 0,
      },
      {
        label: 'Runtime: Mobile .masthead backdrop-filter',
        actual: mobile390?.mastheadBackdrop ?? 'unknown',
        budget: 'none',
        pass: mobile390?.mastheadBackdrop === 'none',
      },
      {
        label: 'Runtime: Idle will-change elements',
        actual: String(totalIdleWillChange),
        budget: '0',
        pass: totalIdleWillChange === 0,
      },
      {
        label: 'Runtime: Stage switch cascade / layout',
        actual: `anims=${runtimeMotion.switchAnimCount}, layout=${runtimeMotion.switchLayoutTransitions.length}`,
        budget: '<20 & 0 layout',
        pass:
          runtimeMotion.switchAnimCount < 20 &&
          runtimeMotion.switchLayoutTransitions.length === 0,
      },
      {
        label: 'Runtime: Book flip+turn rAF layout writes',
        actual: `${runtimeMotion.flipLayoutWrites.length} (preview=${runtimeMotion.stayedInPreview}, noStandalone=${!runtimeMotion.hasStandaloneLink})`,
        budget: '0 & rest/clean',
        pass:
          runtimeMotion.flipLayoutWrites.length === 0 &&
          runtimeMotion.stayedInPreview &&
          !runtimeMotion.hasStandaloneLink,
      },
      {
        label: 'Runtime: Open sub-site iframe scrolling',
        actual: `ta=${runtimeMotion.openTouchAction}, wheel=${Math.round(runtimeMotion.iframeWheelScrollTop)}px, cdp=${Math.round(runtimeMotion.iframeCdpScrollTop)}px, key=${Math.round(runtimeMotion.iframeKeyScrollTop)}px, gz=${Math.round(runtimeMotion.gzWheelScrollTop)}px`,
        budget: 'auto & progressive >0',
        pass:
          runtimeMotion.openTouchAction !== 'none' &&
          runtimeMotion.iframeWheelScrollTop > 0 &&
          runtimeMotion.iframeCdpScrollTop > runtimeMotion.iframeWheelScrollTop &&
          runtimeMotion.iframeKeyScrollTop > runtimeMotion.iframeCdpScrollTop &&
          runtimeMotion.gzWheelScrollTop > 400,
      },
      {
        label: '5 Viewports: 0px horizontal overflow',
        actual: `${totalOverflow}px total`,
        budget: '0px',
        pass: totalOverflow === 0,
      },
      {
        label: '5 Viewports: visible font-size >= 12px',
        actual: `${totalSmallFonts} violations`,
        budget: '0',
        pass: totalSmallFonts === 0,
      },
      {
        label: 'Reduced-motion degradation',
        actual: `rotY=${reducedMotion.shelfHasRotateY}, immedIframe=${reducedMotion.theaterIframeImmediate}, coverHidden=${reducedMotion.theaterCoverHidden}, drawerAnims=${reducedMotion.drawerLongAnims}`,
        budget: 'flat/immed/hidden/0',
        pass:
          !reducedMotion.shelfHasRotateY &&
          reducedMotion.theaterIframeImmediate &&
          reducedMotion.theaterCoverHidden &&
          reducedMotion.drawerLongAnims === 0 &&
          reducedMotion.drawerFocusReturned,
      },
    ];

    console.log('\n================ QA MOTION & CSS REPORT ================\n');
    console.log(`   ${pad('Check', 44)} ${pad('Actual', 34)} ${pad('Budget', 18)} Status`);
    console.log(`   ${'-'.repeat(104)}`);
    for (const c of checks) {
      console.log(
        `   ${pad(c.label, 44)} ${pad(c.actual, 34)} ${pad(c.budget, 18)} ${c.pass ? 'PASS' : 'FAIL'}`
      );
    }

    console.log('\n   Per-Viewport Overflow & Font Summary:');
    for (const v of viewportAudits) {
      console.log(
        `   - ${pad(v.name, 26)} overflow=${v.overflowPx}px  smallFonts=${v.smallFonts.length}  idleWillChange=${v.activeWillChange.length}  mastheadBackdrop=${v.mastheadBackdrop}`
      );
      for (const sf of v.smallFonts.slice(0, 5)) {
        console.log(`       [small font] ${sf.selector} = ${sf.fontSize}px ("${sf.text}")`);
      }
      for (const wc of v.activeWillChange.slice(0, 5)) {
        console.log(`       [idle will-change] ${wc}`);
      }
    }

    const dumpDetails = (title, list) => {
      if (!list.length) return;
      console.log(`\n   [FAIL detail] ${title}:`);
      for (const item of list.slice(0, 10))
        console.log(`     - ${typeof item === 'string' ? item : JSON.stringify(item)}`);
    };
    dumpDetails('transition: all', staticFindings.transitionAll);
    dumpDetails('bare ease', staticFindings.bareEase);
    dumpDetails('static will-change', staticFindings.staticWillChange);
    dumpDetails('forbidden backdrop-filter', staticFindings.forbiddenBackdropFilter);
    dumpDetails('opacity:0 scroll traps', staticFindings.scrollRevealOpacityTrap);
    dumpDetails('flip rAF layout writes', runtimeMotion.flipLayoutWrites);

    console.log('\n========================================================\n');
    if (opts.json) {
      console.log(
        JSON.stringify({ staticFindings, viewportAudits, runtimeMotion, reducedMotion, checks }, null, 2)
      );
    }

    const failed = checks.filter((c) => !c.pass);
    if (failed.length > 0) {
      console.error(`[qa:motion] FAILED (${failed.length} check(s) failed).`);
      process.exitCode = 1;
    } else {
      console.log('[qa:motion] PASS — all motion & CSS craft checks met.');
    }
  } finally {
    await cleanup();
  }
}

main().catch((err) => {
  console.error('[qa:motion] Fatal error:', err);
  process.exit(1);
});
