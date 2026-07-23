# 行笺地图册文档索引

更新日期：2026-07-23

本目录同时保存当前维护规范和历史设计基线。阅读时先确认文档状态，避免把旧计划当成当前实现。

## 当前基线

| 项目 | 当前状态 | 事实来源 |
| --- | --- | --- |
| 旅程 | 英国、腾冲、云南三条；地图时间线可在总览地图与对应旅程画面间切换 | `src/data/journeys.ts`、`src/App.tsx` |
| 主题 | 地图、美食、山水、城市、清单、复盘六类 | `src/data/topics.ts` |
| 电影视频 | `P01 + UK01–UK04 + TC01–TC04 + YN01–YN04`，共 13 条 `accepted` | `src/data/cinematicMedia.ts` |
| 光影片章 | 英国旅后影像、腾冲氛围意象、云南旅前概念 | `src/data/cinematicMedia.ts` |
| 图片母版 | 14 张中 12 张已有页面用途；门户 Hero 桌面/手机母版保留为候选 | `media/cinematic-atlas/image-masters/` |
| 页面媒体 | 响应式旅程明信片、章节 WebP、桌面/移动 H.264 MP4、Poster | `public/assets/generated/` |
| 加载策略 | 当前视频 `preload="auto"`；其余设备对应媒体顺序预加载 | `src/lib/mediaPreloader.ts` |
| 生产站点 | `https://travel.lsyzyz.fun` | Cloudflare Pages / `main` |

## 文档导航

### 当前维护文档

- [电影感媒体资产说明](./media-prompts/README.md)：当前上线清单、资产分层、强制规则与验收入口。
- [电影感媒体实施与维护方案](./media-prompts/implementation-plan.md)：当前网页行为、作业门禁、循环策略和维护基线。
- [图片生成提示词](./media-prompts/image-generation-prompts.md)：已完成图片批次的视觉规范，以及后续单项扩展方法。
- [Grok 首帧锁定视频提示词](./media-prompts/grok-video-prompts.md)：已上线镜头状态、image-to-video 约束与 PASS / REVISE 规则。
- [Cloudflare Pages 部署与排障](./deployment.md)：发布链路、生产验证、资源指纹缓存和已记录问题。
- [根 README](../README.md)：项目定位、开发、结构、数据和部署说明。
- [AGENTS.md](../AGENTS.md)：代码代理与贡献者执行规则。

### 历史基线

- [2026-07-09 门户设计规格](./superpowers/specs/2026-07-09-travel-blog-portal-design.md)：初始信息架构与视觉方向。此文件保留历史决策，不代表当前完整功能清单；当前实现以代码、测试和上方维护文档为准。
- `design-concepts/`：早期 Hero、旅程、地图时间线和主题归档概念图，仅作视觉参考。

## 事实来源优先级

1. 当前代码、测试和真实资源文件；
2. `src/data/` 注册表与 `media/grok-video/*/manifest.json`；
3. 本目录的当前维护文档；
4. 历史设计规格、旧盘点和概念图。

镜头是否在网页显示，以媒体注册表中的 `accepted` 状态为准。失败版本和历史版本可以留在作业目录供审计，但不得因此写成“已上线”。

## 更新规则

- 旅程、日期、路线或链接变化：同步 `journeys.ts`、测试、根 README 和本页基线。
- 镜头、Poster、章节或披露变化：同步媒体注册表、测试、媒体 README 和实施方案。
- 加载、自动播放、缓存或响应式资源变化：同步代码测试、根 README、AGENTS 和实施方案。
- 新增设计方案：新建带日期的规格文件；不要覆盖历史规格。
- 文档更新后运行 `npm test`、`npm run build` 和 `git diff --check`。
