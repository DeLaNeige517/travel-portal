# 仓库指南

## 项目定位

本项目是基于 React 19、TypeScript 7 和 Vite 8 的中文静态旅行门户，生产站点为 `https://travel.lsyzyz.fun`。门户汇总旅程、地图、主题与电影感媒体；所有独立旅行站点（现有四座站点及未来所有新旅程）均保持各自独立 Git 仓库，并在生产构建时统一装配到同源路径 `/trips/<slug>/` 下发布至单一 Cloudflare Pages 项目。

所有实现和文档必须以当前仓库为准。不要根据旧设计稿或历史媒体清单推断当前状态。

## 项目结构与事实来源

- `content/portal.config.json`：门户品牌、总览地图、主题入口、预设筛选与序章影像配置。
- `content/trips/YYYY-MM-<place>/trip.config.json`：每趟旅程的唯一声明式配置源（目的地、目录信息、主题色、响应式媒体、地图坐标、深链、可选电影媒体与独立仓库部署坐标）。
- `src/data/tripSchema.ts`：配置类型定义、零依赖运行时校验器与客户端清洗逻辑（剥离本地路径、Git 坐标、排除规则与脱敏配置）。
- `src/data/registry.ts`：由 `virtual:portal-registry` 注入的浏览器安全注册表（派生 `visitIndex`、多维 `portalFacets`、统计遥测与别名查找）。
- `src/data/journeys.ts`、`src/data/topics.ts`、`src/data/cinematicMedia.ts`：基于 `registry.ts` 的兼容与领域数据视图。
- `src/lib/journeyFilters.ts`：分面筛选（目的地/地区/主题/年份）、搜索与排序逻辑。
- `src/lib/atlasPanel.ts`：地图面板状态、SVG 二次贝塞尔航线、防重叠标注与同地重游聚合计算。
- `src/lib/tripNavigation.ts`：同源路由拼接、桥接消息协议校验、悬停预热与历史状态管理。
- `src/lib/mediaPreloader.ts`：三层按需媒体预加载队列（`next-screen` / `below-fold` 分层空闲图片预热、同组相邻 1–2 条视频 `preload="metadata"` 轻量预热、`saveData`/`2g`/`3g` 网络守卫与 `AbortController` 剧场中止逻辑）。
- `src/motion/motionKit.ts`、`src/motion/shelfPhysics.ts`、`src/motion/useTripTransition.ts`：物理弹簧工具、3D 弧面景深书架物理算法（橡胶阻尼/速度吸附/景深与悬停微倾采样）与两阶段零重排纯 GPU 3D 翻书剧场状态机（阶段一展卷驻留对开概览扉页并静默错峰预热 `iframe`，阶段二经 `enterSubSite()` / `samplePageTurnReveal` 主动触发 60fps 3D 翻页直入子站，合书等待 `inert` 解除后精确归还焦点）。
- `src/App.tsx` 与 `src/components/*`：模块化页面组件（`App.tsx` 通过 `React.lazy` + 预加载缓存对 `CinematicSection`、`TopicsArchive`、`QuickAtlasModal`、`TripTheaterOverlay` 按需分包并保持 `CLS = 0`；含 `Masthead`、`HeroStage`、`JourneyShelf`、`JourneyFolioCard`、`AtlasSection`、`Footer`、`Icons`）。
- `src/styles/*` 与 `src/styles.css`：分域样式系统、多视口适配与动效降级。
- `public/__portal-bridge/trip-bridge.js` & `trip-bridge.css`：注入各独立旅行站点的同源桥接脚本与 Shadow DOM 返回胶囊样式。
- `public/_headers`、`public/404.html`：Cloudflare Pages 缓存头、同源框架安全策略与静态 404 页面。
- `public/assets/generated/optimized/`：生产页面使用的版本化图片和视频。
- `public/assets/generated/cinematic-atlas/web/`：电影 Poster 与章节图。
- `scripts/`：配置加载与黑名单（`trip-config-loader.mjs`）、本地挂载 Vite 插件（`vite-plugin-trip-mounts.ts`）、多仓库装配与净化（`assemble-trips.mjs`）、发布前门禁（`verify-dist.mjs`）、生产性能预算门禁（`qa-perf.mjs`）、动效与 CSS 卫生门禁（`qa-motion.mjs`）及新旅程脚手架（`scaffold-trip.mjs`）。
- `.github/workflows/deploy.yml`：GitHub Actions 统一构建与 Wrangler 发布工作流。
- `media/grok-video/`：首帧、原片、清单与 QA 作业；其中大体积二进制通常被忽略。
- `docs/onboarding-new-trip.md`、`docs/architecture-unified-portal.md`、`docs/deployment.md`、`docs/media-prompts/`：当前新旅程接入 SOP、架构、部署与媒体维护规范。
- `docs/superpowers/specs/`：历史设计基线，不是当前实现清单。
- `dist/`、`output/`：自动生成的构建与缓存产物，不得提交。

发生冲突时，当前代码与测试优先于说明文档；镜头是否上线以配置与 `src/data/cinematicMedia.ts` 的 `accepted` 注册状态为准，生产过程与失败记录以对应 `manifest.json` 和 QA 报告为准。

## 构建、测试与开发命令

Vite 8 要求 Node.js `^20.19.0` 或 `>=22.12.0`。

- `npm install`：根据 `package-lock.json` 安装依赖。
- `npm run dev`：在 `127.0.0.1` 启动开发服务器，并实时挂载本地相邻旅行仓库至 `/trips/<slug>/`。
- `npm test`：运行一次 Vitest 测试套件。
- `npm run build`：执行 `tsc -b`、`vite build`（输出应用包至 `dist/assets/app/`）、`assemble-trips --source=auto`（装配四座旅行子站、生成 `dist/_redirects` 并净化 `dist/`）与 `verify:dist`。
- `npm run build:ci`：同上，但强制 `--source=git` 按锁定的 40 位 SHA 从远端仓库浅克隆装配。
- `npm run assemble:trips`：重新装配 `dist/trips/` 与 `dist/_redirects`。
- `npm run verify:dist`：执行 Cloudflare Pages 限额、安全黑名单、桥接注入与引用完整性校验。
- `npm run qa:perf`：基于生产构建 `dist/` 运行性能与流量预算门禁（`scripts/qa-perf.mjs`），在桌面与 4× CPU 降速手机校验首屏 4s 流量（桌面 `<= 2 MB`、手机 `<= 1 MB`、`0` 首屏 `.mp4`）、4 懒块分包、`CLS <= 0.01`、阶段一翻书驻留概览与阶段二 3D 翻页/展台帧时间（`<= 50 ms`、`LT = 0`）、错峰 `iframe` 预热挂载、按需视频激活与零报错。
- `npm run qa:motion`：运行动效与 CSS 卫生门禁（`scripts/qa-motion.mjs`），校验 `0` 处 `transition: all` / 裸 `ease` / 静态 `will-change` / 禁用 `backdrop-filter` / `opacity: 0` 滚屏陷阱、rAF 零布局写入、两阶段概览驻留与单一返回胶囊、同源 `iframe` 滚轮/CDP/键盘滚动与焦点内 `Escape` 回归、全视口（`1440×900`、`768×1024`、`390×844`、`360×780`、`844×390`）`0px` 溢出与 `>= 12px` 字号及 `prefers-reduced-motion: reduce` 即时降级。
- `npm run trip:new -- --help`：创建符合 `YYYY-MM-<place>` 规范的新旅程配置脚手架。
- `npm run preview`：本地预览统一装配后的生产构建。

提交前运行 `npm test`、`npm run build`、`npm run verify:dist` 和 `git diff --check`。视觉、交互、动效或媒体加载变更还须运行 `npm run qa:perf` 与 `npm run qa:motion`，并检查桌面（`1440×900`）、iPad 竖屏（`768×1024`）、手机竖屏（`390×844` / `360×780`）、手机横屏（`844×390`）、键盘操作和减少动态效果模式。

## 编码、多仓库与数据约定

使用严格类型的 TypeScript 和 React 函数组件。延续现有风格：两个空格缩进、单引号、分号，并在适当位置保留尾随逗号。组件和导出类型使用 `PascalCase`，函数与变量使用 `camelCase`，工具模块使用含义明确的小写文件名。

- 内容数据与渲染逻辑彻底分离，禁止把具体旅程 ID、坐标、标题换行、主题列表或外链硬编码进组件。
- **独立仓库原则**：每个旅行站点始终保留独立 Git 仓库，接入时只新增 `content/trips/<slug>/trip.config.json` 与门户衍生图；`site.git.ref` 必须锁定完整 40 位 commit SHA（或分支/标签），禁止 7–39 位短 SHA。
- **同地重游命名原则**：目录名与 `slug` 统一使用 `YYYY-MM-<place>`（必要时 `YYYY-MM-<place>-<theme>`），严禁使用裸地名作为新旅程 `slug`；用 `destination.id` 标识目的地，用 `themes` 与 `editionLabel` 区分不同卷册。
- 日期排序字段统一使用 ISO `YYYY-MM-DD`；展示文案不得替代排序字段。
- 响应式图片应提供 `srcSet`、`sizes`、固有宽高和可追踪的版本名。
- 客户端包体中严禁泄露 `/Users/` 本地路径、Git 私仓凭据或构建期字段；所有私有覆盖文件（如 `trip-local.js`、`.env*`、`.gitignore`、`.DS_Store`、`exports/`、`output/`）由不可覆盖的全局黑名单拦截。
- 交互控件必须保留语义、可见焦点、`aria-*` 状态和键盘可用性（含背景 `inert` 与焦点恢复）。
- 尊重 `prefers-reduced-motion`，不要让新增动效绕过现有降级逻辑。

仓库未配置独立格式化或 lint 脚本，修改时应遵循相邻代码风格。

## 新增旅行站标准执行流程（Agent SOP）

接入任何新的独立旅行网站（或升级现有旅行站与门户交互）时，代理必须严格按以下 6 步执行，禁止自造命名规则、敷衍静态页面或跳过门禁（完整规范与逐屏交互矩阵见 `docs/onboarding-new-trip.md`）：

1. **命名与同地重访对齐**：确定 `YYYY-MM-<place>`（同地不同主题用 `YYYY-MM-<place>-<theme>`）作为目录名与 `slug`；若为同地重游，复用既有 `destination.id`，通过 `themes[]` 与 `editionLabel` 区分卷册（无需手动错开坐标，地图由 `buildAtlasClusters()` 自动聚合）。
2. **核查独立旅行仓库与产品工艺标准**：确认子站独立保留在自己的 Git 仓库中、使用相对路径（或明确配置 `site.build` + `rewriteBasePaths`）、`localStorage` 键名不冲突、私密覆盖文件（`trip-local.js`、`.env*`、`exports/` 等）在 `.gitignore` 中、所有部署文件 `< 25 MiB`、在同源 `iframe` 中允许平滑滚轮/滚动条/触摸/键盘滚动（根节点不长期锁定 `overflow: hidden`）、已满足 `docs/onboarding-new-trip.md` 的 UI/UX 与动效高标准（字号 `>= 12px`、对比度 `>= 4.5:1`、双端 `0px` 溢出、逐屏克制高质感交互、零廉价动效反模式），并记录 `git rev-parse HEAD` **完整 40 位 commit SHA**（严禁 7–39 位短 SHA）。
3. **运行脚手架并补全配置**：执行 `npm run trip:new -- ...` 生成 `content/trips/<slug>/trip.config.json`，补全 ISO `startDate`/`endDate`、让对开概览扉页出彩的 `catalog.{summary(25-55字),subtitle,themes}` 与 `atlas.stops`(3–6 站)、`theme.{accent,accentSoft,surface,ink,colorScheme}`（`surface` 匹配子站首屏底色防白屏，亮/暗对比度 `>= 4.5:1`）、`atlas` 坐标、`links` 相对深链（`links[1..]` 自动生成概览右页「直达行笺章节」药丸）、可选 `disclosure`（留空则不渲染）及防遮挡 `site.bridge.{returnPillPosition,mobileOffsetBottom,mobileOffsetTop}`（单一「返回地图册」胶囊，严禁新增未标注外链图标）。
4. **准备版本化全出血响应式 WebP**：在 `public/assets/generated/optimized/image/` 新增 4 张 `-v1.webp`（升级用 `-v2.webp` 且严禁删除或修改既有 `public/` 资产）：封面 `480w`/`768w` 与路线明信片 `640×336`/`1200×630`；`media.routePreview` 同时承载对开概览左页画板与地图明信片，**必须全出血、四象限视觉均衡，严禁左侧留白/淡出文字底图裁切**，画面内严禁烘焙文字或免责声明。
5. **同步测试与文档**：若既有测试对旅程列表/数量有断言，同步更新 `src/data/*.test.ts` 与 `src/lib/journeyFilters.test.ts`，并更新 `README.md` 与 `docs/README.md`（保留 `docs/README.md` 中的个人行前规划条目）。
6. **强制构建与多视口逐帧浏览器验收**：运行 `npm test && npm run build && npm run verify:dist && npm run qa:perf && npm run qa:motion && git diff --check`（视觉/动效大改并跑 `oil-motion-effect` `motion_check.mjs --audit` 双端 `0 ✗`），并在桌面 `1440×900`、iPad 竖屏 `768×1024`、手机竖屏 `390×844` / `360×780` 与手机横屏 `844×390`（若含双主题则亮暗全测）实测两阶段零重排 3D 翻书（展卷驻留 50/50 舒展对开概览扉页、主动点击/章节药丸/`Enter` 60fps 3D 翻页直入子站与自然合书归架，含中段帧截图复核）、进入子站后滚轮/滚动条/触摸/`PageDown` 流畅滚动、地址栏同步、独立直访 Shadow DOM 胶囊、子站弹窗 `Escape` 优先（若有新弹窗类名同步更新 `public/__portal-bridge/trip-bridge.js`）、单一胶囊防遮挡、键盘焦点恢复及 `prefers-reduced-motion: reduce`。

## UI/UX 与动效交互红线

所有门户迭代与新接入独立旅行站均须遵守（细则见 `docs/onboarding-new-trip.md`）：

- **优先复用 Oil 设计技能工作流**：新建或升级旅行站与门户 UI/动效时，按需依次调用 **`oil-ux`**（梳理任务路径与异常兜底）、**`oil-ui-pro`**（探索方向、沉淀 `DESIGN.md`、打磨多视口排版与截图盲审）、**`oil-motion-effect`**（连续物理曲线、消除廉价默认动效、跑 `motion_check.mjs --audit` 双端 `0 ✗` 并逐帧验收手感），需要高艺术感首屏视觉稿与前景遮挡方案时可配合 **`oil-art-landing`**。
- **字号、画幅纯净与全出血配图**：全站可见文字严格 `>= 12px`，对比度 `>= 4.5:1`，全视口（含 `1440×900`、`768×1024`、`390×844`、`360×780`、`844×390`）`0px` 横向溢出；严禁在精装书册或主视觉插画上堆砌遮挡主体的巨型按钮或冗余标签；`media.routePreview` 全景图必须全出血、四象限视觉均衡，严禁单侧留白/淡出文字底图裁切。
- **连续自然、60fps、可中断与子站滚动兼容**：共享元素转场与微交互须遵循连续一体化物理曲线（两阶段零重排纯 GPU 翻书：阶段一 `clip-path` + 等比 `transform` 展卷驻留 50/50 舒展对开概览扉页并静默预热同源 `iframe`，零逐帧 `left/top/width/height` 写入，零滤镜纯矢量和纸隔页；阶段二经 `enterSubSite()` / `samplePageTurnReveal` 主动触发 60fps 3D 翻页揭开子站并移交焦点与 `touch-action: auto` 保障滚轮/滚动条/触摸/键盘流畅滚动；合书与弹层关闭等待 `inert` 解除后精确归还焦点），rAF 循环内严禁同步读取布局几何（改用 `ResizeObserver` 缓存），仅操作 `transform`/`opacity`/`clip-path`/SVG `stroke-dashoffset`，`preserve-3d` 外层槽位保持 `pointer-events: none` 防止 Z 平面拦截点击，支持中段取消与快速切换不锁死。
- **零廉价反模式**：严禁整块 `opacity: 0` 滚屏隐藏陷阱、`transition: all`、原生 bare `ease`、静态 `will-change`（仅允许活跃动画态挂载）、高成本 `backdrop-filter`（内容区与移动端顶栏禁用）、悬停触发布局回流、`background-attachment: fixed` 暗区伪影及无状态意义的永久呼吸/跳动循环。
- **逐屏打磨惊艳交互**：Hero、导航进度、地图航线、3D 弧面书架展台/移动端无障碍底部筛选抽屉、图集灯箱/视频、美食清单与页脚均需主动设计贴合题材的细腻互动，并完整支持键盘导航、焦点恢复与 `prefers-reduced-motion: reduce` 即时降级。

## 测试规范

Vitest 使用 Node 环境。测试文件命名为 `*.test.ts`，并与被测模块放在一起。

- 配置校验、同地重游序号、分面与清洗防泄露：更新 `src/data/tripSchema.test.ts` 与 `src/data/journeys.test.ts`。
- 旅程分面筛选、搜索、排序或日期行为：更新 `src/lib/journeyFilters.test.ts`。
- 地图状态、SVG 航线与同地聚合：更新 `src/lib/atlasPanel.test.ts`。
- 路由解析、桥接消息严格校验与历史状态：更新 `src/lib/tripNavigation.test.ts`。
- 媒体状态、路径、分组或披露：更新 `src/data/cinematicMedia.test.ts`。
- 三层按需媒体预加载、设备变体、网络守卫或 `AbortController` 取消：更新 `src/lib/mediaPreloader.test.ts`。
- 物理弹簧、3D 书架物理算法与转场取消守卫：更新 `src/motion/motionKit.test.ts` 与 `src/motion/shelfPhysics.test.ts`。
- 多仓库装配、安全黑名单、符号链接逃逸、幂等 `_redirects` 与 `verifyDist`：更新 `scripts/assemble-trips.test.ts`。
- 生产性能预算与动效/CSS 卫生回归：运行 `npm run qa:perf` 与 `npm run qa:motion`。

行为变更必须附带回归测试。资源变更还要检查注册表引用的每个文件真实存在。

## 媒体、缓存与性能约束

网页只引用 `public/` 中通过验收的衍生资源，不直接引用 `media/` 母版或 Grok 原片；也不得随意删除或修改既有 `public/` 静态源文件（`dist/` 冗余净化由 `assemble-trips.mjs` 在构建产物中完成）。

- 新镜头必须经过首帧批准、技术 QA、正常速度视觉 QA、披露检查和页面验证，才能标为 `accepted`。
- 生成式画面内不得包含事实文字、日期、地名、路线、Logo 或免责声明；这些信息由 HTML/CSS 提供。
- `disclosure` 为可选字段（可为空字符串或省略），禁止在页面或配置中出现「旅前想象 · 生成式影像 · 非实拍记录」。
- 页面采用**三层按需媒体加载与 `React.lazy` 懒分包策略**（`CinematicSection`、`TopicsArchive`、`QuickAtlasModal`、`TripTheaterOverlay` 独立分包并保持 `CLS = 0`）：首屏优先展示 Hero 与书架封面；桌面端首屏空闲（`requestIdleCallback` 降级 `setTimeout`）仅预热下一屏图片（`next-screen`），移动端（`<= 640px`）延后至 `#atlas` 临近视口后触发；`#films` 银幕 `<video>` 默认 `preload="none"`（未临近时不提前拉取 poster），仅当 `#films` 进入 `IntersectionObserver`（`rootMargin: '100% 0px'`）后将当前选中视频切为 `preload="auto"` 并播放，同时预热 `below-fold` 图片；切换镜头/分组时，在非 `saveData` 且非 `2g`/`3g` 网络下仅对同组相邻 1–2 条视频做 `preload="metadata"` 轻量预热；剧场翻书打开期间（`isTheaterOpen === true`）通过 `AbortController` 立即中止后台预加载并在合书后恢复，绝不与独立旅行子站抢带宽。修改加载策略时必须同步代码、测试、`scripts/qa-perf.mjs`、`README.md`、`docs/README.md`、本文件与媒体实施文档。
- `public/_headers` 仅对 `/assets/app/*` 与 `/assets/generated/optimized/*` 设置一年不可变缓存，且所有 `/trips/:slug/*` 规则必须使用命名占位符 `:slug`（禁止中间通配符 `/trips/*/`），HTML 与 `/__portal-bridge/*` 始终 `must-revalidate`，`/trips/:slug/*` 必须保留 `X-Frame-Options: SAMEORIGIN` 与 `Content-Security-Policy: frame-ancestors 'self'`。
- 保留 `public/404.html` 以关闭 Cloudflare Pages 对缺失路径的 SPA fallback。
- 不要把未验收版本、失败版本、原始 4K 图片、原始视频或联系表复制到 `public/`，且 `dist/` 中任何单文件不得超过 Cloudflare Pages 25 MiB 上限。

具体流程见 `docs/architecture-unified-portal.md`、`docs/deployment.md`、`docs/media-prompts/README.md` 与 `docs/media-prompts/implementation-plan.md`。

## 文档维护

新增功能或调整行为时同步更新：

1. 根 `README.md` 中的用户与维护者说明；
2. `docs/README.md` 中的导航和当前基线；
3. 对应领域文档（架构、部署或媒体规范）；
4. 本文件中的代理约束（若工作方式发生变化）。

历史设计规格应保留原始决策，并在顶部标明其历史状态；不要把旧规格静默改写成当前实现。

## 提交与拉取请求

提交历史采用 Conventional Commits，例如 `feat:`、`fix:`、`perf:`、`test:` 和 `docs:`。提交信息应简短、使用祈使语气并只覆盖一个清晰主题。

拉取请求应包含变更摘要与验证命令。视觉调整提供前后截图；新增生成式资源说明来源、状态、披露和 QA；新增独立旅行站点说明仓库地址、锁定 SHA 与 `verify:dist` 结果。不要混入无关重构，也不要提交 `node_modules/`、`dist/`、`output/`、Playwright 会话或临时产物。

## 内容与安全

旅程日期必须可追溯到原始记录。禁止提交密钥、令牌、个人凭据、本地覆盖文件（如 `trip-local.js`）或包含敏感信息的日志。生成式媒体只能表达气氛，不能替代真实行程、地点或交通证据。
