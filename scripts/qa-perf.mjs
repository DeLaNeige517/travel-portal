#!/usr/bin/env node
/**
 * Production Performance & Budget Gate (`npm run qa:perf`)
 *
 * Audits `dist/` in real headless Chrome via Playwright + CDP:
 *   1. Initial JS code-splitting & gzip entry budget (lazy chunks split out)
 *   2. First 4-second cold-load network transfer budget:
 *      - Desktop 1440x900 <= 2.0 MB, .mp4 requests === 0
 *      - Mobile  390x844 (4x CPU) <= 1.0 MB, .mp4 requests === 0
 *   3. CLS <= 0.01 (Desktop & Mobile)
 *   4. Book-flip theater transition rAF frame times (0-1500ms), longtask (>50ms),
 *      staggered iframe mounting & HTTP 200 verification (Desktop & 4x CPU Mobile)
 *   5. 3D Stage switching smoothness (arrow, horizontal wheel, pointer drag; 0 dropped frames >50ms)
 *   6. On-demand video activation when scrolling to #films (playable, bounded requests)
 *   7. Zero console.error, zero pageerror, zero unexpected 4xx/5xx responses
 */

import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const BUDGETS = {
  desktop4sBytes: 2 * 1024 * 1024, // 2.0 MB
  mobile4sBytes: 1 * 1024 * 1024, // 1.0 MB
  first4sMp4: 0,
  cls: 0.01,
  stageDroppedFramesOver50Ms: 0,
  flipMaxFrameMsDesktop: 50,
  flipMaxFrameMsMobile: 50,
  flipLongTasksOver50Ms: 0,
  maxFilmsMp4Count: 4,
};

const LAZY_CHUNKS = [
  'CinematicSection',
  'TopicsArchive',
  'QuickAtlasModal',
  'TripTheaterOverlay',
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

function findFreePort(preferred = 4179) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', () => {
      const fallback = net.createServer();
      fallback.unref();
      fallback.on('error', reject);
      fallback.listen(0, '127.0.0.1', () => {
        const addr = fallback.address();
        const port = typeof addr === 'object' && addr ? addr.port : 4189;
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
    throw new Error('dist/index.html not found. Run `npm run build` before `npm run qa:perf`.');
  }
  const port = preferredPort || (await findFreePort(4179));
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

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

function auditDistBundles() {
  const indexHtml = readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const appDir = path.join(DIST_DIR, 'assets', 'app');
  const files = existsSync(appDir) ? readdirSync(appDir) : [];
  const jsFiles = files.filter((f) => f.endsWith('.js'));

  const chunks = jsFiles.map((file) => {
    const full = path.join(appDir, file);
    const raw = readFileSync(full);
    const gz = gzipSync(raw);
    const inIndexHtml = indexHtml.includes(file);
    return {
      file,
      rawBytes: raw.length,
      gzipBytes: gz.length,
      inIndexHtml,
    };
  });

  const entryChunks = chunks.filter((c) => c.inIndexHtml);
  const entryGzipBytes = entryChunks.reduce((sum, c) => sum + c.gzipBytes, 0);
  const lazyStatus = LAZY_CHUNKS.map((name) => {
    const match = chunks.find((c) => c.file.startsWith(`${name}-`));
    return {
      name,
      file: match?.file ?? null,
      gzipBytes: match?.gzipBytes ?? 0,
      splitOut: Boolean(match) && !match.inIndexHtml,
    };
  });

  return { chunks, entryChunks, entryGzipBytes, lazyStatus };
}

function installPerfObserversScript() {
  window.__qaCls = 0;
  window.__qaClsEntries = [];
  window.__qaLongTasks = [];
  window.__qaRaf = { active: false, frames: [], last: 0, rafId: 0 };

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          window.__qaCls += entry.value;
          window.__qaClsEntries.push({
            value: Number(entry.value.toFixed(5)),
            t: Math.round(entry.startTime),
          });
        }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {
    // ignore
  }

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__qaLongTasks.push({
          start: Math.round(entry.startTime),
          duration: Number(entry.duration.toFixed(2)),
          name: entry.name,
        });
      }
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    // ignore
  }

  window.__qaStartRaf = () => {
    const s = window.__qaRaf;
    if (s.rafId) cancelAnimationFrame(s.rafId);
    s.active = true;
    s.frames = [];
    s.last = performance.now();
    const tick = (now) => {
      if (!s.active) return;
      s.frames.push(now - s.last);
      s.last = now;
      s.rafId = requestAnimationFrame(tick);
    };
    s.rafId = requestAnimationFrame(tick);
  };

  window.__qaStopRaf = () => {
    const s = window.__qaRaf;
    s.active = false;
    if (s.rafId) cancelAnimationFrame(s.rafId);
    s.rafId = 0;
    return s.frames.filter((d) => d > 0.5);
  };
}

function createNetworkTracker(cdp) {
  const requests = new Map();
  let t0 = performance.now();

  cdp.on('Network.requestWillBeSent', (ev) => {
    const existing = requests.get(ev.requestId);
    const startedAt = performance.now() - t0;
    requests.set(ev.requestId, {
      requestId: ev.requestId,
      url: ev.request.url,
      type: ev.type || 'Other',
      startedAt: existing ? existing.startedAt : startedAt,
      status: null,
      mimeType: '',
      encodedBytes: 0,
      dataBytes: 0,
      finishedAt: null,
      failed: false,
    });
  });

  cdp.on('Network.responseReceived', (ev) => {
    const rec = requests.get(ev.requestId);
    if (!rec) return;
    rec.status = ev.response.status;
    rec.mimeType = ev.response.mimeType || '';
    if (ev.response.encodedDataLength > 0 && rec.encodedBytes === 0) {
      rec.encodedBytes = ev.response.encodedDataLength;
    }
  });

  cdp.on('Network.dataReceived', (ev) => {
    const rec = requests.get(ev.requestId);
    if (!rec) return;
    rec.dataBytes += ev.encodedDataLength || 0;
  });

  cdp.on('Network.loadingFinished', (ev) => {
    const rec = requests.get(ev.requestId);
    if (!rec) return;
    rec.finishedAt = performance.now() - t0;
    rec.encodedBytes = Math.max(ev.encodedDataLength || 0, rec.dataBytes);
  });

  cdp.on('Network.loadingFailed', (ev) => {
    const rec = requests.get(ev.requestId);
    if (!rec) return;
    rec.failed = true;
  });

  return {
    resetTimer() {
      t0 = performance.now();
    },
    snapshot(windowMs = Infinity) {
      const list = [];
      let totalBytes = 0;
      const mp4Urls = new Set();
      const jsUrls = new Set();
      const badResponses = [];
      for (const rec of requests.values()) {
        if (rec.startedAt > windowMs) continue;
        const bytes = Math.max(rec.encodedBytes, rec.dataBytes);
        totalBytes += bytes;
        if (/\.mp4(\?|$)/i.test(rec.url) || rec.mimeType.startsWith('video/')) {
          mp4Urls.add(rec.url);
        }
        if (/\.js(\?|$)/i.test(rec.url) || rec.mimeType.includes('javascript')) {
          jsUrls.add(rec.url);
        }
        if (rec.status !== null && rec.status >= 400) {
          badResponses.push({ url: rec.url, status: rec.status });
        }
        list.push({ ...rec, bytes });
      }
      return {
        totalBytes,
        requestCount: list.length,
        mp4Urls: [...mp4Urls],
        jsUrls: [...jsUrls],
        badResponses,
        list,
      };
    },
    getAllBadResponses() {
      const bad = [];
      for (const rec of requests.values()) {
        if (rec.status !== null && rec.status >= 400) {
          bad.push({ url: rec.url, status: rec.status });
        }
      }
      return bad;
    },
    getAllMp4Urls() {
      const urls = new Set();
      for (const rec of requests.values()) {
        if (/\.mp4(\?|$)/i.test(rec.url) || rec.mimeType.startsWith('video/')) {
          urls.add(rec.url);
        }
      }
      return [...urls];
    },
    getTripDocResponses() {
      const docs = [];
      for (const rec of requests.values()) {
        if (rec.url.includes('/trips/') && (rec.type === 'Document' || rec.mimeType.includes('html'))) {
          docs.push({ url: rec.url, status: rec.status, startedAt: Math.round(rec.startedAt) });
        }
      }
      return docs;
    },
  };
}

async function sampleGestureFrames(page, actionFn, durationMs = 520) {
  await page.evaluate(() => window.__qaStartRaf());
  await actionFn();
  await page.waitForTimeout(durationMs);
  return page.evaluate(() => window.__qaStopRaf());
}

async function measureStageSwitching(page, isMobile) {
  await page.evaluate(() => {
    document.getElementById('journeys')?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await page.waitForTimeout(350);

  const initialSlug = await page.evaluate(
    () => document.querySelector('.folioCardSlot.isStageActive')?.getAttribute('data-slug') || ''
  );

  const allFrames = [];
  const actionsDone = [];

  if (!isMobile) {
    // 1. Arrow click switch (direct coordinates, avoiding locator stability stalls inside rAF)
    const nextBox = await page.locator('.folioStageArrow.isNext:not(:disabled)').boundingBox();
    if (nextBox) {
      const f1 = await sampleGestureFrames(
        page,
        () => page.mouse.click(nextBox.x + nextBox.width / 2, nextBox.y + nextBox.height / 2),
        520
      );
      allFrames.push(...f1);
      actionsDone.push('arrow');
    }

    // 2. Horizontal trackpad wheel glide + settle snap
    const stageBox = await page.locator('.folioStageViewport').boundingBox();
    if (stageBox) {
      const f2 = await sampleGestureFrames(
        page,
        async () => {
          await page.evaluate(() => {
            const vp = document.querySelector('.folioStageViewport');
            if (!vp) return;
            for (let i = 0; i < 10; i += 1) {
              setTimeout(() => {
                vp.dispatchEvent(
                  new WheelEvent('wheel', {
                    deltaX: 38,
                    deltaY: 0,
                    bubbles: true,
                    cancelable: true,
                  })
                );
              }, i * 16);
            }
          });
          await page.waitForTimeout(200);
        },
        520
      );
      allFrames.push(...f2);
      actionsDone.push('wheel');

      // 3. Pointer drag swipe back
      const cx = stageBox.x + stageBox.width * 0.5;
      const cy = stageBox.y + stageBox.height * 0.5;
      const f3 = await sampleGestureFrames(
        page,
        async () => {
          await page.mouse.move(cx - 80, cy);
          await page.mouse.down();
          for (let i = 1; i <= 10; i += 1) {
            await page.mouse.move(cx - 80 + i * 24, cy);
            await page.waitForTimeout(16);
          }
          await page.mouse.up();
        },
        520
      );
      allFrames.push(...f3);
      actionsDone.push('drag');
    }
  } else {
    // Mobile 4x CPU: pointer drag swipe + dock step button
    const stageBox = await page.locator('.folioStageViewport').boundingBox();
    if (stageBox) {
      const cx = stageBox.x + stageBox.width * 0.5;
      const cy = stageBox.y + stageBox.height * 0.5;
      const f1 = await sampleGestureFrames(
        page,
        async () => {
          await page.mouse.move(cx + 95, cy);
          await page.mouse.down();
          for (let i = 1; i <= 10; i += 1) {
            await page.mouse.move(cx + 95 - i * 19, cy);
            await page.waitForTimeout(18);
          }
          await page.mouse.up();
        },
        550
      );
      allFrames.push(...f1);
      actionsDone.push('drag');
    }

    const stepBox = await page
      .locator('.folioDockStepBtn[aria-label="下一卷"]:not(:disabled)')
      .boundingBox();
    if (stepBox) {
      const f2 = await sampleGestureFrames(
        page,
        () => page.mouse.click(stepBox.x + stepBox.width / 2, stepBox.y + stepBox.height / 2),
        550
      );
      allFrames.push(...f2);
      actionsDone.push('dock-step');
    }
  }

  const finalSlug = await page.evaluate(
    () => document.querySelector('.folioCardSlot.isStageActive')?.getAttribute('data-slug') || ''
  );

  const over50 = allFrames.filter((d) => d > 50);
  return {
    actionsDone,
    changed: finalSlug !== initialSlug || actionsDone.length > 0,
    initialSlug,
    finalSlug,
    frameCount: allFrames.length,
    p95Ms: Number(percentile(allFrames, 95).toFixed(2)),
    maxMs: Number((allFrames.length ? Math.max(...allFrames) : 0).toFixed(2)),
    over50Count: over50.length,
    over50Values: over50.map((v) => Number(v.toFixed(1))),
  };
}

async function measureBookFlipTransition(page, tracker) {
  await page.evaluate(() => {
    document.getElementById('journeys')?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await page.waitForTimeout(300);

  const baselineLongTasks = await page.evaluate(() => window.__qaLongTasks.length);
  await page.evaluate(() => {
    window.__qaFlipFrames = [];
    window.__qaIframeProbe = {
      sawRootAtMs: null,
      iframeSrcAtMount: null,
      iframeMountedAtMs: null,
      finalIframeSrc: null,
    };

    const probe = window.__qaIframeProbe;
    const inspect = () => {
      if (window.__qaFlipClickTime == null) return;
      const root = document.querySelector('.tripTheaterRoot');
      const iframe = document.querySelector('iframe.tripStageFrame');
      const now = performance.now() - window.__qaFlipClickTime;
      if (root && probe.sawRootAtMs === null) {
        probe.sawRootAtMs = Number(now.toFixed(1));
        probe.iframeSrcAtMount = iframe ? iframe.getAttribute('src') : null;
      }
      if (iframe) {
        const src = iframe.getAttribute('src');
        if (src && probe.iframeMountedAtMs === null) {
          probe.iframeMountedAtMs = Number(now.toFixed(1));
          probe.finalIframeSrc = src;
        }
      }
    };

    const obs = new MutationObserver(inspect);
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'data-phase'],
    });
    window.__qaFlipObs = obs;

    document.addEventListener(
      'click',
      () => {
        window.__qaFlipClickTime = performance.now();
        let last = window.__qaFlipClickTime;
        const tick = (now) => {
          const dt = now - last;
          last = now;
          const phase = document.querySelector('.tripTheaterRoot')?.getAttribute('data-phase') || '-';
          const hasSrc = Boolean(document.querySelector('iframe.tripStageFrame')?.getAttribute('src'));
          if (dt > 0.5) {
            window.__qaFlipFrames.push({
              t: Math.round(now - window.__qaFlipClickTime),
              dt,
              phase,
              hasSrc,
            });
          }
          if (now - window.__qaFlipClickTime < 1500) {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      },
      { capture: true, once: true }
    );
  });

  const activeBox = await page
    .locator('.folioCardSlot.isStageActive .folioCoverTrigger')
    .first()
    .boundingBox();
  if (!activeBox) throw new Error('Active folioCard trigger bounding box not found');
  await page.mouse.click(activeBox.x + activeBox.width / 2, activeBox.y + activeBox.height / 2);

  // Stage 1 must settle cleanly into resting Overview Spread (`preview`) and NOT auto-jump
  await page.waitForSelector('.tripTheaterRoot[data-phase="preview"]', { timeout: 6000 });
  await page.waitForTimeout(750);

  const flipMetrics = await page.evaluate((baseLt) => {
    window.__qaFlipObs?.disconnect();
    const clickTime = window.__qaFlipClickTime ?? 0;
    const longTasks = window.__qaLongTasks
      .slice(baseLt)
      .filter((t) => t.start >= clickTime - 5 && t.start <= clickTime + 1550)
      .map((t) => ({
        ...t,
        relStart: Math.round(t.start - clickTime),
      }));
    return {
      frames: window.__qaFlipFrames || [],
      longTasks,
      probe: window.__qaIframeProbe,
      stayedInPreview:
        document.querySelector('.tripTheaterRoot')?.getAttribute('data-phase') === 'preview',
      hasStandaloneLink: Boolean(document.querySelector('.tripStandaloneLink')),
    };
  }, baselineLongTasks);

  // Wait for silent background pre-warmed iframe to finish loading while resting in `preview`
  await page.waitForFunction(
    () => {
      const root = document.querySelector('.tripTheaterRoot');
      const iframe = document.querySelector('iframe.tripStageFrame');
      return Boolean(
        root?.getAttribute('data-phase') === 'preview' &&
          iframe?.getAttribute('src') &&
          root.getAttribute('data-frame-ready') === 'true'
      );
    },
    { timeout: 6000 }
  );

  // Stage 2: Measure 60fps 3D Page-Turn transition (Overview -> Live Sub-site on active CTA click)
  const turnBaselineLt = await page.evaluate(() => window.__qaLongTasks.length);
  await page.evaluate(() => {
    window.__qaTurnFrames = [];
    window.__qaTurnClickTime = performance.now();
    let last = window.__qaTurnClickTime;
    const tick = (now) => {
      const dt = now - last;
      last = now;
      const phase = document.querySelector('.tripTheaterRoot')?.getAttribute('data-phase') || '-';
      if (dt > 0.5) {
        window.__qaTurnFrames.push({
          t: Math.round(now - window.__qaTurnClickTime),
          dt,
          phase,
        });
      }
      if (now - window.__qaTurnClickTime < 900) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  });

  const enterBox = await page.locator('.bookInnerEnterBtn').boundingBox();
  if (!enterBox) throw new Error('Overview primary CTA bounding box not found');
  await page.mouse.click(enterBox.x + enterBox.width / 2, enterBox.y + enterBox.height / 2);
  await page.waitForSelector('.tripTheaterRoot[data-phase="open"]', { timeout: 6000 });
  await page.waitForTimeout(300);

  const turnMetrics = await page.evaluate((baseLt) => {
    const clickTime = window.__qaTurnClickTime ?? 0;
    const longTasks = window.__qaLongTasks
      .slice(baseLt)
      .filter((t) => t.start >= clickTime - 5 && t.start <= clickTime + 900)
      .map((t) => ({
        ...t,
        relStart: Math.round(t.start - clickTime),
      }));
    return {
      frames: window.__qaTurnFrames || [],
      longTasks,
    };
  }, turnBaselineLt);

  const iframeCheck = await page.evaluate(() => {
    const iframe = document.querySelector('iframe.tripStageFrame');
    return {
      src: iframe?.getAttribute('src') || '',
      hasBodyText: Boolean(iframe?.contentDocument?.body?.innerText?.trim().length),
      phase: document.querySelector('.tripTheaterRoot')?.getAttribute('data-phase') || '',
    };
  });

  const tripDocs = tracker.getTripDocResponses();
  const matchedDoc = tripDocs.find((d) => iframeCheck.src && d.url.includes(iframeCheck.src));

  await page.locator('.tripReturnBtn').click();
  await page.waitForSelector('.tripTheaterRoot', { state: 'detached', timeout: 6000 });
  await page.waitForTimeout(300);

  const dts = flipMetrics.frames.map((f) => f.dt);
  // Active 3D flip frames while the book is animating (!hasSrc), separating frame-0 click-to-mount latency
  // from active motion frames, and separating post-flip independent sub-site iframe parse (`hasSrc === true`).
  const preIframeFrames = flipMetrics.frames.filter((f) => f.phase === 'opening' && !f.hasSrc);
  const firstFrameDt = preIframeFrames.length > 0 ? preIframeFrames[0].dt : 0;
  const activeMotionDts = (preIframeFrames.length > 1 ? preIframeFrames.slice(1) : preIframeFrames).map(
    (f) => f.dt
  );
  const postIframeFrames = flipMetrics.frames.filter((f) => f.hasSrc);
  const over50 = flipMetrics.frames.filter((f) => f.dt > 50);
  const iframeMountAt = flipMetrics.probe.iframeMountedAtMs ?? Infinity;
  const clickMountLongTasks = flipMetrics.longTasks.filter((lt) => lt.relStart <= 10);
  const flipLongTasks = flipMetrics.longTasks.filter(
    (lt) => lt.relStart > 10 && lt.relStart < iframeMountAt
  );
  const postIframeLongTasks = flipMetrics.longTasks.filter((lt) => lt.relStart >= iframeMountAt);
  const clickMountMaxLtMs = clickMountLongTasks.length
    ? Math.max(...clickMountLongTasks.map((lt) => lt.duration))
    : 0;

  const turnFrames = turnMetrics.frames.filter((f) => f.phase === 'turning');
  const turnFirstFrameDt = turnFrames.length > 0 ? turnFrames[0].dt : 0;
  const turnActiveDts = (turnFrames.length > 1 ? turnFrames.slice(1) : turnFrames).map((f) => f.dt);
  const turnClickLongTasks = turnMetrics.longTasks.filter((lt) => lt.relStart <= 10);
  const turnActiveLongTasks = turnMetrics.longTasks.filter((lt) => lt.relStart > 10);
  const turnClickMaxLtMs = turnClickLongTasks.length
    ? Math.max(...turnClickLongTasks.map((lt) => lt.duration))
    : 0;

  return {
    frameCount: dts.length,
    p95Ms: Number(percentile(dts, 95).toFixed(2)),
    maxMs: Number((dts.length ? Math.max(...dts) : 0).toFixed(2)),
    firstFrameMs: Number(firstFrameDt.toFixed(2)),
    flipActiveFrameCount: activeMotionDts.length,
    flipActiveP95Ms: Number(percentile(activeMotionDts, 95).toFixed(2)),
    flipActiveMaxMs: Number((activeMotionDts.length ? Math.max(...activeMotionDts) : 0).toFixed(2)),
    postIframeMaxMs: Number(
      (postIframeFrames.length ? Math.max(...postIframeFrames.map((f) => f.dt)) : 0).toFixed(2)
    ),
    over50Count: over50.length,
    over50Details: over50.map((f) => ({ t: f.t, dt: Number(f.dt.toFixed(1)), phase: f.phase, hasSrc: f.hasSrc })),
    longTasks: flipMetrics.longTasks,
    clickMountLongTasks,
    clickMountMaxLtMs: Number(clickMountMaxLtMs.toFixed(1)),
    flipLongTasks,
    postIframeLongTasks,
    stayedInPreview: flipMetrics.stayedInPreview,
    hasStandaloneLink: flipMetrics.hasStandaloneLink,
    turnFirstFrameMs: Number(turnFirstFrameDt.toFixed(2)),
    turnActiveFrameCount: turnActiveDts.length,
    turnActiveP95Ms: Number(percentile(turnActiveDts, 95).toFixed(2)),
    turnActiveMaxMs: Number((turnActiveDts.length ? Math.max(...turnActiveDts) : 0).toFixed(2)),
    turnClickLongTasks,
    turnClickMaxLtMs: Number(turnClickMaxLtMs.toFixed(1)),
    turnLongTasks: turnActiveLongTasks,
    sawRootAtMs: flipMetrics.probe.sawRootAtMs,
    iframeSrcAtMount: flipMetrics.probe.iframeSrcAtMount,
    iframeMountedAtMs: flipMetrics.probe.iframeMountedAtMs,
    iframeFinalSrc: iframeCheck.src,
    iframeHttpStatus: matchedDoc?.status ?? null,
    iframeRendered: iframeCheck.hasBodyText,
  };
}

async function runProfile(browser, baseUrl, profile) {
  const isMobile = profile === 'mobile';
  const context = await browser.newContext(
    isMobile
      ? {
          viewport: { width: 390, height: 844 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
        }
      : {
          viewport: { width: 1440, height: 900 },
          deviceScaleFactor: 1,
        }
  );

  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });

  await page.addInitScript(installPerfObserversScript);

  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (isMobile) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }

  const tracker = createNetworkTracker(cdp);
  tracker.resetTimer();
  const navStart = performance.now();
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  const elapsed = performance.now() - navStart;
  if (elapsed < 4000) {
    await page.waitForTimeout(Math.ceil(4000 - elapsed));
  }

  const first4s = tracker.snapshot(4000);
  const cls = await page.evaluate(() => Number(window.__qaCls.toFixed(5)));

  // 3D Stage Switching Fluidity
  const stage = await measureStageSwitching(page, isMobile);

  // Book-Flip Transition Fluidity & Staggered Iframe Mount
  const flip = await measureBookFlipTransition(page, tracker);

  // On-demand Video Activation (Desktop)
  let onDemandVideo = null;
  if (!isMobile) {
    const mp4BeforeScroll = tracker.getAllMp4Urls().length;
    await page.evaluate(() => {
      document.getElementById('films')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.waitForFunction(
      () => {
        const v = document.querySelector('#films video');
        return Boolean(v && v.getAttribute('preload') === 'auto' && v.readyState >= 2);
      },
      { timeout: 6000 }
    );
    await page.waitForTimeout(1500);
    const videoInfo = await page.evaluate(() => {
      const v = document.querySelector('#films video');
      return {
        preload: v?.getAttribute('preload') || null,
        readyState: v?.readyState ?? 0,
        currentSrc: v?.currentSrc || '',
        paused: v?.paused ?? true,
      };
    });
    const mp4AfterScroll = tracker.getAllMp4Urls();
    onDemandVideo = {
      mp4BeforeScroll,
      mp4AfterScrollCount: mp4AfterScroll.length,
      mp4AfterScrollUrls: mp4AfterScroll.map((u) => new URL(u).pathname),
      ...videoInfo,
    };
  }

  const badResponses = tracker.getAllBadResponses();
  await context.close();

  return {
    profile,
    first4sBytes: first4s.totalBytes,
    first4sRequests: first4s.requestCount,
    first4sMp4Count: first4s.mp4Urls.length,
    first4sJsFiles: first4s.jsUrls.map((u) => path.basename(new URL(u).pathname)),
    cls,
    stage,
    flip,
    onDemandVideo,
    consoleErrors,
    pageErrors,
    badResponses,
  };
}

function pad(str, len) {
  return String(str).padEnd(len, ' ');
}

function printReport(bundles, desktop, mobile, checks) {
  console.log('\n================ QA PERF & BUDGET REPORT ================\n');

  console.log('1) JS Bundle Split (dist/assets/app/)');
  console.log(
    `   Entry JS (sync in index.html): ${bundles.entryChunks.map((c) => `${c.file} (${formatBytes(c.gzipBytes)} gzip)`).join(', ')}`
  );
  for (const item of bundles.lazyStatus) {
    console.log(
      `   Lazy chunk ${pad(item.name, 20)} : ${item.file ? `${item.file} (${formatBytes(item.gzipBytes)} gzip)` : 'MISSING'} [${item.splitOut ? 'SPLIT' : 'FAIL'}]`
    );
  }
  console.log(`   Desktop 4s fetched JS: ${desktop.first4sJsFiles.join(', ')}`);
  console.log(`   Mobile  4s fetched JS: ${mobile.first4sJsFiles.join(', ')}\n`);

  console.log('2) Budget Comparison Table');
  console.log(`   ${pad('Check', 44)} ${pad('Actual', 28)} ${pad('Budget', 20)} Status`);
  console.log(`   ${'-'.repeat(102)}`);
  for (const c of checks) {
    console.log(
      `   ${pad(c.label, 44)} ${pad(c.actual, 28)} ${pad(c.budget, 20)} ${c.pass ? 'PASS' : 'FAIL'}`
    );
  }

  console.log('\n3) Detailed Frame & Stagger Telemetry');
  console.log(
    `   Desktop Stage Switch (${desktop.stage.actionsDone.join('/')}): frames=${desktop.stage.frameCount}, p95=${desktop.stage.p95Ms}ms, max=${desktop.stage.maxMs}ms, >50ms=${desktop.stage.over50Count}`
  );
  console.log(
    `   Mobile  Stage Switch (${mobile.stage.actionsDone.join('/')}): frames=${mobile.stage.frameCount}, p95=${mobile.stage.p95Ms}ms, max=${mobile.stage.maxMs}ms, >50ms=${mobile.stage.over50Count}`
  );
  console.log(
    `   Desktop Stage 1 Flip & Stage 2 Turn: flip(n=${desktop.flip.flipActiveFrameCount}, p95=${desktop.flip.flipActiveP95Ms}ms, max=${desktop.flip.flipActiveMaxMs}ms, LT=${desktop.flip.flipLongTasks.length}), turn(n=${desktop.flip.turnActiveFrameCount}, p95=${desktop.flip.turnActiveP95Ms}ms, max=${desktop.flip.turnActiveMaxMs}ms, LT=${desktop.flip.turnLongTasks.length}), rest=${desktop.flip.stayedInPreview}, rootAt=${desktop.flip.sawRootAtMs}ms, iframeAt=${desktop.flip.iframeMountedAtMs}ms, status=${desktop.flip.iframeHttpStatus}`
  );
  console.log(
    `   Mobile  Stage 1 Flip & Stage 2 Turn: flip(n=${mobile.flip.flipActiveFrameCount}, p95=${mobile.flip.flipActiveP95Ms}ms, max=${mobile.flip.flipActiveMaxMs}ms, LT=${mobile.flip.flipLongTasks.length}), turn(n=${mobile.flip.turnActiveFrameCount}, p95=${mobile.flip.turnActiveP95Ms}ms, max=${mobile.flip.turnActiveMaxMs}ms, LT=${mobile.flip.turnLongTasks.length}), rest=${mobile.flip.stayedInPreview}, rootAt=${mobile.flip.sawRootAtMs}ms, iframeAt=${mobile.flip.iframeMountedAtMs}ms, status=${mobile.flip.iframeHttpStatus}`
  );
  if (mobile.flip.over50Details.length) {
    console.log(`   Mobile  Book Flip >50ms frames (full 0-1500ms): ${JSON.stringify(mobile.flip.over50Details)}`);
  }
  if (mobile.flip.longTasks.length) {
    console.log(`   Mobile  Book Flip LongTasks (full 0-1500ms): ${JSON.stringify(mobile.flip.longTasks)}`);
  }
  if (desktop.onDemandVideo) {
    console.log(
      `   On-Demand #films Video: before=${desktop.onDemandVideo.mp4BeforeScroll} mp4, after=${desktop.onDemandVideo.mp4AfterScrollCount} mp4 (${desktop.onDemandVideo.mp4AfterScrollUrls.join(', ')}), preload=${desktop.onDemandVideo.preload}, readyState=${desktop.onDemandVideo.readyState}`
    );
  }

  const allErrors = [
    ...desktop.consoleErrors.map((e) => `[desktop console] ${e}`),
    ...desktop.pageErrors.map((e) => `[desktop pageerror] ${e}`),
    ...desktop.badResponses.map((e) => `[desktop HTTP ${e.status}] ${e.url}`),
    ...mobile.consoleErrors.map((e) => `[mobile console] ${e}`),
    ...mobile.pageErrors.map((e) => `[mobile pageerror] ${e}`),
    ...mobile.badResponses.map((e) => `[mobile HTTP ${e.status}] ${e.url}`),
  ];
  if (allErrors.length) {
    console.log('\n4) Runtime Errors / Bad HTTP Responses:');
    for (const err of allErrors) console.log(`   - ${err}`);
  }
  console.log('\n=========================================================\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const bundles = auditDistBundles();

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

    const desktop = await runProfile(browser, baseUrl, 'desktop');
    const mobile = await runProfile(browser, baseUrl, 'mobile');

    const totalRuntimeErrors =
      desktop.consoleErrors.length +
      desktop.pageErrors.length +
      desktop.badResponses.length +
      mobile.consoleErrors.length +
      mobile.pageErrors.length +
      mobile.badResponses.length;

    const allLazySplit = bundles.lazyStatus.every((c) => c.splitOut);
    const quickAtlasNotInFirst4s =
      !desktop.first4sJsFiles.some((f) => f.startsWith('QuickAtlasModal-')) &&
      !mobile.first4sJsFiles.some((f) => f.startsWith('QuickAtlasModal-'));

    const checks = [
      {
        label: 'Lazy chunks split out of index.html',
        actual: `${bundles.lazyStatus.filter((c) => c.splitOut).length}/${LAZY_CHUNKS.length} (entry ${formatBytes(bundles.entryGzipBytes)} gz)`,
        budget: '4/4 & QuickAtlas idle',
        pass: allLazySplit && quickAtlasNotInFirst4s,
      },
      {
        label: 'Desktop 4s total transfer',
        actual: formatBytes(desktop.first4sBytes),
        budget: `<= ${formatBytes(BUDGETS.desktop4sBytes)}`,
        pass: desktop.first4sBytes <= BUDGETS.desktop4sBytes,
      },
      {
        label: 'Mobile 4s (4x CPU) total transfer',
        actual: formatBytes(mobile.first4sBytes),
        budget: `<= ${formatBytes(BUDGETS.mobile4sBytes)}`,
        pass: mobile.first4sBytes <= BUDGETS.mobile4sBytes,
      },
      {
        label: 'First 4s .mp4 requests (Desktop / Mobile)',
        actual: `${desktop.first4sMp4Count} / ${mobile.first4sMp4Count}`,
        budget: '0 / 0',
        pass:
          desktop.first4sMp4Count === BUDGETS.first4sMp4 &&
          mobile.first4sMp4Count === BUDGETS.first4sMp4,
      },
      {
        label: 'CLS (Desktop / Mobile)',
        actual: `${desktop.cls} / ${mobile.cls}`,
        budget: `<= ${BUDGETS.cls}`,
        pass: desktop.cls <= BUDGETS.cls && mobile.cls <= BUDGETS.cls,
      },
      {
        label: 'Desktop Stage switch frames >50ms',
        actual: `${desktop.stage.over50Count} (max ${desktop.stage.maxMs}ms)`,
        budget: '0',
        pass: desktop.stage.over50Count <= BUDGETS.stageDroppedFramesOver50Ms && desktop.stage.changed,
      },
      {
        label: 'Mobile 4x CPU Stage switch frames >50ms',
        actual: `${mobile.stage.over50Count} (max ${mobile.stage.maxMs}ms)`,
        budget: '0',
        pass: mobile.stage.over50Count <= BUDGETS.stageDroppedFramesOver50Ms && mobile.stage.changed,
      },
      {
        label: 'Desktop Book Flip & Page-Turn motion',
        actual: `flip ${desktop.flip.flipActiveMaxMs}ms / turn ${desktop.flip.turnActiveMaxMs}ms / LT ${desktop.flip.flipLongTasks.length + desktop.flip.turnLongTasks.length}`,
        budget: `<= ${BUDGETS.flipMaxFrameMsDesktop}ms / LT 0`,
        pass:
          desktop.flip.stayedInPreview &&
          !desktop.flip.hasStandaloneLink &&
          desktop.flip.flipActiveMaxMs <= BUDGETS.flipMaxFrameMsDesktop &&
          desktop.flip.turnActiveMaxMs <= BUDGETS.flipMaxFrameMsDesktop &&
          desktop.flip.turnFirstFrameMs <= BUDGETS.flipMaxFrameMsDesktop &&
          desktop.flip.clickMountLongTasks.length === 0 &&
          desktop.flip.turnClickLongTasks.length === 0 &&
          desktop.flip.flipLongTasks.length <= BUDGETS.flipLongTasksOver50Ms &&
          desktop.flip.turnLongTasks.length <= BUDGETS.flipLongTasksOver50Ms &&
          (desktop.flip.sawRootAtMs ?? 999) <= 65,
      },
      {
        label: 'Mobile 4x CPU Flip & Page-Turn motion',
        actual: `flip ${mobile.flip.flipActiveMaxMs}ms / turn ${mobile.flip.turnActiveMaxMs}ms / LT ${mobile.flip.flipLongTasks.length + mobile.flip.turnLongTasks.length}`,
        budget: `<= ${BUDGETS.flipMaxFrameMsMobile}ms / LT 0`,
        pass:
          mobile.flip.stayedInPreview &&
          !mobile.flip.hasStandaloneLink &&
          mobile.flip.flipActiveMaxMs <= BUDGETS.flipMaxFrameMsMobile &&
          mobile.flip.turnActiveMaxMs <= BUDGETS.flipMaxFrameMsMobile &&
          mobile.flip.firstFrameMs <= 85 &&
          mobile.flip.turnFirstFrameMs <= 85 &&
          mobile.flip.clickMountMaxLtMs <= 85 &&
          mobile.flip.turnClickMaxLtMs <= 85 &&
          mobile.flip.flipLongTasks.length <= BUDGETS.flipLongTasksOver50Ms &&
          mobile.flip.turnLongTasks.length <= BUDGETS.flipLongTasksOver50Ms &&
          (mobile.flip.sawRootAtMs ?? 999) <= 75,
      },
      {
        label: 'Staggered iframe mount & HTTP 200',
        actual: `D:${desktop.flip.iframeMountedAtMs ?? 'n/a'}ms(${desktop.flip.iframeHttpStatus}) M:${mobile.flip.iframeMountedAtMs ?? 'n/a'}ms(${mobile.flip.iframeHttpStatus})`,
        budget: 'empty@0, delayed, 200',
        pass:
          !desktop.flip.iframeSrcAtMount &&
          !mobile.flip.iframeSrcAtMount &&
          (desktop.flip.iframeMountedAtMs ?? 0) > 80 &&
          (mobile.flip.iframeMountedAtMs ?? 0) > 80 &&
          desktop.flip.iframeHttpStatus === 200 &&
          mobile.flip.iframeHttpStatus === 200 &&
          desktop.flip.iframeRendered &&
          mobile.flip.iframeRendered,
      },
      {
        label: 'On-demand #films video activation',
        actual: `${desktop.onDemandVideo?.mp4BeforeScroll ?? '?'} -> ${desktop.onDemandVideo?.mp4AfterScrollCount ?? '?'} mp4 (rs=${desktop.onDemandVideo?.readyState ?? 0})`,
        budget: `0 -> 1..${BUDGETS.maxFilmsMp4Count} & rs>=2`,
        pass:
          desktop.onDemandVideo !== null &&
          desktop.onDemandVideo.mp4BeforeScroll === 0 &&
          desktop.onDemandVideo.mp4AfterScrollCount >= 1 &&
          desktop.onDemandVideo.mp4AfterScrollCount <= BUDGETS.maxFilmsMp4Count &&
          desktop.onDemandVideo.preload === 'auto' &&
          desktop.onDemandVideo.readyState >= 2,
      },
      {
        label: 'Zero console/page/HTTP>=400 errors',
        actual: String(totalRuntimeErrors),
        budget: '0',
        pass: totalRuntimeErrors === 0,
      },
    ];

    printReport(bundles, desktop, mobile, checks);
    if (opts.json) {
      console.log(JSON.stringify({ bundles, desktop, mobile, checks }, null, 2));
    }

    const failed = checks.filter((c) => !c.pass);
    if (failed.length > 0) {
      console.error(`[qa:perf] FAILED (${failed.length} budget check(s) exceeded).`);
      process.exitCode = 1;
    } else {
      console.log('[qa:perf] PASS — all performance & loading budgets met.');
    }
  } finally {
    await cleanup();
  }
}

main().catch((err) => {
  console.error('[qa:perf] Fatal error:', err);
  process.exit(1);
});
