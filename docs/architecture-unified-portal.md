# 统一门户与多仓库旅行站点架构规范

更新日期：2026-12-25

本文档说明 `travel-portal` 的配置驱动注册表、多仓库独立开发、统一 Cloudflare Pages 同源构建，以及门户与独立旅行站点之间的交互桥接协议。当前实现以代码与测试为准。

---

## 1. 核心架构原则

1. **独立仓库开发，单一同源部署**：每一个旅行站点（现有四座站点及未来所有新旅程）都保持各自独立的 Git 仓库与技术栈（纯静态 HTML/CSS/JS、GSAP、Vite/React/Astro 等皆可），生产构建时统一装配到 `https://travel.lsyzyz.fun/trips/<slug>/` 同一域名下。
2. **纯配置接入，组件零硬编码**：新增旅程只需添加一份 `content/trips/<slug>/trip.config.json` 与经验收的封面/路线图衍生资源，无需修改任何 React 组件，也无需改动旅行站点仓库本身。
3. **同地重游与多主题一等公民**：采用 `YYYY-MM-<place>`（或 `YYYY-MM-<place>-<theme>`）作为目录与 URL 的版本化 `slug`，将「目的地身份（`destination.id`）」「旅程卷册（`slug` + 日期 + `editionLabel`）」与「多主题（`themes`）」彻底解耦，确保未来多次前往同一城市、不同季节/主题时永不冲突。
4. **公私边界严格隔离**：构建期字段（本地相对路径、Git 仓库坐标、排除规则、脱敏替换、日期证据）只在 Node/Vite 侧使用，经 `virtual:portal-registry` 清洗后再下发给浏览器，客户端包体中不包含任何 `/Users/` 本地路径或私仓地址。

---

## 2. 目录与 URL 规范

```text
content/
├── portal.config.json                  # 门户品牌、总览地图、主题入口、预设筛选与序章视频 P01
└── trips/
    ├── 2026-06-uk/trip.config.json     # -> /trips/2026-06-uk/        (alias: /trips/uk/)
    ├── 2026-07-tengchong/trip.config.json -> /trips/2026-07-tengchong/ (alias: /trips/tengchong/)
    ├── 2026-09-yunnan/trip.config.json -> /trips/2026-09-yunnan/    (alias: /trips/yunnan/)
    └── 2027-01-guangzhou/trip.config.json -> /trips/2027-01-guangzhou/ (alias: /trips/guangzhou/)
```

- **规范挂载路径**：所有托管子站均以尾部斜杠 `/trips/<slug>/` 发布，确保子站内的相对路径资源（`assets/...`、`styles/...`、`scripts/...`、`media/...`、`food-maps.html`）在无侵入前提下稳定解析。
- **短别名兼容**：可在 `trip.config.json` 声明 `legacySlugAliases`（例如 `["uk"]`）。开发/预览中间件提供 `302` 跳转；生产装配自动生成 `dist/_redirects`（`301` 边缘重定向）。
- **无 SPA 误回退**：`public/404.html` 随构建输出到 `dist/404.html`，在 Cloudflare Pages 上关闭根 `index.html` 的 SPA fallback，避免缺失的 `/trips/*` 路径或旧 JS 指纹误返回 `text/html`。

---

## 3. 配置模型与运行时校验

核心类型与零依赖运行时校验器位于 `src/data/tripSchema.ts`，对外数据入口为 `src/data/registry.ts`（底层由 Vite 插件注入 `virtual:portal-registry`）。

### 3.1 `trip.config.json` 关键字段

| 字段分组 | 说明与约束 |
| --- | --- |
| `slug` / `legacySlugAliases` | 必须匹配 `^\d{4}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$` 且与目录名一致；所有 `slug` 与 `legacySlugAliases` 全局唯一。 |
| `destination` | `{ id, name, region, country? }`，独立标识目的地；要求 `catalog.region === destination.region`。 |
| `catalog` | 标题、副题、`coverDisplayLines`、`editionLabel`（卷册篇名）、ISO `startDate`/`endDate`（校验有效日历且 `endDate >= startDate`）、`theme`（主主题）、`themes`（多主题列表，概览页渲染为主题条）、`tags`、`places`、路线与 `summary`（25–55 字凝练导读，呈现于对开概览右页）。 |
| `disclosure`（可选） | `level`（`documentary` / `retelling` / `atmosphere` / `pre-trip-concept`）、可选 `routePreviewText`（允许空字符串）、可选 `badgeText` 与 `isPreTrip`；留空时界面不渲染披露文案。 |
| `theme` | `{ accent, accentSoft, surface, ink, colorScheme: 'light' \| 'dark', badgeTone? }`，驱动封面书脊、对开概览扉页配色（亮/暗对比度均须 `>= 4.5:1`）、转场底色（匹配子站首屏防白屏闪烁）及自适应返回胶囊。 |
| `media` | `cover` 与 `routePreview` 响应式版本化 WebP 资产（`src`、`srcSet`、`width`、`height`、`alt`），路径必须指向 `/assets/` 且文件真实存在；`routePreview`（`1200×630` + `640×336`）同时用于对开概览左页双层裱框画板与总览地图明信片，**必须全出血、四象限视觉均衡，严禁单侧留白/淡出文字底图裁切与画面内烘焙文字**（更新画面须递增 `-v2.webp`，不删除既有 `public/` 资产）。 |
| `atlas` | `{ label, timelineTitle, coordinates: { x, y, lat?, lng? }, labelAlign?: 'nw'\|'ne'\|'sw'\|'se', heroPin?: { x, y }, stops }`，所有百分比坐标校验在 `0..100` 之间；`stops`（推荐 3–6 站）同时驱动概览左页 SVG 路线自绘/起途终图例与右页联动停靠点药丸。 |
| `links` | 仅填相对路径（`""`、`"#maps"`、`"food-maps.html"` 等），注册表自动拼接为 `/trips/<slug>/<path>`；`links[0]` 为主入口（默认展卷驻留概览扉页），`links[1..]` 自动渲染为概览右页「直达行笺章节」药丸与书架封面底部书签（直接进入对应章节）。 |
| `cinematic`（可选） | 若该旅程包含已验收的 Grok 短片或光影片章，在此登记；无视频的新旅程直接省略即可正常上线。 |
| `source` & `site`（仅构建期） | `source.dateEvidence`；`site.{ mode, entry, subPages, localPath, git: { repo, ref, private }, build, include, exclude, rewriteBasePaths, redactions, bridge }`。`site.git.ref` 拒绝 7–39 位短 SHA（GitHub 浅克隆必须使用完整 40 位 SHA、分支名或标签）。 |

### 3.2 注册表自动派生字段

`buildPortalRegistryPayload()` 按 `catalog.startDate` 升序排列所有 `enabled: true` 的旅程，并自动计算：

- **同地重游序号**：每条 `PortalTrip` 自动获得 `visitIndex` / `destinationVisitCount`（按 `destination.id`）以及 `regionVisitIndex` / `regionVisitCount`（按 `destination.region`）。
- **多维分面索引（`portalFacets`）**：自动聚合 `destinations`、`regions`、`themes`、`years` 四个维度的条目数量与 `tripSlugs`，供筛选栏、地图聚合标记与快捷索引面板直接使用。
- **统计遥测（`getPortalTelemetry()`）**：实时计算 `tripCount`、`destinationCount`、`placeCount`、`clipCount`。

---

## 4. 新增旅程标准流程（零组件改动）

> 完整 6 步操作清单、**独立旅行站 UI/UX 与动效交互高标准规范（Product Craft Standard）**、`cwebp` 衍生图转制命令、逐帧联调自检与重构踩坑沉淀（ADR）见 [新增独立旅行站接入与发布实施方案](./onboarding-new-trip.md)。

未来每次新旅行都继续在独立 Git 仓库中开发；完成后按以下步骤接入统一门户：

1. **生成配置脚手架**：
   ```bash
   npm run trip:new -- \
     --place=guangzhou \
     --theme-slug=photo \
     --start=2028-05-12 \
     --end=2028-05-15 \
     --destination=guangzhou \
     --destination-name="广州" \
     --region="广东" \
     --theme="建筑摄影" \
     --edition="初夏骑楼摄影篇" \
     --title="广州骑楼建筑影像志" \
     --repo="https://github.com/DeLaNeige517/2028-05-guangzhou-photo.git" \
     --local-path="../2028-05-guangzhou-photo"
   ```
   命令会在 `content/trips/2028-05-guangzhou-photo/trip.config.json` 创建默认 `enabled: false` 的模板，并自动校验 `slug` 格式、日期区间与唯一性。
2. **准备门户封面与全出血路线明信片**：将经验收的响应式版本化 WebP（`*-v1.webp` / `*-v2.webp`）放入 `public/assets/generated/optimized/image/`；`routePreview`（`1200×630` + `640×336`）须全出血构图、四象限均衡、无烘焙文字且严禁单侧留白底图。
3. **配置独立仓库坐标**：
   - 纯静态站点保持 `site.build: { kind: 'static', root: '.' }`；
   - 需要打包器构建的站点设置 `site.build: { kind: 'command', command: 'npm ci && npm run build', outDir: 'dist' }`（装配脚本会传入 `PUBLIC_BASE_PATH=/trips/<slug>/`，如产出的 HTML 含根绝对资源路径可开启 `site.rewriteBasePaths: true`）；
   - 将 `site.git.ref` 固定为完整 40 位 commit SHA。
4. **启用并验证**：将 `"enabled": true`，执行：
   ```bash
   npm test && npm run build && npm run verify:dist && npm run qa:perf && npm run qa:motion
   ```

---

## 5. 本地开发挂载、生产装配与安全门禁

### 5.1 本地开发与预览中间件（`scripts/vite-plugin-trip-mounts.ts`）

- **`npm run dev`**：直接从相邻本地目录（`site.localPath`，缺省时回退 `output/trips-cache/<slug>`）挂载 `/trips/<slug>/*`，修改独立旅行仓库中的文件后刷新页面立即生效，无需复制文件。
- **完整行为对齐**：自动执行 `/trips/<slug>` → `/trips/<slug>/` 与别名 `302` 重定向、视频 `206 Partial Content` Range 请求、目录穿越与软链接逃逸阻断、全局黑名单过滤，以及 HTML 响应实时注入桥接脚本。
- **热更新监听**：监听 `content/` 目录变化，编辑任意 `trip.config.json` 即自动失效 `virtual:portal-registry` 并刷新页面。

### 5.2 生产装配与 `dist/` 清理（`scripts/assemble-trips.mjs`）

- 支持三种来源模式：`--source=auto`（本地相邻仓库优先，缺失时走 Git）、`--source=local`、`--source=git`（CI 使用，浅克隆至 `output/trips-cache/<slug>`；私有仓库通过 `TRIPS_GITHUB_TOKEN` 以 `http.extraheader` 认证，绝不将令牌写入 URL 或日志）。
- **不可覆盖的全局安全黑名单**（`scripts/trip-config-loader.mjs`）：无论单个站点如何配置，装配阶段始终剥离 `.git`、`.github`、`node_modules`、`.playwright-cli`、`.wrangler`、`.superpowers`、`output`、`exports`、`.DS_Store`、`.gitignore`、`.gitattributes`、`.editorconfig`、`.env*`、`trip-local.js`、`*.local.*`、`*.pem`、`*.key`、`*.map`、`package*.json`、`tsconfig*.json`，并拒绝指向源目录之外的符号链接。
- **非破坏式产物净化**：`pruneDistHygiene()` 仅在 `dist/` 内清理 `.DS_Store` 及未被引用的历史 `dist/assets/generated/` 文件，不删除或改动仓库中的 `public/` 源文件。

### 5.3 构建后验证门禁（`scripts/verify-dist.mjs`）

`npm run build` 与 `npm run build:ci` 末尾自动运行 `verify-dist.mjs`，逐项拦截：

- 单文件超过 Cloudflare Pages `25 MiB`（`26,214,400` 字节）上限（`>= 20 MiB` 发出预警）；
- 总文件数达到 `20,000` 上限；
- 任何黑名单文件落入 `dist/`；
- 文本产物泄露 `/Users/` 本地路径、`ghp_` / `github_pat_` 令牌、私钥头或 `trip-local.js` 引用；
- 已启用站点的入口页、声明子页（如 `food-maps.html`）、桥接注入或 `/assets/...` 引用缺失，或子站 HTML 存在未重写的根绝对资源路径；
- `dist/_headers` 出现不受支持的中间通配符（如 `/trips/*/assets/*`）、将 HTML 设为 `immutable`，或缺失同源框架安全头。

---

## 6. 门户 ↔ 独立旅行站点桥接协议

- **协议定义**：`src/lib/tripNavigation.ts`；**注入脚本**：`public/__portal-bridge/trip-bridge.js`；**样式**：`public/__portal-bridge/trip-bridge.css`。
- **两阶段剧场与单向极简消息集（严格校验 `event.origin === window.location.origin` 且 `event.source === iframe.contentWindow`）**：
  - **两阶段驻留流程**：主入口（书封/地图/首屏邮票/名录/`⌘K`）经阶段一（`opening` → `preview`，`820ms`）纯 GPU 3D 翻开并**驻留**于 50/50 舒展对开概览扉页（绝不自动跳转），落定 `+140ms` 后在底层静默挂载同源 `iframe`；用户主动点击「翻开完整行笺」/章节药丸或按 `Enter` 后，经阶段二（`turning` → `open`，`640ms`，`samplePageTurnReveal`）触发 60fps 3D 整页翻页无缝揭开已预热子站；卡片深链与浏览器历史 `popstate` 则直达目标章节。
  - `portal:ready`：`{ type, slug, href, title?, backgroundColor? }` — 子站首帧绘制完成，标记底层 `iframe` 已就绪（`preview` 静默预热时不自动跳页，待用户触发阶段二翻页后即刻零白屏呈现）。
  - `portal:location`：`{ type, slug, href, title? }` — 子站内部跳转锚点、`?map=` 查询参数或子页（如 `food-maps.html`）时触发，宿主使用 `history.replaceState` 同步地址栏（避免污染历史栈）。
  - `portal:close`：`{ type, slug, reason: 'pill' | 'escape' | 'back-link' }` — 请求门户以连续合书归架动效（`740ms`）收起剧场，等待 `inert` 解除后精确归还焦点与滚动位置。
- **同源 `iframe` 滚动与焦点契约**：
  - 宿主仅在活跃 3D 阶段（`opening|turning|closing`）锁定 `touch-action: none`，进入 `open` 后恢复 `touch-action: auto`（`preview` 为 `pan-y`），且不对 `.tripStageFrameWrap` 施加 `visibility: hidden` / `pointer-events: none`（改由上层不透明 `.theaterBookStage` 遮蔽），防止 Blink 合成器滚动命中树失效；
  - 进入 `open` 后焦点自动移交至 `iframe` 及 `contentWindow`（`preview` 阶段保持在宿主对话框），确保鼠标滚轮、滚动条、触摸及 `PageDown`/`ArrowDown`/`Space` 立即流畅滚动，同时 `Escape` 经 `trip-bridge.js` 正常路由回门户；子站自身不得长期对根文档残留 `overflow: hidden`。该契约由 `scripts/qa-motion.mjs` 自动化回归门禁守护。
- **单一返回胶囊归属无重复**：
  - **门户内嵌浏览（`window.self !== window.top`）**：由门户 `TripTheaterOverlay` 的 `.tripReturnDock` 仅渲染一枚纯净的「返回地图册」按钮（无冗余未标注外链图标），结合每个旅程配置的 `bridge.returnPillPosition` 与 `mobileOffsetBottom`/`mobileOffsetTop` 避开概览内容与子站固有浮层（如云南移动底栏、广州右下随身卡、英国回顶按钮）。
  - **直接访问/刷新/新标签页打开（`window.self === window.top`）**：`trip-bridge.js` 在 Shadow DOM 中挂载 `<travel-portal-return>`（`all: initial`，样式与子站完全隔离；`@media print` 隐藏，不影响 PDF 导出），配合 `@view-transition { navigation: auto; }` 提供平滑跨文档返回首页体验。
- **防冲突交互守卫**：
  - **捕获阶段 `Escape` 守卫**：在 `window` 捕获阶段优先检测子站是否存在可见的 `dialog[open]`、`.lightbox.open`、`.mobile-menu.open`、`#mainNav.open`、`nav.open`、`details.tools[open]`、可见 `[role="dialog"]`/`[aria-modal="true"]` 或正在编辑的表单控件；若有则交由子站自行关闭弹层，绝不误退整个旅程。
  - **站内回门户链接拦截**：拦截指向当前源 `/` 或 `https://travel.lsyzyz.fun/` 的普通左键点击——内嵌态转为 `portal:close`（杜绝门户嵌套门户），本地/预览独立态保持在当前源回到 `/`。
