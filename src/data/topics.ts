export type Topic = {
  label: string;
  description: string;
  icon: 'map' | 'food' | 'mountain' | 'city' | 'check' | 'review';
  image: string;
  imageSrcSet: string;
  imageWidth: number;
  imageHeight: number;
};

export const topics: Topic[] = [
  { label: '手绘地图', description: '把路线、城市和山水压进一张图。', icon: 'map', image: '/assets/generated/optimized/image/topic-map-large-v1.webp', imageSrcSet: '/assets/generated/optimized/image/topic-map-small-v1.webp 480w, /assets/generated/optimized/image/topic-map-large-v1.webp 768w', imageWidth: 768, imageHeight: 1152 },
  { label: '美食地图', description: '用餐桌线索重新认识一座城。', icon: 'food', image: '/assets/generated/optimized/image/topic-food-large-v1.webp', imageSrcSet: '/assets/generated/optimized/image/topic-food-small-v1.webp 480w, /assets/generated/optimized/image/topic-food-large-v1.webp 768w', imageWidth: 768, imageHeight: 1152 },
  { label: '山水自然', description: '湖、山、白崖、湿地与雪线。', icon: 'mountain', image: '/assets/generated/optimized/image/topic-nature-large-v1.webp', imageSrcSet: '/assets/generated/optimized/image/topic-nature-small-v1.webp 480w, /assets/generated/optimized/image/topic-nature-large-v1.webp 768w', imageWidth: 768, imageHeight: 1213 },
  { label: '城市漫游', description: '街巷、博物馆、车站和黄昏。', icon: 'city', image: '/assets/generated/optimized/image/topic-city-large-v1.webp', imageSrcSet: '/assets/generated/optimized/image/topic-city-small-v1.webp 480w, /assets/generated/optimized/image/topic-city-large-v1.webp 768w', imageWidth: 768, imageHeight: 1152 },
  { label: '行前清单', description: '门票、交通、天气与备用方案。', icon: 'check', image: '/assets/generated/optimized/image/topic-checklist-large-v1.webp', imageSrcSet: '/assets/generated/optimized/image/topic-checklist-small-v1.webp 480w, /assets/generated/optimized/image/topic-checklist-large-v1.webp 768w', imageWidth: 768, imageHeight: 1152 },
  { label: '旅行复盘', description: '把一次远行沉淀成下一次经验。', icon: 'review', image: '/assets/generated/optimized/image/topic-review-large-v1.webp', imageSrcSet: '/assets/generated/optimized/image/topic-review-small-v1.webp 480w, /assets/generated/optimized/image/topic-review-large-v1.webp 768w', imageWidth: 768, imageHeight: 1152 }
];
