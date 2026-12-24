export type IconName =
  | 'map'
  | 'food'
  | 'mountain'
  | 'city'
  | 'check'
  | 'review'
  | 'calendar'
  | 'search'
  | 'bookmark'
  | 'list'
  | 'grid'
  | 'pin'
  | 'arrow'
  | 'back'
  | 'compass'
  | 'play'
  | 'pause'
  | 'film'
  | 'close'
  | 'external'
  | 'sort'
  | 'book'
  | 'chevronLeft'
  | 'chevronRight';

const ICON_PATHS: Record<IconName, string> = {
  map: 'M4 6.5 10 4l6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5V6.5Zm6-2.5v13.5m6-11v13.5',
  food: 'M7 3v7m3-7v7m-5-7v6a3.5 3.5 0 0 0 7 0V3m5 0v18m0-18c3 2.5 4 5.5 3 9h-3',
  mountain: 'M3 19 9.5 7l4.5 7 2.5-3.5L22 19H3Zm6.5-12 2.2 5.1',
  city: 'M4 20V8l5-3 5 3v12M14 11h6v9M7 11h1m0 4h1m7 0h1',
  check: 'M7 4h10l2 2v14H5V6l2-2Zm3 8 2.2 2.2L16 10',
  review: 'M5 4h14v16H5V4Zm4 5h6m-6 4h6m-6 4h3',
  calendar: 'M7 3v4m10-4v4M4 8h16M5 5h14v15H5V5Z',
  search: 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Zm5.5-2 5 5',
  bookmark: 'M7 4h10v17l-5-3-5 3V4Z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  grid: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  pin: 'M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  back: 'M19 12H5m6-6-6 6 6 6',
  compass: 'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm4-14-2.2 5.8L8 16l2.2-5.8L16 8Z',
  play: 'm9 7 8 5-8 5V7Z',
  pause: 'M9 7v10m6-10v10',
  film: 'M4 5h16v14H4V5Zm4 0v14m8-14v14M4 9h4m8 0h4M4 15h4m8 0h4',
  close: 'M6 6l12 12M18 6 6 18',
  external: 'M14 5h5v5m0-5-9 9M19 14v5H5V5h5',
  sort: 'M7 5v14m0 0-3-3m3 3 3-3M17 19V5m0 0-3 3m3-3 3 3',
  book: 'M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22V4.5Zm0 15A2.5 2.5 0 0 1 7.5 17H19',
  chevronLeft: 'm15 6-6 6 6 6',
  chevronRight: 'm9 6 6 6-6 6',
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className ? `icon ${className}` : 'icon'}
      viewBox="0 0 24 24"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
