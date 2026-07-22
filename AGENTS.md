# 仓库指南

## 项目定位

本项目是基于 React 19、TypeScript 7 和 Vite 8 的中文静态旅行门户，生产站点为 `https://travel.lsyzyz.fun`。门户汇总旅程、地图、主题和电影感媒体，完整行程内容由三个独立旅行站点承载。

所有实现和文档必须以当前仓库为准。不要根据旧设计稿或历史媒体清单推断当前状态。

## 项目结构与事实来源

- `src/App.tsx`：页面结构、状态与交互。
- `src/data/journeys.ts`：旅程、日期、路线、封面和外链的唯一数据源。
- `src/data/topics.ts`：主题入口及响应式图片数据。
- `src/data/cinematicMedia.ts`：电影镜头、章节、状态、衍生资源和披露的唯一网页注册表。
- `src/lib/journeyFilters.ts`：筛选与排序逻辑。
- `src/lib/mediaPreloader.ts`：页面媒体预加载队列与执行逻辑。
- `src/styles.css`：全局样式、响应式布局和动效适配。
- `public/assets/generated/optimized/`：生产页面使用的版本化图片和视频。
- `public/assets/generated/cinematic-atlas/web/`：电影 Poster 与章节图。
- `media/grok-video/`：首帧、原片、清单与 QA 作业；其中大体积二进制通常被忽略。
- `docs/media-prompts/`：当前媒体生产与维护规范。
- `docs/superpowers/specs/`：历史设计基线，不是当前实现清单。
- `dist/`：自动生成的生产构建，不得提交。

发生冲突时，当前代码与测试优先于说明文档；镜头是否上线以 `src/data/cinematicMedia.ts` 的 `accepted` 注册状态为准，生产过程与失败记录以对应 `manifest.json` 和 QA 报告为准。

## 构建、测试与开发命令

Vite 8 要求 Node.js `^20.19.0` 或 `>=22.12.0`。

- `npm install`：根据 `package-lock.json` 安装依赖。
- `npm run dev`：在 `127.0.0.1` 启动开发服务器。
- `npm test`：运行一次 Vitest 测试套件。
- `npm run build`：执行 TypeScript 检查并生成 `dist/`。
- `npm run preview`：本地预览生产构建。

提交前运行 `npm test`、`npm run build` 和 `git diff --check`。视觉或交互变更还需检查桌面、390×844 手机、键盘操作和减少动态效果模式。

## 编码与数据约定

使用严格类型的 TypeScript 和 React 函数组件。延续现有风格：两个空格缩进、单引号、分号，并在适当位置保留尾随逗号。组件和导出类型使用 `PascalCase`，函数与变量使用 `camelCase`，工具模块使用含义明确的小写文件名。

- 内容数据与渲染逻辑分离，不要把旅程、主题或镜头记录硬编码进组件。
- 日期排序字段统一使用 ISO `YYYY-MM-DD`；展示文案不得替代排序字段。
- 响应式图片应提供 `srcSet`、`sizes`、固有宽高和可追踪的版本名。
- 交互控件必须保留语义、可见焦点、`aria-*` 状态和键盘可用性。
- 尊重 `prefers-reduced-motion`，不要让新增动效绕过现有降级逻辑。

仓库未配置独立格式化或 lint 脚本，修改时应遵循相邻代码风格。

## 测试规范

Vitest 使用 Node 环境。测试文件命名为 `*.test.ts`，并与被测模块放在一起。

- 旅程筛选、搜索、排序或日期行为：更新 `src/lib/journeyFilters.test.ts`。
- 媒体状态、路径、分组或披露：更新 `src/data/cinematicMedia.test.ts`。
- 图片/视频预加载顺序、设备变体或去重：更新 `src/lib/mediaPreloader.test.ts`。

行为变更必须附带回归测试。资源变更还要检查注册表引用的每个文件真实存在。

## 媒体与性能约束

网页只引用 `public/` 中通过验收的衍生资源，不直接引用 `media/` 母版或 Grok 原片。

- 新镜头必须经过首帧批准、技术 QA、正常速度视觉 QA、披露检查和页面验证，才能标为 `accepted`。
- 生成式画面内不得包含事实文字、日期、地名、路线、Logo 或免责声明；这些信息由 HTML/CSS 提供。
- 云南国庆素材在旅程发生前必须显示“旅前想象 · 生成式影像 · 非实拍记录”。
- 当前播放器使用 `preload="auto"`，页面还会顺序预加载设备对应的其余媒体。修改加载策略时必须同步代码、测试、README 和媒体实施文档。
- `public/_headers` 对 `optimized/` 资源设置一年不可变缓存。内容变化时创建新版本文件并更新注册表，不要原地覆盖同名资源。
- 不要把未验收版本、失败版本、原始 4K 图片、原始视频或联系表复制到 `public/`。

具体流程见 `docs/media-prompts/README.md` 与 `docs/media-prompts/implementation-plan.md`。

## 文档维护

新增功能或调整行为时同步更新：

1. 根 `README.md` 中的用户与维护者说明；
2. `docs/README.md` 中的导航和当前基线；
3. 对应领域文档；
4. 本文件中的代理约束（若工作方式发生变化）。

历史设计规格应保留原始决策，并在顶部标明其历史状态；不要把旧规格静默改写成当前实现。

## 提交与拉取请求

提交历史采用 Conventional Commits，例如 `feat:`、`fix:`、`perf:`、`test:` 和 `docs:`。提交信息应简短、使用祈使语气并只覆盖一个清晰主题。

拉取请求应包含变更摘要与验证命令。视觉调整提供前后截图；新增生成式资源说明来源、状态、披露和 QA；新增外链说明目标站点。不要混入无关重构，也不要提交 `node_modules/`、`dist/`、Playwright 会话或临时产物。

## 内容与安全

旅程日期必须可追溯到原始记录。禁止提交密钥、令牌、个人凭据或包含敏感信息的日志。生成式媒体只能表达气氛，不能替代真实行程、地点或交通证据。
