# 新增独立旅行站接入与发布实施方案

更新日期：2026-12-25

本文档是面向维护者与 AI 代码代理的端到端实操手册（SOP），用于把任意一座新的独立旅行网站以**纯配置、零组件改动**的方式接入统一门户 `https://travel.lsyzyz.fun`，并沉淀本次架构重构锁定的关键决策与避坑经验。

---

## 端到端 6 步接入流程（SOP）

### Step 0：命名与同地重访决策

在建目录或写配置之前，先锁定本卷旅程的唯一身份，确保未来多次重游同一目的地时绝不冲突：

1. **目录与 URL `slug`（强制 `YYYY-MM-<place>` 规范）**：
   - 首次造访某地：`YYYY-MM-<place>`，例如 `2027-11-kyoto` → `/trips/2027-11-kyoto/`。
   - **同地重游 / 不同主题**：追加英文主题词 `YYYY-MM-<place>-<theme>`，例如 `2028-05-guangzhou-photo` → `/trips/2028-05-guangzhou-photo/`。
   - 严禁使用裸地名（如 `kyoto`、`guangzhou`）作为新旅程 `slug`（`src/data/tripSchema.ts` 会直接拒绝非 `YYYY-MM-<place>` 格式）。
2. **目的地身份与卷册区分**：
   - `destination: { id, name, region, country? }`：同地多次出行**复用同一个 `destination.id`**（例如两次广州都用 `id: "guangzhou"`）。注册表会自动按 `startDate` 升序派生 `visitIndex`、`destinationVisitCount`、`regionVisitIndex` 与 `regionVisitCount`，卡片自动呈现 `同地第 N 卷`。
   - `catalog.theme`（主主题）、`catalog.themes[]`（多主题数组，须包含主主题）与 `catalog.editionLabel`（卷册篇名，如 `「初夏骑楼摄影篇」`）：用于在卡片、名录与分面筛选中区分同一地点的不同主题。
3. **地图坐标与自动聚合**：
   - 在 `atlas.coordinates` 填写总览地图百分比坐标 `{ x, y }`（`0..100`），配 `labelAlign`（`nw` / `ne` / `sw` / `se`）防标签重叠，可选 `heroPin: { x, y }`。
   - 若多卷共享同一 `destination.id` 或坐标间距 `< 6` 单位，`src/lib/atlasPanel.ts` 的 `buildAtlasClusters()` 会自动将其合并为带 `N 卷` 角标的聚合点，并在明信片面板顶部生成卷册切换条——无需手动错位坐标。

---

### Step 1：独立旅行站仓库准备检查单

每个旅行站点**始终保留在自己的独立 Git 仓库中**，可使用任意技术栈（纯静态 HTML/CSS/JS、GSAP、Vite/React/Astro 等）。接入前逐项确认：

- [ ] **已满足视觉与交互工艺基线**：子站完成下文 [独立旅行站 UI/UX 与动效交互高标准规范](#独立旅行站-uiux-与动效交互高标准规范product-craft-standard) 中的版式字号（`>= 12px`）、对比度、双端 `0px` 溢出、克制高质感微交互与反模式清零检查。
- [ ] **资源路径为相对路径**：HTML/CSS/JS 中的内部资源优先使用相对路径（`assets/...`、`media/...`、`styles/...`、`scripts/...`）。若站点使用构建器并产出根绝对路径，需在 `trip.config.json` 配置 `site.build`（装配器会注入环境变量 `PUBLIC_BASE_PATH=/trips/<slug>/`）并按需开启 `site.rewriteBasePaths: true`。
- [ ] **`localStorage` 键名已独立命名空间**：例如 `kyoto-2027-checks`，避免与同源下其他站点冲突（现有键名：`uk-trip-checks`、`yn-theme`/`yn-packing-v2`/`yn-packing`、`guangzhou-cinematic-packing-v2`）。
- [ ] **私密与临时文件已写入 `.gitignore`**：如 `trip-local.js`、`.env*`、`exports/`、`output/`、`.playwright-cli/`、`.DS_Store`（门户装配器同时具备不可覆盖的全局安全黑名单兜底拦截）。
- [ ] **单文件体积 `< 25 MiB`**：Cloudflare Pages 硬上限为 `25 MiB`（`26,214,400` 字节）；`verify:dist` 在 `>= 20 MiB` 时即发出预警，建议视频素材控制在 `20 MiB` 以内。
- [ ] **推送远端并取得完整 40 位 commit SHA**：
  ```bash
  git -C ../<your-trip-repo> rev-parse HEAD
  ```
  > 切勿填 7–39 位短 SHA：GitHub `git fetch --depth 1 origin <sha>` 只接受完整 40 位 SHA、分支名或标签，`tripSchema.ts` 会在测试与构建阶段直接拦截短 SHA。
- [ ] **私有仓库授权（如适用）**：若该旅行仓库为 Private，前往 GitHub Fine-grained PAT（仓库 Secret `TRIPS_GITHUB_TOKEN` 对应的令牌）将新仓库加入授权列表，仅授予只读权限 `Contents: Read`。

---

### Step 2：生成脚手架并补全 `trip.config.json`

在 `travel-portal` 仓库根目录运行脚手架命令：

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

命令会创建 `content/trips/<slug>/trip.config.json`（默认 `"enabled": false`），并校验格式、日期与唯一性。随后逐项完善以下关键字段：

1. **主题与转场底色（`theme`）**：
   - 填写 `accent`、`accentSoft`、`surface`、`ink` 与 `colorScheme`（`'light' | 'dark'`）；亮色与暗色方案正文及交互控件对比度均须 `>= 4.5:1`。
   - `surface` 必须与子站首屏背景色一致（例如深色站填 `#101015`，浅色纸质感站填 `#f6efe1`），确保阶段一翻书展卷与阶段二 3D 翻页直入子站时零白屏闪烁。
2. **对开概览扉页核心元数据（让两阶段概览页完整出彩）**：
   - `catalog.summary`（推荐 **25–55 字**凝练导读）：呈现于桌面右页（recto）主标题下方，直接决定读者翻书后的第一印象；
   - `catalog.subtitle`（斜体英/双语副题）与 `catalog.themes[]`（多主题数组，须包含主主题，右页自动渲染为克制的主题分类条 `.bookInnerThemes`）；
   - `atlas.stops[]`（推荐 **3–6 站**）：同时驱动左页（verso）自绘 SVG 弧线路线图 + `起 → 途经 → 终` 图例（`.bookRouteLegend`）与右页编号联动停靠点药丸；
   - `links[]`：第一项固定为 `kind: "primary"`、`path: ""`（指向 `/trips/<slug>/`），点击书封/地图/归档主入口时默认打开并**驻留**于对开概览扉页；其余 `deep-link`（如 `"#itinerary"`、`"#maps"`、`"food-maps.html"`，禁止绝对 `https://` URL）会自动渲染为概览右页的「直达行笺章节」药丸与书架封面底部书签（点击书架深链或浏览器前进/后退则直接进入对应子站章节）。
3. **单一返回胶囊与防遮挡（`site.bridge`）**：
   - 内嵌剧场 `.tripReturnDock` **仅渲染单一纯净的「返回地图册」胶囊**（严禁并列无文案图标按钮）。
   - 默认 `{ "enabled": true, "returnPillPosition": "bottom-left", "mobileOffsetBottom": 20 }`；若子站在手机 `390×844` 底部有固定导航栏（如云南站的 `.mobile-nav`），调高 `mobileOffsetBottom`（如 `82`）或改用 `top-left` + `mobileOffsetTop`，并确认对开概览页在 `390×844` / `360×780` / `844×390` 与返回胶囊零重叠。
4. **可选媒体说明（`disclosure`）**：
   - `disclosure` 及其 `routePreviewText` / `badgeText` 均为可选字段，留空或省略时页面不渲染任何角标（切勿填写「旅前想象 · 生成式影像 · 非实拍记录」）。
5. **部署与排除规则（`site`）**：
   - 填入完整 40 位 `site.git.ref`、本地相邻目录 `site.localPath`、声明需校验的子页面 `site.subPages`（如 `["food-maps.html"]`），并在 `site.exclude` 排除仓库内文档/草稿/QA 目录（如 `["docs/**", "media/**", "*.md"]`）。
   - 若该旅程无电影短片，直接省略 `cinematic` 字段即可。

---

### Step 3：准备门户封面与全出血路线明信片 WebP

网页只引用 `public/assets/generated/optimized/image/` 下带版本号的响应式 WebP，**严禁在生成画面内烘焙文字、日期、地名、Logo 或免责声明**，也**不得删除或覆盖既有同名版本文件**（更新画面须递增 `-v2.webp` 并保留旧版本，如英/腾冲/云南已升级为全出血 `-v2.webp`）。

**`media.routePreview` 全出血构图硬标准（NEW）**：
- `media.routePreview`（`1200×630` + `640×336`）同时服务于**对开概览扉页左页双层裱框画板**与**总览地图明信片**；
- 画面必须**全出血、四象限视觉饱满且明暗均衡**，**严禁使用左侧大面积留白/淡化过渡的旧式文字底图裁切**（此前预留左侧铺字的构图会在无叠加文字的左页画板里显出明显单侧空洞）；
- 推荐从高分辨率 16:9 母版按 `1200:630` 居中 Lanczos 裁切，再用 `cwebp -m 6 -sharp_yuv` 压缩控制体积在 **大图 ~40–180 KB / 小图 ~15–65 KB**，兼顾画质与 `qa:perf` 首屏流量预算；
- 竖版封面 `media.cover` 同样须四边饱满无烘焙文字，留出上下自然天空/前景呼吸区供 HTML 标题与底部书签承载。

每卷新旅程需准备 4 张文件：

| 用途 | 文件名规范 | 尺寸与体积参考 |
| --- | --- | --- |
| 书册封面（小） | `journey-<slug>-small-v1.webp` | `480×720`（2:3）或 `480×853`（9:16） |
| 书册封面（大） | `journey-<slug>-large-v1.webp` | `768×1152`（2:3）或 `768×1365`（9:16） |
| 全出血路线明信片（小） | `journey-<slug>-landscape-small-v1.webp`（升级用 `-v2.webp`） | `640×336`（建议 ~15–65 KB） |
| 全出血路线明信片（大） | `journey-<slug>-landscape-large-v1.webp`（升级用 `-v2.webp`） | `1200×630`（建议 ~40–180 KB） |

本地转制参考命令（使用 `cwebp`）：

```bash
OUT="public/assets/generated/optimized/image"
SLUG="2028-05-guangzhou-photo"

# 竖版封面（示例：从 1800×1013 原图裁切 2:3 区域 675×1013，再缩放）
cwebp -q 86 -m 6 -sharp_yuv -crop 562 0 675 1013 -resize 768 1152 src-cover.jpg -o "$OUT/journey-${SLUG}-large-v1.webp"
cwebp -q 84 -m 6 -sharp_yuv -crop 562 0 675 1013 -resize 480 720  src-cover.jpg -o "$OUT/journey-${SLUG}-small-v1.webp"

# 全出血横版路线明信片（确认原图四象限无留白，从 1672×941 或 1600×900 居中裁切 1200:630）
cwebp -q 86 -m 6 -sharp_yuv -crop 0 30 1600 840 -resize 1200 630 src-fullbleed-scene.png -o "$OUT/journey-${SLUG}-landscape-large-v1.webp"
cwebp -q 84 -m 6 -sharp_yuv -crop 0 30 1600 840 -resize 640  336 src-fullbleed-scene.png -o "$OUT/journey-${SLUG}-landscape-small-v1.webp"
```

---

### Step 4：本地零拷贝联调清单

将 `trip.config.json` 改为 `"enabled": true`，启动本地开发服务器：

```bash
npm run dev
```

`scripts/vite-plugin-trip-mounts.ts` 会直接从 `site.localPath` 实时挂载 `/trips/<slug>/`（无需复制，修改子站文件刷新即生效）。按以下清单逐项检查：

- [ ] **两阶段零重排纯 GPU 3D 翻书与 60fps 3D 翻页直入**：
  - **阶段一（展卷驻留 `opening` → `preview`，`820ms`）**：从精装书册封面任意象限（全封面稳定可点、悬停微倾/微启不丢点击）、地图明信片、首屏邮票、归档名录或 `⌘K` 卷册点击进入新旅程，确认封面以 `clip-path` + 等比 `transform` 翻开并**驻留**于两页对开概览扉页（绝不自动跳转！桌面 `>= 900px` 为均衡舒展的 50/50 豪华画册对开，左页双层裱框全出血全景图 + 联动 SVG 路线自绘与起/途/终图例，右页朱印、主副标题、主题条、完整摘要、编号停靠点、「直达行笺章节」药丸与「翻开完整行笺」主按钮）；落定 `+140ms` 后底层同源 `iframe` 静默预热；
  - **阶段二（主动翻页直入 `turning` → `open`，`640ms`）**：用户主动点击「翻开完整行笺」、章节药丸或按 `Enter` 触发 `enterSubSite()` / `samplePageTurnReveal()`，整页对开扉页绕左书脊做纯 GPU 3D 翻页（`0deg → -96deg`，带纸面扫光与底部投影）无缝揭开已预热的 live 子站，零白屏、零长任务；书架底部深链与浏览器前进/后退则直达目标章节；
  - **合书归架与焦点恢复（`closing` → `idle`，`740ms`）**：无论从 `preview` 还是 `open` 点击单一「返回地图册」胶囊、按 `Escape` 或浏览器后退，均可自然合书归架并等待 `inert` 解除后精确归还焦点与滚动位置；中段取消绝不卡死。
- [ ] **同源 `iframe` 全方式流畅滚动验证（必填！）**：进入 `data-phase="open"` 后，**在不移动鼠标、移动鼠标、拖拽滚动条、触摸滑动及按 `PageDown`/`ArrowDown`/`Space` 五种方式下**，子站内容均可立即平滑滚动（子站 `html`/`body` 严禁残留 `overflow: hidden`；宿主保证 `open` 态 `touch-action: auto`、不对 `.tripStageFrameWrap` 使用 `visibility: hidden`/`pointer-events: none` 并于 `open` 态自动将焦点移交 `iframe` 窗口，且 `Escape` 仍可由 `trip-bridge.js` 正常返回门户）。
- [ ] **地址栏同步与直访**：子站内点击锚点（`#maps` / `#itinerary`）或子页面（`*.html`）时，地址栏实时 `replaceState` 同步；直接刷新 `/trips/<slug>/` 或 `Cmd+Click` 新标签页打开时，加载独立页面并显示 Shadow DOM 返回胶囊（且全场景仅出现一枚「返回地图册」胶囊，无冗余未标注图标按钮）。
- [ ] **子站弹窗 `Escape` 优先**：若子站有灯箱、`<dialog>` 或移动抽屉菜单，打开后按第 1 次 `Escape` 只关闭子站弹窗，按第 2 次 `Escape` 才退出剧场（若子站使用了特殊自定义弹窗类名，需在 `public/__portal-bridge/trip-bridge.js` 的 `hasActiveOverlayOrInput()` 补充匹配）。
- [ ] **多视口与逐帧检查**：在桌面 `1440×900`（及大屏比例）、iPad 竖屏 `768×1024`、手机竖屏 `390×844` / `360×780` 与手机横屏 `844×390` 全视口验证 `0px` 横向溢出；若子站含亮/暗双主题则双主题全测；手机端与短横屏端返回胶囊与概览扉页/子站控件零遮挡；所有可见文字字号 `>= 12px`、对比度 `>= 4.5:1`；对关键交互（阶段一翻书、对开概览驻留、阶段二 3D 翻页中段帧、3D 展台悬停微倾/切卷、移动端底部筛选抽屉、`⌘K` 快速索引）做中段截图目视复核；无 Console 报错或 4xx/5xx 请求。
- [ ] **减少动态效果模式**：开启 `prefers-reduced-motion: reduce` 验证 3D 书架拍平无 `rotateY`、阶段一/二与合书降级为 `140ms` 淡入淡出（并在 `preview` 立即后台预热子站）、筛选抽屉与快速索引无长动画且 `Escape` 准确归还焦点、关闭视差与视频自动播放，且无卡死遮罩或滚动锁定。

---

### Step 5：验收门禁、发布、后续迭代与回滚

#### 5.1 提交前强制门禁

```bash
npm test
npm run build
npm run verify:dist
npm run qa:perf
npm run qa:motion
git diff --check
```

其中 `npm run qa:perf`（`scripts/qa-perf.mjs`）会基于生产构建 `dist/` 在桌面与 4× CPU 降速手机校验首屏 4s 流量（桌面 `<= 2 MB`、手机 `<= 1 MB`、`0` 首屏 `.mp4`）、4 懒块分包、`CLS <= 0.01`、阶段一翻书驻留概览与阶段二 3D 翻页/展台帧时间（均 `<= 50 ms`、`LT = 0`）、落定后错峰 `iframe` 预热 HTTP `200` 与按需视频激活；`npm run qa:motion`（`scripts/qa-motion.mjs`）会静态与运行时双重校验 `0` 处 `transition: all` / 裸 `ease` / 静态 `will-change` / 禁用 `backdrop-filter` / `opacity: 0` 滚屏陷阱、rAF 零布局写入、两阶段驻留无自动跳转、单一返回胶囊（无 `.tripStandaloneLink`）、**同源 `iframe` 滚轮 / CDP 合成滚动 / `PageDown` 键盘滚动与焦点内 `Escape` 返回回归**、5 视口零溢出与 `>= 12px` 字号及 `prefers-reduced-motion` 即时降级。交互或动效升级还须使用 `oil-motion-effect` 的 `motion_check.mjs --audit` 在桌面 `1440×900` 与手机 `390×844` 双端验至 `0 ✗`。

若现有回归测试中包含对旅程数量或列表的快照断言（例如 `src/data/journeys.test.ts`、`src/data/tripSchema.test.ts`、`src/lib/journeyFilters.test.ts`），同步更新预期并同步 `README.md` 与 `docs/README.md`。提交合并到 `main` 后，`.github/workflows/deploy.yml` 会自动以 `npm run build:ci`（`--source=git`）装配全部独立仓库并发布到 <https://travel.lsyzyz.fun>。

#### 5.2 子站后续内容更新的两种方式

1. **推荐（可审计、确定性构建）**：独立旅行仓库推送新提交后，获取新 40 位 `git rev-parse HEAD`，更新对应 `content/trips/<slug>/trip.config.json` 的 `site.git.ref` 并提交至门户 `main`。
2. **可选（自动触发门户重部署）**：当某个子站将 `site.git.ref` 设为分支（如 `"main"`）并希望推送即自动重装主站时，可在该子站仓库添加 `.github/workflows/notify-portal.yml`（需在子站仓库配置有权限触发 `travel-portal` 的 PAT `PORTAL_DISPATCH_TOKEN`）：

```yaml
name: Notify Travel Portal Rebuild

on:
  push:
    branches: [main]

jobs:
  dispatch:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger travel-portal repository_dispatch
        env:
          GH_TOKEN: ${{ secrets.PORTAL_DISPATCH_TOKEN }}
        run: |
          gh api repos/DeLaNeige517/travel-portal/dispatches \
            -f event_type=trip-updated \
            -f 'client_payload[trip]=2028-05-guangzhou-photo'
```

#### 5.3 快速回滚

- **单卷内容回滚**：将对应 `trip.config.json` 的 `site.git.ref` 改回上一版 40 位 SHA 后推送 `main`；或临时设 `"enabled": false` 下线该卷。
- **整站紧急回滚**：在 Cloudflare Pages 控制台 Deployments 中一键 `Rollback to this deployment` 恢复上一版本。

---

## 独立旅行站 UI/UX 与动效交互高标准规范（Product Craft Standard）

接入 `travel-portal` 的每一座独立旅行站都可以保有完全独特的艺术气质（英伦手绘水彩、腾冲温泉手账、云南雪山双主题画册、广州暗夜胶片等），但所有新站点与门户自身迭代**必须统一达到以下获奖级产品工艺基线**——每个板块都要思考「这里能否加入克制而令人惊艳的交互细节」。

### 0. 推荐的 Oil 设计技能协同工作流（AI 代理与设计落地）

新建独立旅行站、重做页面视觉或升级交互体验时，推荐按以下顺序调用已安装的 Oil 系列设计技能，确保流程、视觉与动效一步到位：

1. **`oil-ux`**（先定流程）：新建站点或重构复杂交互前，先梳理行前/旅中/回看核心任务路径、删减无效决策、补齐断网/空白/弹窗中断与返回兜底。
2. **`oil-ui-pro`**（再定视觉与实现）：探索独特视觉方向、沉淀站点级 `DESIGN.md` 设计规范、打磨桌面 `1440×900` 与手机 `390×844` 的版式层级与对比度，并执行真实浏览器截图盲审迭代。
3. **`oil-motion-effect`**（精雕动效手感）：设计与实现物理弹簧/连续缓动微交互及转场（两阶段 3D 翻书与 3D 翻页、一镜到底、航线绘制、滑动指示条、灯箱展收），清零廉价默认写法，并在桌面 `1440×900` 与手机 `390×844` 运行 `motion_check.mjs --audit` 达标 `0 ✗` 且逐帧截图验收手感。
4. **`oil-art-landing`**（可选 · 艺术首屏策划）：当新旅行站需要规划高艺术感首屏视觉稿、多屏画面节奏与底图/前景遮挡方案时先出视觉底稿，再交由 `oil-ui-pro` 落地代码。

### 1. 视觉与版式硬门槛

- **字号底线 `>= 12px`**：全站所有可见文字（含日期、脚注、计数、图注、筛选标签与手机导航）计算字号不得低于 `12px`；正文保持舒适行高与清晰字重层级，中文排版启用 `line-break: strict`。
- **双模式可读对比度**：正文与核心交互文字对比度 `>= 4.5:1`（大标题 `>= 3:1`）；若站点同时提供亮色/暗色主题（如云南站 `yn-theme`），**亮暗两套配色均须单独验光通过**。
- **多视口零溢出与触控热区**：桌面 `1440×900`、iPad 竖屏 `768×1024`、手机竖屏 `390×844` / `360×780` 与手机横屏 `844×390` 严格 `0px` 横向溢出；移动端（`<= 820px`）可采用单行搜索 + 无障碍底部弹簧筛选抽屉避免工具栏堆叠；所有可点击按钮、书签、标签与关闭控件在移动端保证 `>= 44×44px` 有效触控热区。
- **画幅纯净与全出血配图原则**：让手绘地图、摄影与封面插画真正呼吸——禁止用大块主按钮、厚重不透明色块或冗余角标遮挡视觉主体（例如门户精装书册去掉巨型 CTA 按钮，整本封面即可点击展卷，底部仅贴边收纳精巧书签深链）；`media.routePreview` 全景图必须全出血、四象限视觉平衡，严禁单侧留白/淡出文字底图裁切。
- **扉页色彩与子站滚动兼容**：`trip.config.json` 的 `theme.{accent, accentSoft, surface, ink, colorScheme}` 必须贴合子站真实首屏底色与主色，使门户对开概览扉页与子站首屏之间零白屏、零跳色；子站根节点在同源 `iframe` 中须保持正常垂直滚动能力（不得长期锁定 `overflow: hidden`），且移动端浮层避让 `site.bridge` 单一「返回地图册」胶囊安全区。

### 2. 全站每一屏「惊艳交互设计清单」（Design-for-Delight Matrix）

每座新旅行站在规划页面时，逐屏对照下表设计至少 1–2 处真实服务内容与情绪的精细交互，并严格清零右侧反模式：

| 页面板块 | 推荐的高质感惊艳交互 | 严禁出现的廉价反模式 |
| --- | --- | --- |
| **首屏 Hero 与氛围定调** | 标题文字垂直遮罩入场、指针驱动多层次地图视差或跟随指针轻转的黄铜罗盘徽记、实时统计数字平滑计数、交互地标悬停浮现迷你邮票预览卡与航线弧。 | 整块内容先 `opacity: 0` 等滚动触发导致白屏；无休止的永久呼吸缩放或跳动箭头。 |
| **顶栏导航与阅读进度** | 顶栏底部 `2px` `scaleX` 阅读进度丝带；基于真实 DOM 宽度的物理滑动下划线/胶囊指示器；滚动吸顶后使用不透明/高不透明度底面防止下方文字透出。 | 半透明顶栏导致滚过正文时重影鬼影；激活态纯靠生硬跳色切换；窄屏换行挤压。 |
| **地图、航线与时间线** | 动态 SVG 二次贝塞尔航线绘制（`stroke-dashoffset`）、沿航线行进的光点信标与抵达涟漪、同地重游聚合角标与卷册切换、可交互停靠点徽章、明信片光圈展开与轻柔 3D 微倾。 | 用固定角度 CSS 虚线硬编码路线（新增站点即错位）；相邻城市标注碰撞叠字。 |
| **书架与每日行程卡片** | 3D 弧面景深展台（`src/motion/shelfPhysics.ts` 独立物理算法、`ResizeObserver` 零布局读取 rAF、帧率无关指数阻尼悬停 3D 微倾/双层高光箔片扫光/内部视差/微启精装封面露出奶油书页与内扉边线/侧卷朝向迎合微转、触控板横向 `wheel` 连续阻尼滑屏与 `120ms` 停顿吸附、GPU `clip-path` 滑动筛选胶囊与桌面展台/平铺双视图）；移动端（`<= 820px`）单行搜索 + 无障碍底部弹簧筛选抽屉（`300ms` 入 / `180ms` 出、焦点陷阱、`Escape` 归还焦点）；FLIP 重排。 | 悬停猛然上跳 `> 4px`；在 `preserve-3d` 外层容器上挂 `pointer-events: auto` 导致 3D 倾斜子元素被 `z=0` 平面拦截点击；在 rAF 中同步读取布局或过渡 `width`/`height`/`padding`/`margin`；按钮遮挡封面主体；堆砌静态 `will-change` 或 `backdrop-filter`。 |
| **图集、视频与灯箱查看** | 丝滑的灯箱展收过渡、支持缩放/拖拽/键盘 `←/→` 切换的高清地图检视；视频播放器首屏默认 `preload="none"` 零偷跑，滚近视口（`rootMargin: '100% 0px'`）才按需激活播放，支持可拖拽 GPU 寻址进度条、光学画框与实时时间码及自适应暗房光晕，剧场开启时 `AbortController` 立即中止后台预加载。 | 进页首屏偷跑十余段视频挤占带宽；无过渡硬切弹层；切换图片或章节时短暂白屏闪烁；背景视频在进入全屏剧场后仍偷偷播放耗电。 |
| **美食指南与行前清单** | 片区/品类滑动筛选与一键重置；清单勾选时的微弹簧打勾与实时完成度进度条/环；给司机看的地址一键复制与轻提示 Toast；独立命名空间 `localStorage` 持久化。 | 勾选无即时进度反馈；跨站共用泛用 `localStorage` 键名导致数据互串；打印/导出 PDF 时浮层污染版面。 |
| **门户 ↔ 子站转场与返程** | **两阶段零重排纯 GPU 3D 翻书与 60fps 3D 翻页**：阶段一（`820ms`）`clip-path` + 等比 `transform` 翻开并**驻留**于舒展的 50/50 豪华对开概览扉页（`preview`，绝不自动跳转；左页双层裱框全出血全景板 + 联动 SVG 路线自绘与起/途/终图例，右页朱印/标题/主题条/摘要/停靠点/「直达行笺章节」药丸/「翻开完整行笺」主按钮），落定 `+140ms` 后静默预热底层 `iframe`；阶段二（`640ms`）经主动点击或 `Enter` 触发 `enterSubSite()` / `samplePageTurnReveal()` 3D 整页翻过左书脊无缝揭开子站，自动移交焦点保障滚轮/滚动条/键盘顺滑滚动；单一纯净「返回地图册」胶囊与自然合书归架（`740ms`，解除 `inert` 后精确归还焦点）；页脚随滚动轻转的罗盘「回到卷首」印章。 | 未经点击自动跳走打断概览阅读；逐帧写入 `left`/`top`/`width`/`height` 引发强制重排；翻书同时挂载 `iframe` 引发主线程长任务；对 `iframe` 容器设 `visibility: hidden`/`pointer-events: none` 或残留 `touch-action: none` 导致子站无法滚动；返回胶囊旁堆砌未标注外链图标或嵌入/独立双胶囊并存。 |

### 3. 物理动效与无障碍硬规约

- **连续一体化物理曲线**：所有转场与状态切换采用经校准的弹簧或物理缓动曲线（如门户 `src/motion/motionKit.ts` 的 `snap`/`glide`/`flow`、`src/motion/shelfPhysics.ts` 的连续阻尼与速度吸附，或连续 rAF 重叠推进），开合有重量感、收尾有落位缓冲，杜绝原生 `ease` 与机械分段。
- **60fps 合成层与零回流纪律**：仅对 GPU 合成属性做动画（`transform`、`opacity`、`clip-path`、SVG `stroke-dashoffset`），rAF 循环内严禁写入 `left`/`top`/`width`/`height`/`borderRadius`/`boxShadow` 或同步读取布局几何（容器尺寸通过 `ResizeObserver` 缓存）；**严格禁用** `transition: all`、裸 `ease`、静态 `will-change`（仅允许挂在 `.isAnimating` 或 `[data-phase="opening|turning|closing"]` 活跃态）、内容区与移动端顶栏高成本 `backdrop-filter`、`background-attachment: fixed`（避免深色区块合成伪影）、整页 `[data-reveal]` `opacity: 0` 隐身陷阱，以及无状态意义的永久循环动画。
- **随时可中断与零锁死**：长转场与弹层必须有代际令牌（generation token）或 `AbortController` 保护，并保留可点击取消控件（概览页通过 `enterSubSite()` 主动翻页直入，并支持直接合书）；中段取消、快速连点或浏览器后退均不得残留 `inert`、滚动锁或隐藏源元素，合书、关闭 `QuickAtlasModal` 或关闭抽屉后均须在 `inert` 解除后精确归还焦点。
- **桥接协同与无障碍刚性要求**：
  - 子站弹窗/灯箱/抽屉须保持 `.open`、`dialog[open]` 或可见 `[aria-modal="true"]` 语义（关闭时确保隐藏，避免干扰 `trip-bridge.js` 捕获阶段 `Escape` 检测）；
  - 子站在同源 `iframe` 中须保持正常滚轮、滚动条、触摸与键盘滚动能力；宿主在 `open` 态保持 `touch-action: auto`、不隐藏 `iframe` 容器的 `visibility`/`pointer-events` 并将焦点移交至 `iframe`；
  - 手机端与短横屏端底部/角落控件避让 `site.bridge` 单一返回胶囊安全区，打印样式隐藏无关浮层；
  - 保持完整键盘操作（`Tab`、可见 `:focus-visible`、`Enter` 翻页、`Escape` 关闭、关闭后焦点归还触发源）及 `@media (prefers-reduced-motion: reduce)` 下关闭 3D 翻页、拍平 3D 书架、取消视差与视频自动播放并即时降级。

### 4. 上线前多视口交互与逐帧验收门禁

任何新旅行站接入或门户交互升级，合并前必须同时通过**自动化门禁**与**真实浏览器逐帧目视验收**：

1. **自动化命令全绿**：`npm test && npm run build && npm run verify:dist && npm run qa:perf && npm run qa:motion && git diff --check`，并运行 `oil-motion-effect` `motion_check.mjs --audit` 在桌面 `1440×900` 与手机 `390×844` 双端达到 `0 ✗`；
2. **多视口与 4× CPU 手机 Playwright 实测**：在桌面 `1440×900`、iPad 竖屏 `768×1024`、手机竖屏 `390×844` / `360×780` 与手机横屏 `844×390`（亮/暗双主题均测）验证 `0` Console/PageError、`0` 4xx/5xx 网络错误、`0px` 横向溢出、字号 `>= 12px`、对比度 `>= 4.5:1`、首屏 4s 流量达标（桌面 `<= 2 MB`、4× CPU 手机 `<= 1 MB`、`0` 首屏 `.mp4`、`CLS <= 0.01`）、阶段一翻书与阶段二 3D 翻页/展台帧时间 `<= 50 ms`、`LT = 0`，且进入子站后滚轮 / CDP 滚动 / `PageDown` 立即生效；
3. **关键交互中段逐帧截图复核**：对书架悬停微倾与微启、阶段一翻书、对开概览扉页（亮/暗双主题及 `844×390` 胶囊避让）、阶段二 3D 翻页中段帧、合书归架、移动端底部筛选抽屉与 `QuickAtlasModal`、子站灯箱/抽屉/清单交互截帧审查，确认无白屏、无裁切穿帮、无重影、胶囊无遮挡；
4. **降级与键盘路径复核**：验证 `prefers-reduced-motion: reduce`、子站弹窗 1 次 `Escape` 优先关闭、焦点内 `Escape` 返回门户、浏览器后退与中段取消恢复正常。

---

## 架构演进与踩坑沉淀（ADR 摘要）

本次重构与性能优化将门户升级为「配置驱动多仓库单一同源 Cloudflare Pages 平台」，以下 10 条架构决策与真实排坑均已固化在代码与回归测试中，后续维护请勿回退：

| # | 决策 / 规避的真实隐患 | 落地位置与护栏 |
| --- | --- | --- |
| **ADR-1** | **禁止短 SHA（GitHub 浅克隆陷阱）**：实测 `git fetch --depth 1 origin <7-char-sha>` 会直接失败（`exit 128`），只有完整 40 位 SHA、分支或标签可用。 | `src/data/tripSchema.ts` 拒绝 7–39 位十六进制 `site.git.ref`；`tripSchema.test.ts` 回归锁定。 |
| **ADR-2** | **Host-owned 嵌入返回胶囊 + Standalone Shadow DOM 双轨**：内嵌剧场由门户宿主渲染返回胶囊（即便子站加载慢或脚本异常也能随时退出，且杜绝双胶囊）；独立冷访问时由 `trip-bridge.js` 在 `window.self === window.top` 下挂载 Shadow DOM `<travel-portal-return>`（`all: initial` + `@media print` 隐藏），样式与子站彻底隔离。 | `src/components/TripTheaterOverlay.tsx`、`public/__portal-bridge/trip-bridge.{js,css}`。 |
| **ADR-3** | **捕获阶段 `Escape` 守卫兼容多风格子站**：腾冲站将 `[aria-modal="true"]` 长期常驻 DOM（关闭时仅 `display: none`）且移动菜单使用 `#mainNav.open`；英国站使用 `.lightbox.open` / `#mobileMenu.open`；广州站使用 `<dialog open>`。必须在 `window` 捕获阶段检测可见弹层与输入焦点，先于子站监听器运行。 | `public/__portal-bridge/trip-bridge.js` `hasActiveOverlayOrInput()`；Playwright 全四站 E2E 覆盖。 |
| **ADR-4** | **拦截子站旧回首页外链防递归嵌套**：云南站内置 `<a href="https://travel.lsyzyz.fun/">`，在内嵌剧场点击会导致门户套门户。桥接脚本统一拦截指向当前源 `/` 或 `https://travel.lsyzyz.fun/` 的普通左键点击，内嵌态转为 `portal:close`，本地预览独立态保持在当前源回 `/` 。 | `public/__portal-bridge/trip-bridge.js` `isPortalHomeLink()`。 |
| **ADR-5** | **Cloudflare `_headers` 命名 `:slug`、`assets/app/*` 隔离与 `404.html`**：Cloudflare Pages 不支持中间通配符 `/trips/*/`，必须用 `/trips/:slug/*`；Vite 产物隔离至 `dist/assets/app/` 后，仅 `/assets/app/*` 与 `/assets/generated/optimized/*` 设一年 `immutable`，避免误伤未版本化的 `cinematic-atlas/web/*`；新增 `public/404.html` 关闭 SPA fallback，彻底根治旧 HTML 请求过期 JS 指纹误回 `text/html` 的历史故障。 | `vite.config.ts`、`public/_headers`、`public/404.html`、`scripts/verify-dist.mjs`。 |
| **ADR-6** | **非破坏式 `dist/` 净化与不可覆盖安全黑名单**：不改动仓库既有 `public/` 文件；装配期由全局黑名单强制剥离 `.git`、`.gitignore`、`.DS_Store`、`trip-local.js`、`.env*`、`exports/`、`output/` 并拦截越界符号链接，再于 `dist/` 内清理未引用的历史媒体副本；`dist/_redirects` 基于 `public/_redirects` 幂等生成，反复执行不重复追加。 | `scripts/trip-config-loader.mjs`、`scripts/assemble-trips.mjs`、`scripts/assemble-trips.test.ts`。 |
| **ADR-7** | **子站兜底 Favicon 消除独立页 `/favicon.ico` 404**：无 `<link rel="icon">` 的静态子站在冷加载时会触发浏览器 404 报错。桥接注入器在未声明 icon 时自动注入 `<link rel="icon" type="image/png" href="/favicon.png" />`（保留云南站自带 SVG icon），实现全站零 404。 | `scripts/trip-config-loader.mjs` `injectTripBridgeIntoHtml()`。 |
| **ADR-8** | **三层按需媒体加载 + `React.lazy` 懒分包 + 剧场 `AbortController` 带宽隔离**：旧版挂载即顺序预加载 12+ 段视频导致首屏流量爆炸且在进站时与子站争抢带宽。重构后首屏 `0` `.mp4`、`#films` 默认 `preload="none"`（进入 `rootMargin: '100% 0px'` 后切 `preload="auto"`），桌面空闲 / 移动临近 `#atlas` 仅预热 `next-screen` 图片，切换镜头按网络仅预热 1–2 条邻片 `metadata`，剧场打开立刻 `AbortController` 中止预加载，`CinematicSection`/`TopicsArchive`/`QuickAtlasModal`/`TripTheaterOverlay` 按需分包并保持 `CLS = 0`。 | `src/App.tsx`、`src/lib/mediaPreloader.ts`、`src/components/CinematicSection.tsx`、`scripts/qa-perf.mjs`。 |
| **ADR-9** | **两阶段零重排纯 GPU 3D 翻书、60fps 3D 翻页与 `ResizeObserver` 零回流展台**：rAF 内逐帧写 `left/top/width/height`、翻书期间并发解析同源 `iframe` 及翻书中途 `.focus()` 会在低端设备触发长任务与掉帧。改为阶段一（`820ms`）纯 `clip-path` + 等比 `transform` 翻开并驻留于 50/50 舒展对开概览扉页（`preview`），落定 `+140ms` 后静默预热底层 `iframe`；阶段二（`640ms`）由用户主动点击/`Enter` 经 `enterSubSite()` / `samplePageTurnReveal()` 触发纯 GPU 3D 整页翻页揭开子站；书架物理抽离至 `shelfPhysics.ts` 并以 `ResizeObserver` 缓存尺寸；合书与 `QuickAtlasModal` 均等待 `inert` 解除后再精确归还焦点。 | `src/motion/shelfPhysics.ts`、`src/motion/motionKit.ts`、`src/motion/useTripTransition.ts`、`src/components/JourneyShelf.tsx`、`src/components/TripTheaterOverlay.tsx`、`src/App.tsx`、`scripts/qa-perf.mjs`、`scripts/qa-motion.mjs`。 |
| **ADR-10** | **`preserve-3d` Z 平面点击拦截与同源 `iframe` 合成器滚动坑**：(a) 在 `transform-style: preserve-3d` 外层槽位（`.folioCardSlot`）设 `pointer-events: auto` 时，倾斜子卡片进入 `z < 0` 会被外层 `z = 0` 平面拦截点击，必须让外层槽位与 `.folioCard` 保持 `pointer-events: none`、仅在最表层 `.folioBookCover` 响应指针并通过 `data-interactive` 开关，且 `:active` 保留正 Z 微启倾角；(b) 对预热中的 `.tripStageFrameWrap` 设 `visibility: hidden; pointer-events: none` 或在 `open` 态残留 `touch-action: none` 与宿主 `dialog.focus()` 会导致 Blink 合成器滚动命中树失效、滚轮与 `PageDown` 锁死，必须仅以 `opacity: 0`（由上层不透明 `.theaterBookStage` 遮蔽）预热、`open` 态设 `touch-action: auto` 并把焦点移交至 `iframe` 窗口。 | `src/components/JourneyFolioCard.tsx`、`src/styles/journeys.css`、`src/components/TripTheaterOverlay.tsx`、`src/styles/theater.css`、`scripts/qa-motion.mjs`。 |
