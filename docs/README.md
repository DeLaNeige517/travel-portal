# 行笺地图册文档索引

更新日期：2026-12-23

本目录保存当前维护规范、个人行前规划和历史设计基线。当前网页以代码与测试为准。

## 当前基线

| 项目 | 当前状态 | 事实来源 |
| --- | --- | --- |
| 旅程注册表 | 英国、腾冲、云南、广州四卷，按 `YYYY-MM-<place>` 版本化挂载于 `/trips/<slug>/`（含 `legacySlugAliases` 301 重定向） | `content/portal.config.json`、`content/trips/*/trip.config.json`、`src/data/registry.ts` |
| 交互与转场 | 共享元素 FLIP 剧场展开与折回、同地重游地图聚合、目的地+主题分面筛选、`⌘K` 快速索引与 Shadow DOM 桥接 | `src/motion/`、`src/components/`、`src/lib/tripNavigation.ts`、`public/__portal-bridge/` |
| 主题 | 地图、美食、山水、城市、清单、复盘六类 | `content/portal.config.json`、`src/data/topics.ts` |
| 电影视频 | `P01 + UK01–UK04 + TC01–TC04 + YN01–YN04`，共 13 条 `accepted` | `content/portal.config.json`、`content/trips/*/trip.config.json`、`src/data/cinematicMedia.ts` |
| 光影片章 | 英国旅后影像、腾冲氛围意象、云南旅前概念 | `content/trips/*/trip.config.json`、`src/data/cinematicMedia.ts` |
| 图片母版 | 14 张中 12 张已有页面用途；门户 Hero 桌面/手机母版保留为候选；广州封面与路线图由独立站点媒体衍生 | `media/cinematic-atlas/image-masters/`、`public/assets/generated/optimized/image/` |
| 页面媒体 | 响应式旅程封面与明信片、章节 WebP、桌面/移动 H.264 MP4、Poster | `public/assets/generated/` |
| 加载策略 | 当前视频 `preload="auto"`；其余设备对应媒体顺序预加载；旅程悬停轻量预热 | `src/lib/mediaPreloader.ts`、`src/lib/tripNavigation.ts` |
| 统一生产站点 | `https://travel.lsyzyz.fun`（单一同源 Cloudflare Pages，GitHub Actions + Wrangler 发布） | `.github/workflows/deploy.yml`、`scripts/assemble-trips.mjs`、`scripts/verify-dist.mjs` |

## 文档导航

### 当前维护文档

- [新增独立旅行站接入与发布实施方案](./onboarding-new-trip.md)：新旅程 6 步接入 SOP、独立站 UI/UX 与动效交互高标准规范（逐屏惊艳交互矩阵与反模式清单）、同地重访决策、WebP 转制命令、子站自动触发重部署与重构踩坑沉淀（ADR）。
- [统一部署与配置化架构指南](./architecture-unified-portal.md)：多仓库独立开发、`trip.config.json` 模型、同地重游与多主题、零代码接入、装配门禁与桥接协议。
- [Cloudflare Pages 统一部署与排障](./deployment.md)：GitHub Actions + Wrangler 主链路、备选 Pages Git 构建、`_headers`/`404.html`/`_redirects` 与生产验证。
- [电影感媒体资产说明](./media-prompts/README.md)：当前上线清单、资产分层、强制规则与验收入口。
- [电影感媒体实施与维护方案](./media-prompts/implementation-plan.md)：当前网页行为、作业门禁、循环策略和维护基线。
- [图片生成提示词](./media-prompts/image-generation-prompts.md)：已完成图片批次的视觉规范，以及后续单项扩展方法。
- [Grok 首帧锁定视频提示词](./media-prompts/grok-video-prompts.md)：已上线镜头状态、image-to-video 约束与 PASS / REVISE 规则。
- [根 README](../README.md)：项目定位、开发、结构、数据和部署说明。
- [AGENTS.md](../AGENTS.md)：代码代理与贡献者执行规则。

### 个人行前规划

- [2027 元旦广州三天两晚](./trips/2027-01-guangzhou.md) · 虹桥往返、珠江新城连住、分钟级打车行程和手机速查卡。

### 历史基线

- [2026-07-09 门户设计规格](./superpowers/specs/2026-07-09-travel-blog-portal-design.md)：初始信息架构与视觉方向。此文件保留历史决策，不代表当前完整功能清单；当前实现以代码、测试和上方维护文档为准。
- `design-concepts/`：早期 Hero、旅程、地图时间线和主题归档概念图，仅作视觉参考。

## 事实来源优先级

1. 当前代码、测试和真实资源文件；
2. `content/` 配置与 `src/data/` 注册表、`media/grok-video/*/manifest.json`；
3. 本目录的当前维护文档；
4. 历史设计规格、旧盘点和概念图。

镜头是否在网页显示，以配置与媒体注册表中的 `accepted` 状态为准。失败版本和历史版本可以留在作业目录供审计，但不得因此写成“已上线”。

## 更新规则

- 旅程、日期、路线、坐标或挂载仓库变化：同步 `content/trips/*/trip.config.json`、测试、根 README 和本页基线。
- 镜头、Poster、章节或披露变化：同步配置与媒体测试、媒体 README 和实施方案。
- 加载、自动播放、缓存或装配门禁变化：同步代码测试、根 README、AGENTS、架构与部署文档。
- 新增设计方案：新建带日期的规格文件；不要覆盖历史规格。
- 文档更新后运行 `npm test`、`npm run build`、`npm run verify:dist` 和 `git diff --check`。
