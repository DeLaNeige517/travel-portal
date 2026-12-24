(() => {
  if (window.__TRAVEL_PORTAL_BRIDGE_INIT__) return;
  window.__TRAVEL_PORTAL_BRIDGE_INIT__ = true;

  const script = document.currentScript;
  const slug = script?.getAttribute('data-trip-slug') || '';
  const scheme = script?.getAttribute('data-trip-scheme') === 'dark' ? 'dark' : 'light';
  const pillPosition = script?.getAttribute('data-pill-position') || 'bottom-left';
  const mobileOffsetBottom = script?.getAttribute('data-mobile-offset-bottom') || '';
  const mobileOffsetTop = script?.getAttribute('data-mobile-offset-top') || '';
  const bridgeEnabled = script?.getAttribute('data-bridge-enabled') !== 'false';

  const PRODUCTION_PORTAL_ORIGIN = 'https://travel.lsyzyz.fun';

  let isEmbedded = false;
  try {
    isEmbedded =
      window.self !== window.top &&
      window.parent.location.origin === window.location.origin;
  } catch {
    isEmbedded = false;
  }

  function currentHref() {
    return `${window.location.pathname}${window.location.search}${window.location.hash}`;
  }

  function postToHost(payload) {
    if (!isEmbedded || !slug) return;
    try {
      window.parent.postMessage(payload, window.location.origin);
    } catch {
      // Ignore postMessage errors if parent detached during unload
    }
  }

  function emitReady() {
    const body = document.body || document.documentElement;
    const backgroundColor = body ? window.getComputedStyle(body).backgroundColor : undefined;
    postToHost({
      type: 'portal:ready',
      slug,
      href: currentHref(),
      title: document.title,
      backgroundColor
    });
  }

  function emitLocation() {
    postToHost({
      type: 'portal:location',
      slug,
      href: currentHref(),
      title: document.title
    });
  }

  function isElementVisible(el) {
    if (!el || !(el instanceof Element)) return false;
    if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0;
  }

  function hasActiveOverlayOrInput(target) {
    if (target instanceof Element) {
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        return true;
      }
    }
    if (document.querySelector('dialog[open]')) {
      return true;
    }
    const overlays = document.querySelectorAll(
      '.lightbox.open, .mobile-menu.open, #mainNav.open, nav.open, .modal.open, details.tools[open], [role="dialog"], [aria-modal="true"]'
    );
    for (const el of overlays) {
      if (isElementVisible(el)) {
        return true;
      }
    }
    return false;
  }

  function isPortalHomeLink(anchor) {
    const rawHref = anchor.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#')) return false;
    let url;
    try {
      url = new URL(rawHref, window.location.href);
    } catch {
      return false;
    }
    const isRootPath = url.pathname === '/' || url.pathname === '/index.html';
    if (!isRootPath || url.search || url.hash) return false;
    return (
      url.origin === window.location.origin ||
      url.origin === PRODUCTION_PORTAL_ORIGIN
    );
  }

  // Intercept existing portal home links (e.g. Yunnan's https://travel.lsyzyz.fun/)
  document.addEventListener(
    'click',
    (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!target || !isPortalHomeLink(target)) return;

      if (isEmbedded) {
        event.preventDefault();
        postToHost({ type: 'portal:close', slug, reason: 'back-link' });
      } else if (target.href.startsWith(PRODUCTION_PORTAL_ORIGIN) && window.location.origin !== PRODUCTION_PORTAL_ORIGIN) {
        // Keep local dev / preview navigation on the current preview origin
        event.preventDefault();
        window.location.assign('/');
      }
    },
    true
  );

  if (isEmbedded) {
    // Capture-phase Escape guard runs BEFORE sub-site handlers mutate DOM
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
          return;
        }
        if (hasActiveOverlayOrInput(event.target)) {
          return;
        }
        event.preventDefault();
        postToHost({ type: 'portal:close', slug, reason: 'escape' });
      },
      true
    );

    const scheduleReady = () => {
      window.requestAnimationFrame(() => {
        emitReady();
        emitLocation();
      });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', scheduleReady, { once: true });
    } else {
      scheduleReady();
    }

    window.addEventListener('load', emitLocation);
    window.addEventListener('hashchange', emitLocation);
    window.addEventListener('popstate', emitLocation);
    window.addEventListener('pageshow', emitLocation);
    return;
  }

  // Standalone direct visit ONLY (window.self === window.top): mount Shadow DOM Return Pill
  if (!bridgeEnabled) return;

  function mountStandalonePill() {
    if (!document.body || document.querySelector('travel-portal-return')) return;

    const host = document.createElement('travel-portal-return');
    host.setAttribute('data-scheme', scheme);
    host.setAttribute('data-position', pillPosition);
    if (mobileOffsetBottom) {
      host.style.setProperty('--bridge-mobile-bottom', `${mobileOffsetBottom}px`);
    }
    if (mobileOffsetTop) {
      host.style.setProperty('--bridge-mobile-top', `${mobileOffsetTop}px`);
    }

    const shadow = host.attachShadow({ mode: 'open' });
    const cssLink = document.createElement('link');
    cssLink.rel = 'stylesheet';
    cssLink.href = '/__portal-bridge/trip-bridge.css';

    const pill = document.createElement('a');
    pill.className = 'portal-return-pill';
    pill.href = '/';
    pill.setAttribute('aria-label', '返回行笺地图册');

    const seal = document.createElement('span');
    seal.className = 'portal-return-seal';
    seal.setAttribute('aria-hidden', 'true');
    seal.textContent = '行';

    const label = document.createElement('span');
    label.className = 'portal-return-label';
    label.textContent = '返回地图册';

    const svgNs = 'http://www.w3.org/2000/svg';
    const arrow = document.createElementNS(svgNs, 'svg');
    arrow.setAttribute('class', 'portal-return-arrow');
    arrow.setAttribute('viewBox', '0 0 24 24');
    arrow.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', 'M19 12H5m6-6-6 6 6 6');
    arrow.append(path);

    pill.append(seal, label, arrow);
    shadow.append(cssLink, pill);
    document.body.append(host);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountStandalonePill, { once: true });
  } else {
    mountStandalonePill();
  }
})();
