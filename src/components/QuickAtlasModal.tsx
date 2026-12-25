import { useEffect, useMemo, useRef, useState } from 'react';
import type { PortalTrip } from '../data/registry';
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
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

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

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedIndex(0);
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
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
  }, [filteredEntries, isOpen, onClose, onSelectEntry, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      aria-label="快速索引与旅程搜索"
      aria-modal="true"
      className="quickModalBackdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
    >
      <div className="quickModalPanel">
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
            onClick={onClose}
            type="button"
          >
            <span className="quickModalEscLabel">ESC</span>
            <Icon className="quickModalCloseIcon" name="close" />
          </button>
        </div>

        <div className="quickModalBody" role="listbox">
          <div className="quickModalGroupTitle">
            {query.trim() ? `匹配结果 (${filteredEntries.length})` : `全部已装订卷册 (${filteredEntries.length})`}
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
            <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '14px' }}>
              没有找到与「{query}」匹配的旅程或章节。
            </div>
          )}
        </div>

        <div className="quickModalFoot">
          <span className="quickModalDesktopHint">↑↓ 选择 · Enter 展开原站 · Esc 关闭</span>
          <span className="quickModalDesktopHint">支持同地多卷与章节直达</span>
          <span className="quickModalTouchHint">轻点任意卷册或章节即可展卷</span>
        </div>
      </div>
    </div>
  );
}
