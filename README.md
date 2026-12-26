# 行笺地图册

> A Personal Journey Atlas

一个用地图、时间线、精装行笺与银幕光影整理个人旅行记录的中文静态门户。各独立旅行站点继续在各自 Git 仓库中开发，生产构建时统一装配到 `https://travel.lsyzyz.fun/trips/<slug>/` 单一同源 Cloudflare Pages 站点中。

- 线上站点：<https://travel.lsyzyz.fun>
- GitHub：<https://github.com/DeLaNeige517/travel-portal>
- 生产分支：`main`

## 当前内容

| 旅程 | 日期 | 路线 | 同源挂载路径（短别名） |
| --- | --- | --- | --- |
| 英伦南行手绘旅行志 | 2026.06.06–06.17 | Brighton → Cotswolds → Cornwall → London | `/trips/2026-06-uk/`（`/trips/uk/`） |
| 云南腾冲疗休养旅行志 | 2026.07.14–07.19 | 芒市 → 腾冲 → 和顺 → 热海 | `/trips/2026-07-tengchong/`（`/trips/tengchong/`） |
| 2026 国庆云南山水行笺 | 2026.09.28–10.06 | 昆明 → 大理 → 丽江 | `/trips/2026-09-yunnan/`（`/trips/yunnan/`） |
| 2027 元旦广州三日行笺 | 2027.01.01–01.03 | 珠江新城 → 荔湾早茶 → 永庆坊 → 越秀 | `/trips/2027-01-guangzhou/`（`/trips/guangzhou/`） |

门户当前包含：

- **3D 弧面景深书架展台与零重排 3D 翻书剧场（Trip Theater）**：
  - 书架采用 3D 弧面景深展台（`src/motion/shelfPhysics.ts` 独立物理算法）：`ResizeObserver` 零布局读取 rAF、全封面无 3D 平面拦截点击、帧率无关指数阻尼悬停 3D 微倾/双层高光箔片扫光/内部视差/微启精装封面露出奶油书页与内扉边线/侧卷朝向迎合微转、触控板横向 `wheel` 连续阻尼滑屏与 `120ms` 停顿吸附、主卷主题色接地投影、GPU `clip-path` 滑动筛选胶囊与桌面展台/平铺双视图，以及移动端（`<= 820px`）单行搜索 + 无障碍底部弹簧筛选抽屉（焦点陷阱、`Escape` 归还焦点）；
  - 书册封面纯净无冗余大按钮；点击主卷封面（或地图明信片、首屏邮票、归档名录、`⌘K` 卷册）进入**两阶段 3D 翻书剧场**：**阶段一**以纯 GPU 零重排方式（`clip-path` + 等比 `transform`，零逐帧 `left/top/width/height` 写入，零滤镜纯矢量和纸隔页）翻开精装书册并**驻留**于对开概览扉页（`preview`，绝不自动跳转；桌面 `>= 900px` 呈现舒展的 50/50 豪华画册对开，左页双层裱框全出血全景插画板 + 联动 SVG 路线自绘与起/途/终图例，右页朱印、主副标题、主题条、完整摘要、编号停靠点、「直达行笺章节」药丸与「翻开完整行笺」主按钮，并按每卷 `theme` 亮暗自适应），落定 `+140ms` 后才静默错峰预热底层同源 `iframe`；**阶段二**由用户主动点击主按钮、章节药丸或按 `Enter` 经 `enterSubSite()` 触发 60fps 纯 GPU 3D 翻页（`samplePageTurnReveal`），带纸面扫光与底部投影无缝揭开已预热子站，并自动移交焦点与 `touch-action: auto` 保障鼠标滚轮、滚动条、触摸及 `PageDown`/`ArrowDown` 流畅滚动（卡片深链与浏览器前进/后退则直达目标章节）；浮层仅保留单一纯净的「返回地图册」胶囊，合书归架后等待 `inert` 解除精确归还焦点与滚动位置，独立直访提供 Shadow DOM 返回胶囊与 `@view-transition`；
- **全站 60fps 交互动效与多视口工艺**：顶栏 `2px` 阅读进度丝带与物理滑动导航指示器、首屏地图视差/指针交互罗盘/悬停航线邮票预览、双分面物理滑动筛选与 FLIP 重排、动态 SVG 航线绘制与行进光点信标、可寻址进度条与自适应暗房光晕的「银幕行笺」、可点击展卷的名录预览板及页脚罗盘回顶印章；全站清空静态 `will-change` 与高成本 `backdrop-filter`，完整适配桌面（`1440×900`）、iPad 竖屏（`768×1024`）、手机竖屏（`390×844` / `360×780`）与手机横屏（`844×390`）；
- **纯配置多仓库架构与同地重游支持**：采用防冲突的 `YYYY-MM-<place>` 版本化 `slug`、独立的 `destination.id` 与多主题 `themes` 模型，自动派生同地重游序号（`visitIndex`）与目的地/地区/主题/年份多维分面，同地多卷在地图上自动聚合（`buildAtlasClusters`）；
- **「银幕行笺」暗房放映室**：门户 1 幕，英国、腾冲、云南各 4 幕，共 13 条已验收影像与 3 篇「光影片章」，支持键盘切换与进度寻址；首屏默认 `preload="none"` 零视频偷跑，滚近 `#films` 后按需激活播放，进入旅程剧场时自动暂停背景视频并中止后台预加载；
- **无障碍、性能预算与自动化门禁**：严格 `>= 12px` 字号底线、响应式 WebP、桌面/移动 H.264 MP4、三层按需媒体加载策略、`React.lazy` 4 懒块按需分包（`CLS = 0`）、长缓存指纹隔离、`qa:perf` / `qa:motion` 自动化性能与动效门禁、键盘可操作控件与完整的 `prefers-reduced-motion` 即时降级。

## 技术栈

- React 19
- TypeScript 7
- Vite 8
- Vitest 4
- Cloudflare Pages（GitHub Actions + Wrangler 统一发布）

Vite 8 要求 Node.js `^20.19.0` 或 `>=22.12.0`。

## 本地开发

```bash
git clone https://github.com/DeLaNeige517/travel-portal.git
cd travel-portal
npm install
npm run dev
```

开发服务器默认绑定 `127.0.0.1`，并通过 `scripts/vite-plugin-trip-mounts.ts` 将相邻本地旅行仓库直接挂载到 `/trips/<slug>/`（修改独立旅行仓库文件后刷新即生效，支持视频 `206` Range 与实时桥接注入）。常用命令：

```bash
npm run dev            # 启动 Vite 开发服务器（含本地旅行子站实时挂载）
npm test               # 运行一次 Vitest 测试
npm run build          # tsc + vite build + 装配本地/远端旅行子站 + verify:dist 门禁
npm run build:ci       # 按锁定 40 位 Git SHA 从各独立仓库装配构建（CI 模式）
npm run assemble:trips # 仅重新装配 dist/trips/ 与 dist/_redirects
npm run verify:dist    # 校验 Cloudflare 25 MiB 限制、黑名单、桥接注入与 _headers
npm run qa:perf        # 生产构建性能与流量预算门禁（首屏 4s 流量、分包、CLS、翻书/展台帧时、按需视频）
npm run qa:motion      # 动效与 CSS 卫生门禁（零反模式、rAF 零布局写入、iframe 滚动回归、5 视口零溢出与 reduced-motion 降级）
npm run trip:new       # 交互/参数生成新旅程 YYYY-MM-<place> 配置脚手架（--help 查看参数）
npm run preview        # 本地预览统一装配后的生产构建
```

提交前至少运行：

```bash
npm test
npm run build
npm run verify:dist
npm run qa:perf
npm run qa:motion
git diff --check
```

## 项目结构

```text
travel-portal/
├── content/
│   ├── portal.config.json               # 门户品牌、总览地图、主题入口与序章影像配置
│   └── trips/
│       └── YYYY-MM-<place>/trip.config.json # 每个独立旅行站点的声明式配置
├── scripts/
│   ├── trip-config-loader.mjs           # 配置加载、全局安全黑名单与 HTML 桥接工具
│   ├── vite-plugin-trip-mounts.ts       # virtual:portal-registry 与本地 /trips/<slug>/ 挂载
│   ├── assemble-trips.mjs               # 多仓库装配、dist/_redirects 生成与 dist/ 净化
│   ├── verify-dist.mjs                  # Cloudflare Pages 限额、安全与引用完整性门禁
│   ├── qa-perf.mjs                      # 生产构建性能预算、首屏流量与帧率门禁（npm run qa:perf）
│   ├── qa-motion.mjs                    # CSS 反模式、rAF 零重排、5 视口与降级门禁（npm run qa:motion）
│   ├── scaffold-trip.mjs                # npm run trip:new 新旅程配置脚手架
│   └── assemble-trips.test.ts           # 装配与安全门禁测试
├── src/
│   ├── data/                            # tripSchema 校验器、registry、journeys/topics/cinematicMedia 视图与测试
│   ├── lib/                             # journeyFilters、atlasPanel、mediaPreloader、tripNavigation 与测试
│   ├── motion/                          # motionKit 物理弹簧、shelfPhysics 3D 弧面书架物理算法与 useTripTransition 零重排翻书状态机
│   ├── components/                      # Masthead、HeroStage、JourneyShelf、AtlasSection、CinematicSection、TopicsArchive、QuickAtlasModal、TripTheaterOverlay 等
│   ├── styles/                          # tokens、base、layout、journeys、atlas、cinema、archive、theater 分域样式
│   ├── App.tsx                          # 门户根编排
│   └── main.tsx                         # React 入口
├── public/
│   ├── __portal-bridge/                 # 独立子站桥接脚本 trip-bridge.js 与 Shadow DOM 样式 trip-bridge.css
│   ├── assets/generated/
│   │   ├── optimized/image/             # 页面使用的响应式版本化 WebP
│   │   ├── optimized/video/             # 页面使用的桌面/移动 H.264 MP4
│   │   └── cinematic-atlas/web/         # 电影海报与章节图
│   ├── _headers                         # Cloudflare Pages 缓存与同源框架安全头
│   └── 404.html                         # 静态 404 页面（关闭 SPA 误回退）
├── .github/workflows/deploy.yml         # GitHub Actions 统一构建与 Wrangler Pages 发布
├── media/                               # 媒体母版、Grok 作业与 QA 证据
├── docs/                                # 架构、部署、个人行前规划与媒体规范
└── package.json
```

`dist/`、`output/`、`node_modules/` 和媒体母版中的大文件不应提交。网页只引用 `public/` 中通过验收的衍生资源。

## 配置化接入与媒体维护

### 新增旅行站速查流程（5 步接入）

每个旅行网站始终保持在各自独立 Git 仓库中；新增下一趟旅程**无需改动任何 React 组件**，按 5 步纯配置接入并遵循 **UI/UX 与动效交互高标准规范**（推荐配合 `oil-ux` → `oil-ui-pro` → `oil-motion-effect` 及可选 `oil-art-landing` 技能协同打磨；完整 SOP、逐屏惊艳交互矩阵、同地重访决策、`cwebp` 转制参数、子站自动触发重部署与避坑清单见 [新增独立旅行站接入与发布实施方案](./docs/onboarding-new-trip.md)）：

1. **锁定命名、工艺基线与 40 位 SHA**：独立仓库确保相对路径、独立 `localStorage` 键名、单文件 `< 25 MiB`、私密文件在 `.gitignore`，并满足字号 `>= 12px`、双端零溢出与高质感交互标准；推送 `main` 并取 `git rev-parse HEAD` 完整 40 位 SHA；`slug` 采用 `YYYY-MM-<place>`（同地重游追加 `-<theme>`，复用同一 `destination.id`）。
2. **生成配置脚手架**：
   ```bash
   npm run trip:new -- --place=kyoto --start=2027-11-01 --end=2027-11-05 --region="日本" --theme="城市漫游"
   ```
   补全 `content/trips/<slug>/trip.config.json` 中的 `catalog.{summary,subtitle,themes}`、`atlas.{coordinates,stops}`、`theme.{accent,accentSoft,surface,ink,colorScheme}`、`links` 相对深链（`links[1..]` 自动生成概览右页「直达行笺章节」药丸）、可选 `disclosure`、`site.bridge` 手机偏移与独立仓库坐标。
3. **准备全出血门户衍生图**：在 `public/assets/generated/optimized/image/` 放入封面（`480w`/`768w`）与**全出血、四象限均衡**的路线明信片（`640×336`/`1200×630`，严禁左侧留白底图裁切与画面内烘焙文字）四个版本化 `-v1.webp`（升级用 `-v2.webp` 且不删除旧文件）。
4. **本地零拷贝多视口联调与逐帧验收**：将 `"enabled": true` 后运行 `npm run dev`，在桌面 `1440×900`、iPad 竖屏 `768×1024`、手机竖屏 `390×844` / `360×780` 与手机横屏 `844×390` 验收两阶段 3D 翻书（展卷驻留 50/50 舒展对开概览扉页、主动点击/章节药丸/`Enter` 60fps 3D 翻页直入子站与自然合书归架）、子站 `iframe` 滚轮/滚动条/触摸/`PageDown` 流畅滚动、无白屏过渡、弹窗 `Escape` 优先、单一返回胶囊防遮挡、焦点归还与 `prefers-reduced-motion`。
5. **通过门禁并上线**：运行 `npm test && npm run build && npm run verify:dist && npm run qa:perf && npm run qa:motion && git diff --check`（及 `oil-motion-effect` `motion_check.mjs --audit` 双端 `0 ✗`），提交合并到 `main` 由 GitHub Actions 自动装配发布。

### 新增电影媒体

只有完成技术 QA、视觉 QA 和披露检查的素材才能在对应 `trip.config.json`（或 `content/portal.config.json`）的 `cinematic` 字段中登记并设为 `accepted`。完整门禁、命名和验收规则见 [电影感媒体文档](./docs/media-prompts/README.md)。

### 加载与分包策略（三层按需媒体加载）

页面采用**三层按需媒体加载 + 组件懒分包**策略（取代早期进页全量预加载 12+ 段视频的做法），并由 `npm run qa:perf` 持续守卫首屏 4 秒流量预算（桌面 `<= 2 MB`、4× CPU 手机 `<= 1 MB`、`0` 个首屏 `.mp4`、`CLS <= 0.01`）：

1. **首屏关键路径与 `React.lazy` 分包**：首屏优先展示 Hero 与书架封面；`src/App.tsx` 通过 `React.lazy` + 预加载组件缓存对 `CinematicSection`、`TopicsArchive`、`QuickAtlasModal`、`TripTheaterOverlay` 按需分包并保持 `CLS = 0`。
2. **分层空闲图片预热（`src/lib/mediaPreloader.ts`）**：桌面端首屏空闲（`requestIdleCallback` 降级 `setTimeout`）仅预热下一屏图片（`next-screen`），移动端（`<= 640px`）延后至 `#atlas` 临近视口后触发；`below-fold` 图片推迟到 `#films` 临近视口时预热（遵循 `saveData` 网络守卫）。
3. **银幕视频按需激活与邻片轻量预热**：`#films` 的 `<video>` 默认 `preload="none"`（未临近时不提前拉取 poster），仅当 `#films` 进入 `IntersectionObserver`（`rootMargin: '100% 0px'`）后将当前选中视频切为 `preload="auto"` 并播放；切换镜头/分组时，在非 `saveData` 且非 `2g`/`3g` 网络下仅对同组相邻 1–2 条视频做 `preload="metadata"` 轻量预热。
4. **剧场带宽隔离与子站文档预热**：旅程剧场打开期间（`isTheaterOpen === true`）通过 `AbortController` 立即中止后台预加载，合书后恢复，绝不与独立旅行子站争抢带宽；卡片悬停/聚焦时会按网络条件轻量预热目标 `/trips/<slug>/` 文档。

更改该策略时需同步更新 `src/lib/mediaPreloader.test.ts`、`scripts/qa-perf.mjs`、本文档、`docs/README.md`、`AGENTS.md` 与媒体实施文档。

## 文档

- [文档索引](./docs/README.md)
- [新增独立旅行站接入与发布实施方案（SOP 与避坑清单）](./docs/onboarding-new-trip.md)
- [统一门户与多仓库旅行站点架构规范](./docs/architecture-unified-portal.md)
- [Cloudflare Pages 统一部署与排障](./docs/deployment.md)
- [当前媒体实施与维护方案](./docs/media-prompts/implementation-plan.md)
- [图片生成提示词](./docs/media-prompts/image-generation-prompts.md)
- [Grok 首帧锁定视频提示词](./docs/media-prompts/grok-video-prompts.md)
- [初始门户设计规格（历史基线）](./docs/superpowers/specs/2026-07-09-travel-blog-portal-design.md)
- [贡献与代理指南](./AGENTS.md)

## 部署

主发布链路为 `.github/workflows/deploy.yml`（支持 `push`、`pull_request` 预览、`workflow_dispatch` 与子站 `repository_dispatch`）：

- 在 GitHub 仓库配置三个 Secrets：`TRIPS_GITHUB_TOKEN`（只读 `Contents: Read`，覆盖私有旅行仓库）、`CLOUDFLARE_API_TOKEN`（`Cloudflare Pages: Edit`）、`CLOUDFLARE_ACCOUNT_ID`（可用 `gh secret set` 配置）；
- CI 自动运行 `npm test` 与 `npm run build:ci`（按锁定 40 位 SHA 浅克隆各独立旅行仓库、注入同源桥接并执行 `verify:dist` 门禁），随后用 Wrangler 发布至单一 Cloudflare Pages 站点 <https://travel.lsyzyz.fun>；
- 同时兼容 Cloudflare Pages 原生 Git 构建（设置 `TRIPS_GITHUB_TOKEN` 环境变量，构建命令 `npm run build:ci`）。

`public/_headers` 仅为带指纹的 `/assets/app/*` 与版本化 `/assets/generated/optimized/*` 设置一年不可变缓存，HTML 与桥接脚本始终 `must-revalidate`。详细配置、生产验证命令与排障见 [Cloudflare Pages 统一部署与排障](./docs/deployment.md)。

## 内容与版权

旅行日期和路线应以原始记录为准。生成式图片与视频只表达气氛，不作为地点、天气、酒店、交通或行程事实的证据。

本项目为个人旅行记录与作品展示站点。站内文字、图片和旅行资料未经许可请勿转载或用于商业用途。
