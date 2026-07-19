export type CinematicClipStatus = 'accepted' | 'revision_required';
export type CinematicClipSite = 'portal' | 'uk' | 'tengchong' | 'yunnan';

export type CinematicClip = {
  id: string;
  code: string;
  site: CinematicClipSite;
  eyebrow: string;
  title: string;
  description: string;
  video: string;
  poster: string;
  status: CinematicClipStatus;
};

export type CinematicSeries = {
  id: Exclude<CinematicClipSite, 'portal'>;
  label: string;
  plannedClips: number;
};

export type CinematicChapterStatus = 'accepted' | 'atmosphere' | 'concept';

export type CinematicChapter = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  poster: string;
  imageAlt: string;
  href: string;
  linkLabel: string;
  status: CinematicChapterStatus;
  disclosure: string;
};

export const cinematicClips: CinematicClip[] = [
  {
    id: 'portal-atlas',
    code: 'P01',
    site: 'portal',
    eyebrow: '影像序章',
    title: '行笺与指南针',
    description: '纸页与透写纸轻轻起伏，指南针替远行翻开第一页。',
    video: '/assets/generated/cinematic-atlas/video/portal-atlas.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-portal-poster.webp',
    status: 'accepted'
  },
  {
    id: 'uk-rain-window',
    code: 'UK01',
    site: 'uk',
    eyebrow: '英伦南行 · 01',
    title: '雨窗与清晨列车',
    description: '雨滴停留在玻璃上，早夏田野从窗外向南流动。',
    video: '/assets/generated/cinematic-atlas/video/uk-rain-window.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-uk-rain-window-poster.webp',
    status: 'accepted'
  },
  {
    id: 'uk-south-downs-cliffs',
    code: 'UK02',
    site: 'uk',
    eyebrow: '英伦南行 · 02',
    title: '南部白崖与海风',
    description: '海风低掠草坡，白垩崖在灰蓝海面尽头缓缓醒来。',
    video: '/assets/generated/cinematic-atlas/video/uk-south-downs-cliffs.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-uk-south-downs-poster.webp',
    status: 'accepted'
  },
  {
    id: 'uk-cotswolds',
    code: 'UK03',
    site: 'uk',
    eyebrow: '英伦南行 · 03',
    title: '科茨沃尔德石桥',
    description: '薄雾落在蜂蜜色石桥与溪水上，光线保持安静。',
    video: '/assets/generated/cinematic-atlas/video/uk-cotswolds-bridge.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-uk-cotswolds-poster.webp',
    status: 'accepted'
  },
  {
    id: 'uk-cornwall',
    code: 'UK04',
    site: 'uk',
    eyebrow: '英伦南行 · 04',
    title: '康沃尔蓝色潮汐',
    description: '蓝时海面绕过沉默的花岗岩，把南行记忆收进夜色。',
    video: '/assets/generated/cinematic-atlas/video/uk-cornwall-tide.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-uk-cornwall-poster.webp',
    status: 'accepted'
  }
];

export const cinematicSeries: CinematicSeries[] = [
  {
    id: 'uk',
    label: '英国',
    plannedClips: 4
  },
  {
    id: 'tengchong',
    label: '腾冲',
    plannedClips: 4
  },
  {
    id: 'yunnan',
    label: '云南',
    plannedClips: 4
  }
];

export const cinematicChapters: CinematicChapter[] = [
  {
    id: 'uk-cinematic-chapter',
    eyebrow: '旅后影像章 · 英国',
    title: '雨窗、石桥与蓝色潮汐',
    description: '雨落车窗，雾过石桥，潮声沉入蓝夜——英伦南行在一帧光影里重新展开。',
    desktopImage: '/assets/generated/cinematic-atlas/web/uk-chapter-desktop.webp',
    mobileImage: '/assets/generated/cinematic-atlas/web/uk-chapter-mobile.webp',
    poster: '/assets/generated/cinematic-atlas/web/uk-poster.webp',
    imageAlt: '雨后列车窗外的英国南部海岸与白崖意象',
    href: 'https://uk.travel.lsyzyz.fun',
    linkLabel: '进入英伦旅程',
    status: 'accepted',
    disclosure: '光影再叙 · 真实行程见英伦行笺'
  },
  {
    id: 'tengchong-cinematic-chapter',
    eyebrow: '旅程余韵 · 腾冲',
    title: '湿石、山雾与温泉白气',
    description: '把雨季湿石、古镇屋檐与温泉白雾收成一段缓慢的旅程余韵。',
    desktopImage: '/assets/generated/cinematic-atlas/web/tengchong-chapter-desktop.webp',
    mobileImage: '/assets/generated/cinematic-atlas/web/tengchong-poster.webp',
    poster: '/assets/generated/cinematic-atlas/web/tengchong-poster.webp',
    imageAlt: '雨后山雾间的腾冲古镇石巷与温泉氛围意象',
    href: 'https://tengchong.travel.lsyzyz.fun',
    linkLabel: '进入腾冲旅程',
    status: 'atmosphere',
    disclosure: '氛围意象 · 非实拍记录'
  },
  {
    id: 'yunnan-cinematic-chapter',
    eyebrow: '旅前预告 · 云南',
    title: '湖色、松林与远处雪影',
    description: '尚未启程，湖色、松林与雪影先在想象中相逢；真正的山水，留待旅程抵达后书写。',
    desktopImage: '/assets/generated/cinematic-atlas/web/yunnan-chapter-desktop.webp',
    mobileImage: '/assets/generated/cinematic-atlas/web/yunnan-chapter-mobile.webp',
    poster: '/assets/generated/cinematic-atlas/web/yunnan-poster.webp',
    imageAlt: '旅前想象中的秋日湖畔、松林与远处雪山',
    href: 'https://yunnan.travel.lsyzyz.fun',
    linkLabel: '查看云南行前规划',
    status: 'concept',
    disclosure: '旅前想象 · 生成式影像 · 非实拍记录'
  }
];

export const acceptedCinematicClips = cinematicClips.filter((clip) => clip.status === 'accepted');
