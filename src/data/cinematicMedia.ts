export type CinematicClipStatus = 'accepted' | 'revision_required';
export type CinematicClipSite = 'portal' | 'uk' | 'tengchong' | 'yunnan';

export type CinematicClip = {
  id: string;
  code: string;
  site: CinematicClipSite;
  eyebrow: string;
  title: string;
  description: string;
  disclosure: string;
  video: string;
  mobileVideo: string;
  poster: string;
  status: CinematicClipStatus;
};

export type CinematicSeries = {
  id: Exclude<CinematicClipSite, 'portal'>;
  label: string;
  plannedClips: number;
};

export type CinematicClipGroup = {
  id: CinematicClipSite;
  label: string;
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
    disclosure: '生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/portal-atlas-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/portal-atlas-mobile-v1.mp4',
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
    disclosure: '光影再叙 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/uk-rain-window-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/uk-rain-window-mobile-v1.mp4',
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
    disclosure: '光影再叙 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/uk-south-downs-cliffs-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/uk-south-downs-cliffs-mobile-v1.mp4',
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
    disclosure: '光影再叙 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/uk-cotswolds-bridge-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/uk-cotswolds-bridge-mobile-v1.mp4',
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
    disclosure: '光影再叙 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/uk-cornwall-tide-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/uk-cornwall-tide-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-uk-cornwall-poster.webp',
    status: 'accepted'
  },
  {
    id: 'tc-heshun-rain-lane',
    code: 'TC01',
    site: 'tengchong',
    eyebrow: '腾冲雨季 · 01',
    title: '和顺雨巷的一滴水',
    description: '一滴檐雨坠入湿石倒影，古镇与山雾在涟漪之外保持安静。',
    disclosure: '氛围意象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/tc-heshun-rain-lane-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/tc-heshun-rain-lane-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-tc-heshun-rain-lane-poster.webp',
    status: 'accepted'
  },
  {
    id: 'tc-beihai-wetland',
    code: 'TC02',
    site: 'tengchong',
    eyebrow: '腾冲雨季 · 02',
    title: '北海湿地的风与光',
    description: '风掠过湿地草丛，木栈道沿着水光和薄雾向远处延伸。',
    disclosure: '氛围意象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/tc-beihai-wetland-light-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/tc-beihai-wetland-light-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-tc-beihai-wetland-light-poster.webp',
    status: 'accepted'
  },
  {
    id: 'tc-rehai-mineral-steam',
    code: 'TC03',
    site: 'tengchong',
    eyebrow: '腾冲雨季 · 03',
    title: '热海矿泉的水汽',
    description: '地热蒸汽从矿石与水面之间升起，森林在白气后方沉静呼吸。',
    disclosure: '氛围意象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/tc-rehai-mineral-steam-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/tc-rehai-mineral-steam-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-tc-rehai-mineral-steam-poster.webp',
    status: 'accepted'
  },
  {
    id: 'tc-volcanic-plateau-dawn',
    code: 'TC04',
    site: 'tengchong',
    eyebrow: '腾冲雨季 · 04',
    title: '火山台地的晨光',
    description: '晨风拂过玄武岩与蕨叶，火山轮廓在云层下缓缓显影。',
    disclosure: '氛围意象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/tc-volcanic-plateau-dawn-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/tc-volcanic-plateau-dawn-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-tc-volcanic-plateau-dawn-poster.webp',
    status: 'accepted'
  },
  {
    id: 'yn-kunming-lakeshore',
    code: 'YN01',
    site: 'yunnan',
    eyebrow: '云南旅前意象 · 01',
    title: '昆明湖岸的晨雾',
    description: '柳叶在清晨微风里轻摇，湖面与远山收住一层未启程的薄雾。',
    disclosure: '旅前想象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/yn-kunming-lakeshore-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/yn-kunming-lakeshore-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-yn-kunming-lakeshore-poster.webp',
    status: 'accepted'
  },
  {
    id: 'yn-erhai-cangshan',
    code: 'YN02',
    site: 'yunnan',
    eyebrow: '云南旅前意象 · 02',
    title: '洱海与苍山之间',
    description: '芦苇沿着湖岸轻摆，远处山脊与水光保持克制而辽阔。',
    disclosure: '旅前想象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/yn-erhai-cangshan-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/yn-erhai-cangshan-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-yn-erhai-cangshan-poster.webp',
    status: 'accepted'
  },
  {
    id: 'yn-lijiang-blue-hour-lane',
    code: 'YN03',
    site: 'yunnan',
    eyebrow: '云南旅前意象 · 03',
    title: '丽江蓝时古巷',
    description: '雨后石板留着微光，一株阔叶植物在深蓝屋檐下轻轻摆动。',
    disclosure: '旅前想象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/yn-lijiang-blue-hour-lane-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/yn-lijiang-blue-hour-lane-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-yn-lijiang-blue-hour-lane-poster.webp',
    status: 'accepted'
  },
  {
    id: 'yn-pine-ridge-mist',
    code: 'YN04',
    site: 'yunnan',
    eyebrow: '云南旅前意象 · 04',
    title: '松林与远山晨雾',
    description: '松针在微风里缓慢回位，雾岸与远山雪影留在清冷天光中。',
    disclosure: '旅前想象 · 生成式影像 · 非实拍记录',
    video: '/assets/generated/optimized/video/yn-pine-ridge-mist-desktop-v1.mp4',
    mobileVideo: '/assets/generated/optimized/video/yn-pine-ridge-mist-mobile-v1.mp4',
    poster: '/assets/generated/cinematic-atlas/web/film-yn-pine-ridge-mist-poster.webp',
    status: 'accepted'
  }
];

export const cinematicClipGroups: CinematicClipGroup[] = [
  {
    id: 'portal',
    label: '门户'
  },
  {
    id: 'uk',
    label: '英国'
  },
  {
    id: 'tengchong',
    label: '腾冲'
  },
  {
    id: 'yunnan',
    label: '云南'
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
    mobileImage: '/assets/generated/cinematic-atlas/web/tengchong-chapter-mobile-v1.webp',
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

export function getAcceptedCinematicClipsBySite(site: CinematicClipSite) {
  return acceptedCinematicClips.filter((clip) => clip.site === site);
}
