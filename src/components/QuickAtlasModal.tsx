import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from 'react';
import type { PortalTrip } from '../data/registry';
import { prefersReducedMotion } from '../motion/motionKit';
import { Icon } from './Icons';

type QuickEntry = {
  key: string;
  trip: PortalTrip;
  href: string;
  title: string;
  subtitle: string;
  badge: string;
  kind: 'trip' | 'deep-link';
  searchable: string;
};

type QuickAtlasModalProps = {
  isOpen: boolean;
  trips: PortalTrip[];
  onClose: () => void;
  onSelectEntry: (trip: PortalTrip, href: string) => void;
};

export function QuickAtlasModal({
  isOpen,
  trips,
  onClose,
  onSelectEntry,
}: QuickAtlasModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const [originX, setOriginX] = useState<string>('50%');

  const allEntries = useMemo<QuickEntry[]>(() => {
    const entries: QuickEntry[] = [];
    for (const trip of trips) {
      const primary = trip.links[0];
      entries.push({
        key: `trip:${trip.slug}`,
        trip,
        href: primary?.href ?? trip.mountPath,
        title: trip.catalog.localTitle,
        subtitle: `${trip.destination.name} · ${trip.catalog.theme} · ${trip.catalog.compactRoute}`,
        badge: trip.catalog.displayDate,
        kind: 'trip',
        searchable: [
          trip.slug,
          trip.destination.name,
          trip.destination.region,
          trip.catalog.title,
          trip.catalog.localTitle,
          trip.catalog.editionLabel ?? '',
          trip.catalog.theme,
          ...trip.catalog.themes,
          ...trip.catalog.places,
          ...trip.catalog.tags,
          trip.catalog.displayDate,
        ]
          .join(' ')
          .toLocaleLowerCase(),
      });

      for (const link of trip.links.slice(1)) {
        entries.push({
          key: `link:${trip.slug}:${link.label}`,
          trip,
          href: link.href,
          title: `${trip.destination.name} · ${link.label}`,
          subtitle: `${trip.catalog.localTitle} (${trip.catalog.displayDate})`,
          badge: '直达',
          kind: 'deep-link',
          searchable: `${trip.destination.name} ${trip.destination.region} ${trip.catalog.localTitle} ${link.label} ${trip.catalog.theme}`.toLocaleLowerCase(),
        });
      }
    }
    return entries;
  }, [trips]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) {
      return allEntries.filter((entry) => entry.kind === 'trip');
    }
    return allEntries.filter((entry) => entry.searchable.includes(q)).slice(0, 12);
  }, [allEntries, query]);

  const requestClose = useCallback(() => {
    if (prefersReducedMotion()) {
      setIsClosing(false);
      onClose();
      return;
    }
    setIsClosing((prev) => {
      if (prev) {
        onClose();
        return prev;
      }
      return true;
    });
  }, [onClose]);

  const handlePanelAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (
      event.target !== event.currentTarget ||
      !isClosing ||
      (event.animationName !== 'modalPanelOut' && event.animationName !== 'modalScrimOut')
    ) {
      return;
    }
    setIsClosing(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    setIsClosing(false);
    setQuery('');
    setSelectedIndex(0);

    // Subtle origin awareness: bias panel origin gently toward top-right trigger when clicked
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && activeEl.classList.contains('mastheadTrigger')) {
      setOriginX('76%');
    } else {
      setOriginX('50%');
    }

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen || isClosing) return;
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isClosing, isOpen, selectedIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
      } else if (event.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelectedIndex((prev) =>
          filteredEntries.length === 0 ? 0 : (prev + 1) % filteredEntries.length
        );
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedIndex((prev) =>
          filteredEntries.length === 0
            ? 0
            : (prev - 1 + filteredEntries.length) % filteredEntries.length
        );
      } else if (event.key === 'Enter' && event.target === inputRef.current) {
        const chosen = filteredEntries[selectedIndex];
        if (chosen) {
          event.preventDefault();
          onSelectEntry(chosen.trip, chosen.href);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredEntries, isOpen, onSelectEntry, requestClose, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      aria-label="快速索引与旅程搜索"
      aria-modal="true"
      className={`quickModalBackdrop${isClosing ? ' isClosing' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      role="dialog"
    >
      <div
        className={`quickModalPanel${isClosing ? ' isClosing' : ''}`}
        onAnimationEnd={handlePanelAnimationEnd}
        ref={panelRef}
        style={{ '--modal-origin-x': originX } as CSSProperties}
      >
        <div className="quickModalSearch">
          <Icon name="search" />
          <input
            aria-label="输入城市、旅程名、主题或清单直达"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索旅程、城市（如 广州 / 和顺 / Cornwall）或直达（美食地图）"
            ref={inputRef}
            type="search"
            value={query}
          />
          <button
            aria-label="关闭快速索引"
            className="quickModalClose"
            onClick={requestClose}
            type="button"
          >
            <span className="quickModalEscLabel">ESC</span>
            <Icon className="quickModalCloseIcon" name="close" />
          </button>
        </div>

        <div className="quickModalBody" role="listbox">
          <div className="quickModalGroupTitle">
            {query.trim()
              ? `匹配结果 (${filteredEntries.length})`
              : `全部已装订卷册 (${filteredEntries.length})`}
          </div>

          {filteredEntries.length > 0 ? (
            filteredEntries.map((entry, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  aria-selected={isSelected}
                  className={`quickModalItem${isSelected ? ' isSelected' : ''}`}
                  key={entry.key}
                  onClick={() => onSelectEntry(entry.trip, entry.href)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  role="option"
                  type="button"
                >
                  <img
                    alt=""
                    className="quickModalThumb"
                    decoding="async"
                    src={entry.trip.media.cover.src}
                  />
                  <span className="quickModalMeta">
                    <strong>{entry.title}</strong>
                    <small>{entry.subtitle}</small>
                  </span>
                  <span className="quickModalBadge">{entry.badge}</span>
                </button>
              );
            })
          ) : (
            <div className="quickModalEmpty">
              <Icon name="compass" />
              <span>没有找到与「{query}」匹配的旅程或章节。</span>
            </div>
          )}
        </div>

        <div className="quickModalFoot">
          <span className="quickModalDesktopHint">
            <kbd>↑↓</kbd> 选择 · <kbd>↵</kbd> 展开原站 · <kbd>Esc</kbd> 关闭
          </span>
          <span className="quickModalDesktopHint">支持同地多卷与章节直达</span>
          <span className="quickModalTouchHint">轻点任意卷册或章节即可展卷</span>
        </div>
      </div>
    </div>
  );
}
