# 行笺地图册门户设计

> 文档状态：历史设计基线（2026-07-09）。当前页面已加入「银幕行笺」、光影片章、响应式媒体衍生版和顺序预加载；请从 [文档索引](../../README.md) 进入当前维护文档，并以代码与测试为最终事实来源。

日期：2026-07-09

## 目标

创建一个个人旅程博客门户，暂定名为“行笺地图册”，英文副标题为 “A Personal Journey Atlas”。门户面向公开展示，同时兼顾长期归档、检索和个人回看。

门户不是普通链接页，也不是把现有旅行站点强行合并成一个大系统。它应当成为一个精美的旅行杂志式入口：展示每次旅行的精选地图、照片、路线、摘要和主题入口，完整体验仍跳转到各自独立旅行站。

## 已确认方向

- 集成方式：门户首页展示精选地图、照片、摘要，完整内容跳转到独立旅行网站。
- 受众：视觉上像公开旅行博客，结构上兼顾长期档案库和检索。
- 品牌方向：诗意的旅程地图档案。
- 暂定名称：行笺地图册。
- 英文副标题：A Personal Journey Atlas。
- 首页结构：杂志封面首屏 + 地图/时间线主轴 + 旅程卡片归档。
- UI/UX：需要精美、好看、有作品感和细腻动效。

## 品牌与叙事

首页像一本被打开的旅行地图册。第一屏显示：

- 主标题：行笺地图册
- 英文副标题：A Personal Journey Atlas
- 中文定位：把每一次远行，整理成地图、路线、照片与行笺。
- 英文辅助文案：A Personal Journey Atlas of Routes, Maps & Travel Letters

整体气质为“精美旅行杂志 + 地图档案馆”。视觉应有纸张、路线、坐标、地图、照片封面和时间线的线索，但不能做成普通攻略站，也不能过度复古厚重。

## 首批旅程

### 英国旅行

- 标题建议：UK Travel Journal / 英伦南行手绘旅行志
- 时间：2026-06-06 至 2026-06-17
- 时间来源：`/Users/dinosaurbaby/Projects/uk-travel-journal-poetic-refined/index.html` 的首屏日期文案和 `days` 数据
- 目的地：Brighton, Seven Sisters, Cheltenham, Cotswolds, Cornwall, London
- 气质：手绘地图、铁路、海岸、小城、伦敦、诗意手账
- 原站类型：单文件静态站，CSS 和 JS 内嵌在 `index.html`，地图资源在 `assets/maps/`

### 腾冲旅行

- 标题建议：云南腾冲疗休养旅行志
- 时间：2026-07-14 至 2026-07-19
- 时间来源：`/Users/dinosaurbaby/Projects/yunnan_tengchong_travel/assets/js/trip-data.js` 的 `dates` 和每日 `date`
- 目的地：上海、芒市、腾冲、和顺、北海湿地、热海、高黎贡山、火山、芒市
- 气质：疗休养、山水、古镇、温泉、美食地图
- 原站类型：纯静态 HTML/CSS/JS，结构化数据在 `trip-data.js`

### 云南国庆旅行

- 标题建议：2026 国庆云南山水行笺
- 时间：2026-09-28 至 2026-10-06
- 时间来源：`/Users/dinosaurbaby/Projects/yunnan_travel_interactive_site/index.html` 的 `DAYS` 数据、每日 `iso` 字段和 `tripStart` / `tripEnd`
- 目的地：上海、昆明、大理、丽江
- 气质：执行型行程中控台、山水地图、国庆路线、行前提醒
- 原站类型：纯静态单页，内嵌数据、地图、筛选、搜索、风险提醒

## 时间准确性规则

时间线必须显示具体、准确、可追溯的出行时间。日期不能凭记忆或估计手填。

规则：

- 每个旅程必须有 `startDate` 和 `endDate`，格式为 ISO 日期。
- `displayDate` 只用于展示，排序必须使用 `startDate` / `endDate`。
- 首批旅程的日期必须来自现有网站中的明确字段或明确文案。
- 如果未来新增旅程缺少明确时间，则标记为“日期待核对”，不混入精确时间线。
- 旅程数据中保留 `sourceRepoPath` 或 `sourceUrl`，方便回查日期来源。

建议数据模型：

```js
{
  id: "uk-travel-journal-2026",
  title: "UK Travel Journal",
  localTitle: "英伦南行手绘旅行志",
  subtitle: "A Traveller's Chart",
  startDate: "2026-06-06",
  endDate: "2026-06-17",
  displayDate: "2026.06.06-06.17",
  places: ["Brighton", "Cotswolds", "Cornwall", "London"],
  route: "Brighton -> Seven Sisters -> Cheltenham -> Cotswolds -> Cornwall -> London",
  tags: ["英国", "手绘地图", "铁路", "城市漫游"],
  summary: "从海岸、白崖与乡村一路走向伦敦的十二日手绘旅行。",
  source: {
    repoPath: "/Users/dinosaurbaby/Projects/uk-travel-journal-poetic-refined",
    dateEvidence: "index.html hero date text and days array"
  },
  links: [
    { label: "查看完整旅程", href: "https://uk.travel.lsyzyz.fun", kind: "external-site" },
    { label: "查看手绘地图", href: "https://uk.travel.lsyzyz.fun#day-1", kind: "deep-link" }
  ],
  featureAssets: []
}
```

## 首页信息架构

### 1. 封面首屏

建立气质，不堆入口。首屏用沉浸式地图册视觉，显示主标题、副标题、定位文案和一个代表性旅程入口。首屏不能做成浮动卡片式营销页。

### 2. 旅程地图

用轻量地图索引展示英国、云南、腾冲等点位。地图点位与旅程卡片联动，点击点位滚动到对应旅程。

首版可以用静态 SVG 或 CSS 布局表达地图，不需要接入复杂地图服务。

### 3. 时间线

按准确日期排列旅程：

1. 英国旅行：2026-06-06 至 2026-06-17
2. 腾冲旅行：2026-07-14 至 2026-07-19
3. 云南国庆旅行：2026-09-28 至 2026-10-06

时间线解决“什么时候去了哪里”的问题。点击时间线节点显示摘要卡，并可跳转到完整旅程。

### 4. 精选旅程

首批展示三张大卡片，每张像一本独立旅行册的封面：

- 封面图或地图视觉
- 精确日期
- 路线摘要
- 标签
- 一句话摘要
- 精选入口
- 查看完整旅程按钮

每个旅程保留自己的性格：英国偏手绘诗意，云南国庆偏山水路线，腾冲偏疗休养与美食地图。

### 5. 主题入口

按内容类型聚合：

- 手绘地图
- 美食地图
- 山水自然
- 城市漫游
- 行前清单
- 旅行复盘

首版可以先做静态索引，其中部分文章为占位或外链，后续再沉淀正文。

### 6. 全部归档

更紧凑的卡片网格，用于长期扩展。未来新增旅行只改数据，不重做首页结构。

## 交互设计

首版交互控制在静态站可稳定完成的范围：

- 地区、年份、主题筛选
- 本地搜索，匹配标题、地点、标签、摘要
- 地图点位与旅程卡联动
- 时间线点击定位到摘要卡
- 精选入口跳转到完整站点、地图、美食地图、每日行程或行前清单
- 移动端横向时间线或分段式时间轴

## UI/UX 与动效原则

门户应当“精美、动效细腻、好看”，有作品感。

视觉原则：

- 首屏为沉浸式封面，不放在普通卡片里。
- 用地图、路线、照片拼贴或旅行地图册视觉做背景。
- 整体气质诗意、精致、轻盈。
- 有纸张和地图感，但避免全站单调米色。
- 色彩建议：温暖纸色、墨黑、地图蓝、山林绿、朱红点缀。
- 旅程卡片像独立旅行册封面，而不是普通博客列表卡。
- 移动端像翻阅旅行杂志，不能只是桌面版压缩。

动效原则：

- 滚动时路线轻轻展开。
- 卡片进入视口时淡入上浮。
- 地图点位逐个浮现。
- 时间线节点随滚动点亮。
- 筛选切换有柔和过渡。
- 卡片 hover 时轻微上浮和封面视差。
- 动效以 `transform` 和 `opacity` 为主，避免性能差的动画。
- 必须尊重 `prefers-reduced-motion`。
- 不做大量复杂 3D、粒子或喧宾夺主的装饰动画。

## 技术设计

推荐首版使用轻量 Vite 静态项目，而不是单文件 HTML。

理由：

- 后续会增加旅程、文章、标签、图片和搜索。
- Vite 让数据、样式、组件和资源组织更清晰。
- 部署仍然是静态站，不引入后端复杂度。

建议结构：

```text
travel_blog/
  docs/
    superpowers/
      specs/
        2026-07-09-travel-blog-portal-design.md
  src/
    data/
      journeys.ts
      articles.ts
    components/
      Hero.tsx
      JourneyMap.tsx
      Timeline.tsx
      JourneyCard.tsx
      TopicIndex.tsx
    styles/
      tokens.css
      global.css
      components.css
  public/
    assets/
      journeys/
        uk-2026/
        tengchong-2026/
        yunnan-2026/
```

如果最终选择不用 React，也可以改成 Vite + vanilla TypeScript。首版重点是静态、可维护、视觉完成度高。

## 部署设计

部署优先 Cloudflare Pages。门户作为独立站点部署，现有旅行站继续保持独立部署。

门户通过数据中的 URL 链接到各旅行站。不要复制现有旅行站源码到门户内，避免后续维护分叉。

## 验证标准

首版完成时必须验证：

- 三个首批旅程都出现。
- 日期准确且排序正确：
  - 英国旅行：2026-06-06 至 2026-06-17
  - 腾冲旅行：2026-07-14 至 2026-07-19
  - 云南国庆旅行：2026-09-28 至 2026-10-06
- 筛选正常。
- 搜索正常。
- 地图点位点击正常。
- 时间线定位正常。
- 每个“查看完整旅程”链接正常。
- 手机端没有文字溢出、遮挡、重叠。
- 首屏、卡片、时间线动效流畅。
- `prefers-reduced-motion` 下动画可降级。
- 静态部署后图片和链接可访问。

## 暂不做

首版不做以下内容：

- 后端 CMS
- 登录或私密权限
- 评论系统
- 地图服务商 API
- 把所有原旅行站内容重构进门户
- 大量 3D 或粒子动画

## 下一步

设计确认后，进入实现计划阶段。实现计划应先确定技术栈是 Vite + React 还是 Vite + vanilla TypeScript，再根据视觉要求拆分为数据建模、视觉系统、首页组件、交互、响应式、验证和部署准备。
