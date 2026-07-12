# 仓库指南

## 项目结构与模块组织

本项目是基于 React 19、TypeScript 和 Vite 的静态旅行门户。

- `src/App.tsx`：页面主体与交互界面。
- `src/data/`：带类型的旅程和主题数据。新增旅程应修改 `journeys.ts`，不要在组件中硬编码。
- `src/lib/`：可复用业务逻辑及其 Vitest 测试，例如 `journeyFilters.test.ts`。
- `src/styles.css`：全局样式、响应式布局和动效适配。
- `public/assets/generated/`：无需打包、直接提供的生成式图片资源。
- `docs/`：产品规格和设计参考。
- `dist/`：自动生成的生产构建目录，不得提交。

## 构建、测试与开发命令

- `npm install`：根据 `package-lock.json` 安装依赖。
- `npm run dev`：在 `127.0.0.1` 启动 Vite 开发服务器。
- `npm test`：运行一次 Vitest 测试套件。
- `npm run build`：执行 TypeScript 检查，并将生产构建输出到 `dist/`。
- `npm run preview`：在本地预览生产构建。

提交拉取请求前，应运行测试和生产构建。

## 编码风格与命名约定

使用严格类型的 TypeScript 和 React 函数组件。遵循现有风格：两个空格缩进、单引号、分号，并在适当位置保留尾随逗号。组件和导出类型使用 `PascalCase`，函数与变量使用 `camelCase`，工具模块使用含义明确的小写文件名。内容数据与渲染逻辑应保持分离。

仓库目前未配置格式化或代码检查工具，因此修改时应延续相邻代码风格，并在提交前运行 `git diff --check`。

## 测试规范

Vitest 使用 Node 环境。测试文件命名为 `*.test.ts`，并与被测模块放在一起。优先覆盖筛选、排序、日期处理等纯逻辑。项目暂未设置固定覆盖率门槛，但行为变更应尽可能附带回归测试。

## 提交与拉取请求规范

提交历史采用 Conventional Commits 风格，例如 `feat:`、`fix:` 和 `docs:`。提交信息应简短并使用祈使语气，例如：`feat: add journey region filter`。

拉取请求应包含简洁的变更摘要、验证命令，并在适用时关联 Issue。视觉调整需提供修改前后截图；新增生成式图片或外部旅程链接时应明确说明。不要在同一个拉取请求中混入无关重构。

## 内容与资源安全

旅程日期必须可以追溯到原始记录，排序字段统一使用 ISO `YYYY-MM-DD` 格式。禁止提交密钥、个人凭据、`node_modules/`、Playwright 会话数据或构建产物。
