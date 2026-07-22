export type JourneyLinkKind = 'external-site' | 'deep-link';

export type JourneyLink = {
  label: string;
  href: string;
  kind: JourneyLinkKind;
};

export type JourneyRoutePreview = {
  image: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  disclosure: string;
};

export type Journey = {
  id: string;
  title: string;
  localTitle: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  displayDate: string;
  places: string[];
  route: string;
  compactRoute: string;
  tags: string[];
  region: '英国' | '云南';
  theme: string;
  tone: 'uk' | 'tengchong' | 'yunnan';
  coverImage: string;
  coverImageSrcSet: string;
  coverImageWidth: number;
  coverImageHeight: number;
  routePreview: JourneyRoutePreview;
  summary: string;
  source: {
    repoPath: string;
    dateEvidence: string;
  };
  links: JourneyLink[];
};

export const journeys: Journey[] = [
  {
    id: 'uk-travel-journal-2026',
    title: 'UK Travel Journal',
    localTitle: '英伦南行手绘旅行志',
    subtitle: 'A Traveller\'s Chart',
    startDate: '2026-06-06',
    endDate: '2026-06-17',
    displayDate: '2026.06.06-06.17',
    places: ['Brighton', 'Seven Sisters', 'Cheltenham', 'Cotswolds', 'Cornwall', 'London'],
    route: 'Brighton → Seven Sisters → Cheltenham → Cotswolds → Cornwall → London',
    compactRoute: 'Brighton → Cotswolds → Cornwall → London',
    tags: ['英国', '手绘地图', '铁路', '城市漫游', '海岸'],
    region: '英国',
    theme: '手绘地图',
    tone: 'uk',
    coverImage: '/assets/generated/optimized/image/journey-uk-large-v1.webp',
    coverImageSrcSet: '/assets/generated/optimized/image/journey-uk-small-v1.webp 480w, /assets/generated/optimized/image/journey-uk-large-v1.webp 768w',
    coverImageWidth: 768,
    coverImageHeight: 1365,
    routePreview: {
      image: '/assets/generated/optimized/image/journey-uk-landscape-large-v1.webp',
      srcSet: '/assets/generated/optimized/image/journey-uk-landscape-small-v1.webp 640w, /assets/generated/optimized/image/journey-uk-landscape-large-v1.webp 1200w',
      width: 1200,
      height: 630,
      alt: '雨窗外沿英国海岸延伸的铁路、村镇与白崖生成式氛围画面',
      disclosure: '光影再叙 · 生成式影像 · 真实行程见完整站点'
    },
    summary: '从 Gatwick 的清晨列车开始，沿着 Brighton 的海风、Cotswolds 的石桥、Cornwall 的蓝色潮汐，一路写到泰晤士河畔。',
    source: {
      repoPath: '/Users/dinosaurbaby/Projects/uk-travel-journal-poetic-refined',
      dateEvidence: 'index.html hero date text and days array'
    },
    links: [
      { label: '查看完整旅程', href: 'https://uk.travel.lsyzyz.fun', kind: 'external-site' },
      { label: '手绘地图', href: 'https://uk.travel.lsyzyz.fun#maps', kind: 'deep-link' },
      { label: '每日行程', href: 'https://uk.travel.lsyzyz.fun#itinerary', kind: 'deep-link' },
      { label: '行前清单', href: 'https://uk.travel.lsyzyz.fun#checklist', kind: 'deep-link' }
    ]
  },
  {
    id: 'tengchong-2026',
    title: '云南腾冲疗休养旅行志',
    localTitle: '云南腾冲疗休养旅行志',
    subtitle: 'Six Days in Western Yunnan',
    startDate: '2026-07-14',
    endDate: '2026-07-19',
    displayDate: '2026.07.14-07.19',
    places: ['芒市', '腾冲', '和顺', '北海湿地', '热海', '高黎贡山'],
    route: '芒市 → 腾冲 → 和顺 → 北海湿地 → 热海 → 高黎贡山',
    compactRoute: '芒市 → 腾冲 → 和顺 → 热海',
    tags: ['云南', '腾冲', '疗休养', '美食地图', '温泉', '古镇'],
    region: '云南',
    theme: '美食地图',
    tone: 'tengchong',
    coverImage: '/assets/generated/optimized/image/journey-tengchong-large-v1.webp',
    coverImageSrcSet: '/assets/generated/optimized/image/journey-tengchong-small-v1.webp 480w, /assets/generated/optimized/image/journey-tengchong-large-v1.webp 768w',
    coverImageWidth: 768,
    coverImageHeight: 1365,
    routePreview: {
      image: '/assets/generated/optimized/image/journey-tengchong-landscape-large-v1.webp',
      srcSet: '/assets/generated/optimized/image/journey-tengchong-landscape-small-v1.webp 640w, /assets/generated/optimized/image/journey-tengchong-landscape-large-v1.webp 1200w',
      width: 1200,
      height: 630,
      alt: '雨雾、温泉水汽与腾冲山间石屋构成的生成式氛围画面',
      disclosure: '氛围意象 · 生成式影像 · 非实拍记录'
    },
    summary: '六日山水、古镇、火山与温泉，把滇西慢慢翻成一本疗休养手账，也把餐桌线索收进地图。',
    source: {
      repoPath: '/Users/dinosaurbaby/Projects/yunnan_tengchong_travel',
      dateEvidence: 'assets/js/trip-data.js dates and daily date fields'
    },
    links: [
      { label: '查看完整旅程', href: 'https://tengchong.travel.lsyzyz.fun', kind: 'external-site' },
      { label: '美食地图', href: 'https://tengchong.travel.lsyzyz.fun/food-maps.html', kind: 'deep-link' },
      { label: '每日行程', href: 'https://tengchong.travel.lsyzyz.fun/#story', kind: 'deep-link' },
      { label: '行前清单', href: 'https://tengchong.travel.lsyzyz.fun/#bookmarks', kind: 'deep-link' }
    ]
  },
  {
    id: 'yunnan-national-day-2026',
    title: '2026 国庆云南山水行笺',
    localTitle: '2026 国庆云南山水行笺',
    subtitle: 'Yunnan Route Atlas',
    startDate: '2026-09-28',
    endDate: '2026-10-06',
    displayDate: '2026.09.28-10.06',
    places: ['昆明', '大理', '丽江'],
    route: '上海 → 昆明 → 大理 → 丽江 → 上海',
    compactRoute: '昆明 → 大理 → 丽江',
    tags: ['云南', '国庆', '山水自然', '手绘地图', '行前清单'],
    region: '云南',
    theme: '山水自然',
    tone: 'yunnan',
    coverImage: '/assets/generated/optimized/image/journey-yunnan-large-v1.webp',
    coverImageSrcSet: '/assets/generated/optimized/image/journey-yunnan-small-v1.webp 480w, /assets/generated/optimized/image/journey-yunnan-large-v1.webp 768w',
    coverImageWidth: 768,
    coverImageHeight: 1152,
    routePreview: {
      image: '/assets/generated/optimized/image/journey-yunnan-landscape-large-v1.webp',
      srcSet: '/assets/generated/optimized/image/journey-yunnan-landscape-small-v1.webp 640w, /assets/generated/optimized/image/journey-yunnan-landscape-large-v1.webp 1200w',
      width: 1200,
      height: 630,
      alt: '旅前想象中的云南高原湖泊、松林与远处雪山生成式画面',
      disclosure: '旅前想象 · 生成式影像 · 非实拍记录'
    },
    summary: '国庆九天八晚，从昆明湖色到大理风声，再到丽江雪山，把航班、车窗与山水路线收成一张地图。',
    source: {
      repoPath: '/Users/dinosaurbaby/Projects/yunnan_travel_interactive_site',
      dateEvidence: 'index.html DAYS iso fields and tripStart/tripEnd constants'
    },
    links: [
      { label: '查看完整旅程', href: 'https://yunnan.travel.lsyzyz.fun', kind: 'external-site' },
      { label: '手绘地图', href: 'https://yunnan.travel.lsyzyz.fun/#maps', kind: 'deep-link' },
      { label: '每日行程', href: 'https://yunnan.travel.lsyzyz.fun/#days', kind: 'deep-link' },
      { label: '行前清单', href: 'https://yunnan.travel.lsyzyz.fun/#prep', kind: 'deep-link' }
    ]
  }
];

export const filterLabels = ['全部', '英国', '云南', '手绘地图', '美食', '山水自然', '城市漫游'] as const;

export type FilterLabel = (typeof filterLabels)[number];
