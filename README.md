# 行笺地图册

> A Personal Journey Atlas

一个用地图、时间线、旅行册封面和生成式影像整理个人旅行记录的中文静态门户。首页负责汇总路线与主题，完整行程仍保留在各自独立站点中。

- 线上站点：<https://travel.lsyzyz.fun>
- GitHub：<https://github.com/DeLaNeige517/travel-portal>
- 生产分支：`main`

## 当前内容

| 旅程 | 日期 | 路线 | 完整站点 |
| --- | --- | --- | --- |
| 英伦南行手绘旅行志 | 2026.06.06–06.17 | Brighton → Cotswolds → Cornwall → London | [uk.travel.lsyzyz.fun](https://uk.travel.lsyzyz.fun) |
| 云南腾冲疗休养旅行志 | 2026.07.14–07.19 | 芒市 → 腾冲 → 和顺 → 热海 | [tengchong.travel.lsyzyz.fun](https://tengchong.travel.lsyzyz.fun) |
| 2026 国庆云南山水行笺 | 2026.09.28–10.06 | 昆明 → 大理 → 丽江 | [yunnan.travel.lsyzyz.fun](https://yunnan.travel.lsyzyz.fun) |

门户当前包含：

- 可筛选、搜索的旅程书架，以及地图与日期时间线；
- 地图时间线支持总览地图与旅程画面切换：点击时间线或地图标记后，左侧主画面以动效展示对应的响应式「旅程明信片」，并保留真实 HTML 披露；
- 手绘地图、美食、山水、城市、清单和复盘等主题入口；
- 「银幕行笺」播放器：门户 1 幕，英国、腾冲、云南各 4 幕，共 13 条已验收影像；
- 三条路线的「光影片章」，并对氛围意象、旅前想象和生成式影像作可见披露；
- 响应式图片、桌面/移动视频衍生版、长缓存和顺序预加载；
- 键盘可操作控件与 `prefers-reduced-motion` 动效降级。

## 技术栈

- React 19
- TypeScript 7
- Vite 8
- Vitest 4
- Cloudflare Pages

Vite 8 要求 Node.js `^20.19.0` 或 `>=22.12.0`。

## 本地开发

```bash
git clone https://github.com/DeLaNeige517/travel-portal.git
cd travel-portal
npm install
npm run dev
```

开发服务器默认绑定 `127.0.0.1`。常用命令：

```bash
npm run dev      # 启动 Vite 开发服务器
npm test         # 运行一次 Vitest 测试
npm run build    # TypeScript 检查并生成 dist/
npm run preview  # 预览生产构建
```

提交前至少运行：

```bash
npm test
npm run build
git diff --check
```

## 项目结构

```text
travel-portal/
├── src/
│   ├── data/                    # 旅程、主题、电影媒体注册表及测试
│   ├── lib/                     # 筛选、排序、媒体预加载逻辑及测试
│   ├── App.tsx                  # 页面结构与交互
│   ├── main.tsx                 # React 入口
│   └── styles.css               # 全局样式、响应式布局与动效
├── public/
│   ├── assets/generated/
│   │   ├── optimized/image/     # 页面使用的响应式 WebP
│   │   ├── optimized/video/     # 页面使用的桌面/移动 H.264 MP4
│   │   └── cinematic-atlas/web/ # 电影海报与章节图
│   └── _headers                 # Cloudflare Pages 静态资源缓存头
├── media/                       # 媒体母版、Grok 作业与 QA 证据
├── docs/                        # 文档索引、设计规格与媒体规范
├── index.html
└── package.json
```

`dist/`、`node_modules/` 和媒体母版中的大文件不应提交。网页只引用 `public/` 中通过验收的衍生资源。

## 数据与媒体维护

### 新增或修改旅程

以 `src/data/journeys.ts` 为唯一旅程数据源，不要在组件中硬编码。每条旅程至少需要：

- 唯一 `id`、准确的 ISO `startDate` / `endDate` 与展示日期；
- 地点、路线、地区、主题、标签、摘要与封面衍生图；
- 可追溯的日期来源；
- 完整站点和专题深链。

筛选与排序行为位于 `src/lib/journeyFilters.ts`，行为变更需同步测试。

### 新增电影媒体

只有完成技术 QA、视觉 QA 和披露检查的素材才能登记到 `src/data/cinematicMedia.ts` 并设为 `accepted`。一个镜头需要同时提供：

- 桌面与移动 H.264 视频；
- 与首帧一致的 Poster；
- 分组、镜头编号、文案与生成式媒体披露；
- `media/grok-video/<job-id>/` 中的作业清单和 QA 证据。

完整门禁、命名和验收规则见 [电影感媒体文档](./docs/media-prompts/README.md)。

### 加载策略

当前播放器对选中视频使用 `preload="auto"`。应用挂载后，`src/lib/mediaPreloader.ts` 会按设备选择桌面或移动衍生版，并依次预加载旅程封面与明信片、其余已验收视频、Poster、章节图和主题图。更改该策略时需同步更新测试、性能说明和本文档。

## 文档

- [文档索引](./docs/README.md)
- [当前媒体实施与维护方案](./docs/media-prompts/implementation-plan.md)
- [图片生成提示词](./docs/media-prompts/image-generation-prompts.md)
- [Grok 首帧锁定视频提示词](./docs/media-prompts/grok-video-prompts.md)
- [初始门户设计规格（历史基线）](./docs/superpowers/specs/2026-07-09-travel-blog-portal-design.md)
- [贡献与代理指南](./AGENTS.md)

## 部署

`npm run build` 生成 `dist/`。项目通过 Cloudflare Pages 从 `main` 构建发布，生产站点为 <https://travel.lsyzyz.fun>。`public/_headers` 为带版本号的优化资源设置一年不可变缓存；替换资源时必须使用新文件名，不能覆盖旧 URL 后继续沿用同一版本号。

详细的提交后检查、资源 MIME 验证和旧 HTML/JS 指纹缓存排障见[部署与排障文档](./docs/deployment.md)。

## 内容与版权

旅行日期和路线应以原始记录为准。生成式图片与视频只表达气氛，不作为地点、天气、酒店、交通或行程事实的证据；云南国庆旅程在发生前必须保留“旅前想象 · 生成式影像 · 非实拍记录”披露。

本项目为个人旅行记录与作品展示站点。站内文字、图片和旅行资料未经许可请勿转载或用于商业用途。
