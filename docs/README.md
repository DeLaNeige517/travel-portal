# 行笺地图册文档索引

更新日期：2026-12-25

本目录保存当前维护规范、个人行前规划和历史设计基线。当前网页以代码与测试为准。

## 当前基线

| 项目 | 当前状态 | 事实来源 |
| --- | --- | --- |
| 旅程注册表 | 英国、腾冲、云南、广州四卷，按 `YYYY-MM-<place>` 版本化挂载于 `/trips/<slug>/`（含 `legacySlugAliases` 301 重定向） | `content/portal.config.json`、`content/trips/*/trip.config.json`、`src/data/registry.ts` |
| 交互与转场 | 3D 弧面景深书架展台（`ResizeObserver` 零布局读取 rAF、全封面无 3D 平面遮挡点击、帧率无关阻尼悬停微倾/双层扫光/微启精装翻角与内扉边线/侧卷迎合微转、触控板横向 `wheel` 连续阻尼滑屏与 `120ms` 吸附、GPU `clip-path` 滑动筛选胶囊与桌面展台/平铺双视图、移动端 `<= 820px` 单行搜索 + 底部弹簧筛选抽屉）、两阶段零重排纯 GPU 3D 翻书剧场（阶段一翻开驻留桌面 `>= 900px` 50/50 舒展对开概览扉页：全出血双层裱框全景板/联动 SVG 路线自绘与起途终图例/朱印/主题条/完整摘要/章节直达药丸，落定后静默预热 `iframe`；阶段二经 `enterSubSite()` 主动点击/`Enter` 触发 60fps 3D 翻页无缝揭开子站并移交焦点保障滚轮/滚动条/键盘顺滑滚动；单一「返回地图册」胶囊与合书/`QuickAtlasModal` 解除 `inert` 后精确归还焦点）、同地重游地图聚合、`⌘K` 快速索引与 Shadow DOM 桥接 | `src/motion/`、`src/components/`、`src/lib/tripNavigation.ts`、`public/__portal-bridge/` |
| 主题 | 地图、美食、山水、城市、清单、复盘六类 | `content/portal.config.json`、`src/data/topics.ts` |
| 电影视频 | `P01 + UK01–UK04 + TC01–TC04 + YN01–YN04`，共 13 条 `accepted` | `content/portal.config.json`、`content/trips/*/trip.config.json`、`src/data/cinematicMedia.ts` |
| 光影片章 | 英国旅后影像、腾冲氛围意象、云南旅前概念 | `content/trips/*/trip.config.json`、`src/data/cinematicMedia.ts` |
| 图片母版 | 14 张中 12 张已有页面用途；门户 Hero 桌面/手机母版保留为候选；广州封面与路线图由独立站点媒体衍生 | `media/cinematic-atlas/image-masters/`、`public/assets/generated/optimized/image/` |
| 页面媒体 | 响应式旅程封面与全出血路线明信片（英/腾冲/云南已升级为四象限均衡 `-v2.webp`，保留既有 `-v1.webp`）、章节 WebP、桌面/移动 H.264 MP4、Poster | `public/assets/generated/` |
| 加载与分包策略 | 三层按需媒体加载 + `React.lazy` 4 懒块分包（`CLS = 0`）：首屏 0 视频偷跑；桌面空闲 / 移动临近 `#atlas` 预热 `next-screen` 图片；`#films` 进入 `IntersectionObserver`（`rootMargin: '100% 0px'`）后切当前视频 `preload="auto"` 并预热 `below-fold` 图片，切换时按网络仅对同组相邻 1–2 条视频做 `preload="metadata"` 预热；剧场开启时 `AbortController` 立即中止后台预加载；旅程悬停轻量预热 | `src/App.tsx`、`src/lib/mediaPreloader.ts`、`src/components/CinematicSection.tsx`、`src/lib/tripNavigation.ts` |
| 性能与动效门禁 | `npm run qa:perf`（首屏 4s 流量桌面 `<= 2 MB` / 4× CPU 手机 `<= 1 MB`、`0` 首屏 `.mp4`、4 懒块、`CLS <= 0.01`、阶段一翻书与阶段二 3D 翻页/展台帧时 `<= 50 ms`、`LT = 0`、按需视频激活）与 `npm run qa:motion`（零反模式 CSS、rAF 零布局写入、两阶段驻留与单一返回胶囊、同源 `iframe` 滚轮/CDP/键盘滚动回归、5 视口 `0px` 溢出与 `>= 12px` 字号、`prefers-reduced-motion` 即时降级），配合 `oil-motion-effect` `motion_check.mjs --audit` 双端 `0 ✗` | `scripts/qa-perf.mjs`、`scripts/qa-motion.mjs` |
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
- 文档与性能/交互变更后运行 `npm test`、`npm run build`、`npm run verify:dist`、`npm run qa:perf`、`npm run qa:motion` 和 `git diff --check`。
