import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { getScrollBehavior } from '../motion/motionKit';
import { Icon } from './Icons';

export type NavSectionId = 'journeys' | 'atlas' | 'films' | 'topics';

export type MastheadNavItem = {
  id: NavSectionId;
  label: string;
  href: `#${NavSectionId}`;
};

export const MASTHEAD_NAV_ITEMS: MastheadNavItem[] = [
  { id: 'journeys', label: '卷册', href: '#journeys' },
  { id: 'atlas', label: '地图', href: '#atlas' },
  { id: 'films', label: '银幕', href: '#films' },
  { id: 'topics', label: '名录', href: '#topics' },
];

type MastheadProps = {
  brandName: string;
  sealChar: string;
  activeSection: NavSectionId;
  onNavigateSection: (id: NavSectionId) => void;
  onOpenQuickIndex: (trigger: HTMLElement) => void;
};

export function Masthead({
  brandName,
  sealChar,
  activeSection,
  onNavigateSection,
  onOpenQuickIndex,
}: MastheadProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<NavSectionId, HTMLAnchorElement | null>>({
    journeys: null,
    atlas: null,
    films: null,
    topics: null,
  });
  const [indicator, setIndicator] = useState<{ x: number; width: number; visible: boolean }>({
    x: 0,
    width: 0,
    visible: false,
  });

  // rAF-throttled scroll progress + compact masthead state (GPU scaleX only, zero reflow)
  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setIsScrolled(y > 24);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Physically sliding nav indicator measured from offsetLeft / offsetWidth
  useEffect(() => {
    const updateIndicator = () => {
      const activeEl = linkRefs.current[activeSection];
      if (!activeEl) return;
      setIndicator({
        x: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        visible: true,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      ro = new ResizeObserver(updateIndicator);
      ro.observe(navRef.current);
    }
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(updateIndicator);
    }
    return () => {
      window.removeEventListener('resize', updateIndicator);
      ro?.disconnect();
    };
  }, [activeSection]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, id: NavSectionId) => {
    event.preventDefault();
    onNavigateSection(id);
  };

  return (
    <header className={`masthead${isScrolled ? ' isScrolled' : ''}`}>
      <div className="mastheadInner sectionInner">
        <a
          aria-label={`${brandName}首页`}
          className="brandMark"
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: getScrollBehavior() });
          }}
        >
          <span aria-hidden="true" className="brandSeal">
            {sealChar}
          </span>
          <span>{brandName}</span>
        </a>

        <nav aria-label="主导航" className="mastheadNav" ref={navRef}>
          {MASTHEAD_NAV_ITEMS.map((item) => (
            <a
              aria-current={activeSection === item.id ? 'true' : undefined}
              href={item.href}
              key={item.id}
              onClick={(event) => handleNavClick(event, item.id)}
              ref={(el) => {
                linkRefs.current[item.id] = el;
              }}
            >
              {item.label}
            </a>
          ))}
          <span
            aria-hidden="true"
            className="mastheadIndicator"
            style={
              {
                opacity: indicator.visible ? 1 : 0,
                transform: `translate3d(${indicator.x}px, 0, 0) scaleX(${Math.max(1, indicator.width)})`,
              } as CSSProperties
            }
          />
        </nav>

        <button
          aria-haspopup="dialog"
          aria-label="打开快速索引（快捷键 ⌘K 或 /）"
          className="mastheadTrigger"
          onClick={(event) => onOpenQuickIndex(event.currentTarget)}
          type="button"
        >
          <Icon name="search" />
          <span className="mastheadTriggerLabel">快速索引</span>
          <kbd aria-hidden="true">⌘K</kbd>
        </button>
      </div>

      {/* 2px GPU-accelerated cinnabar reading progress rail */}
      <span aria-hidden="true" className="mastheadProgressTrack">
        <span className="mastheadProgressFill" ref={progressBarRef} />
      </span>
    </header>
  );
}
