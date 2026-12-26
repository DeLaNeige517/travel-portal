import { useEffect, useRef } from 'react';
import { getScrollBehavior, prefersReducedMotion } from '../motion/motionKit';

type FooterProps = {
  brandName: string;
  brandSubtitle: string;
  sealChar: string;
  tagline: string;
};

export function Footer({ brandName, brandSubtitle, sealChar, tagline }: FooterProps) {
  const dialRef = useRef<SVGSVGElement>(null);
  const maxScrollRef = useRef(1);

  // Gently rotate the brass colophon compass needle with page scroll progress (ResizeObserver-cached: 0 rAF layout reads)
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    const syncMaxScroll = () => {
      maxScrollRef.current = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
    };

    const syncDial = () => {
      rafId = 0;
      const dial = dialRef.current;
      if (!dial) return;
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScrollRef.current));
      dial.style.setProperty('--colophon-deg', `${(ratio * 360).toFixed(1)}deg`);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncDial);
    };

    const onResize = () => {
      syncMaxScroll();
      onScroll();
    };

    syncMaxScroll();
    syncDial();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    let docRo: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      docRo = new ResizeObserver(onResize);
      docRo.observe(document.documentElement);
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      docRo?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  };

  return (
    <footer className="colophonFooter">
      <div className="colophonInner sectionInner">
        <div className="colophonBrand">
          <span aria-hidden="true" className="brandSeal small">
            {sealChar}
          </span>
          <div className="colophonBrandText">
            <strong>{brandName}</strong>
            <small>{brandSubtitle}</small>
          </div>
        </div>

        <div className="colophonCenter">
          <span aria-hidden="true" className="colophonOrnament">
            ✦
          </span>
          <p className="colophonMeta">{tagline}</p>
        </div>

        <div className="colophonActionWrap">
          <button
            aria-label="回到卷首顶部"
            className="colophonBackTopBtn"
            onClick={handleBackToTop}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="colophonCompassDial"
              fill="none"
              ref={dialRef}
              viewBox="0 0 32 32"
            >
              <circle
                cx="16"
                cy="16"
                r="13.5"
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <circle
                cx="16"
                cy="16"
                r="10.5"
                stroke="currentColor"
                strokeDasharray="1.5 3"
                strokeOpacity="0.28"
                strokeWidth="0.9"
              />
              <path
                d="M16 4v3M16 25v3M4 16h3M25 16h3"
                stroke="currentColor"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <g className="colophonCompassNeedle">
                <polygon points="16,6.5 18.4,16 16,18.2 13.6,16" fill="#e08265" />
                <polygon points="16,25.5 18.4,16 16,13.8 13.6,16" fill="currentColor" opacity="0.5" />
                <circle cx="16" cy="16" r="1.8" fill="#fbf4e6" />
              </g>
            </svg>
            <span>回到卷首</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
