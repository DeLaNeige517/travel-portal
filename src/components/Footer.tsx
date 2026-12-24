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

  // Gently rotate the brass colophon compass needle with page scroll progress (rAF-throttled)
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    const syncDial = () => {
      rafId = 0;
      const dial = dialRef.current;
      if (!dial) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      dial.style.setProperty('--colophon-deg', `${(ratio * 360).toFixed(1)}deg`);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncDial);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    syncDial();
    return () => {
      window.removeEventListener('scroll', onScroll);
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
          <strong>
            {brandName} · {brandSubtitle}
          </strong>
        </div>

        <p className="colophonMeta">{tagline}</p>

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
            <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
            <path d="M16 4v3M16 25v3M4 16h3M25 16h3" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
            <g className="colophonCompassNeedle">
              <polygon points="16,6.5 18.4,16 16,18.2 13.6,16" fill="#e08265" />
              <polygon points="16,25.5 18.4,16 16,13.8 13.6,16" fill="currentColor" opacity="0.5" />
              <circle cx="16" cy="16" r="1.8" fill="#fbf4e6" />
            </g>
          </svg>
          <span>回到卷首</span>
        </button>
      </div>
    </footer>
  );
}
