# Cloudflare Pages 统一部署与排障

更新日期：2026-12-23

生产站点为 <https://travel.lsyzyz.fun>，由 `travel-portal` 主门户与所有已启用独立旅行仓库统一构建并发布到 **同一个 Cloudflare Pages 项目**（同源架构：门户位于 `/`，各独立旅行站点挂载于 `/trips/<slug>/`）。

详细架构见 [统一门户与多仓库旅行站点架构规范](./architecture-unified-portal.md)，新增旅程端到端接入与子站 `repository_dispatch` 自动触发模板见 [新增独立旅行站接入与发布实施方案](./onboarding-new-trip.md)。

---

## 1. 发布链路

### 主链路：GitHub Actions 统一构建 + Wrangler 发布（推荐）

工作流位于 `.github/workflows/deploy.yml`，支持四种触发方式：

- `push` 到 `main`：执行测试、拉取各旅行仓库锁定 commit、装配 `dist/`、运行校验门禁后发布生产环境；
- `pull_request`（同仓库分支）：生成 Cloudflare Pages Preview 预览环境；
- `workflow_dispatch`：在 GitHub Actions 页面手动触发重新装配与发布；
- `repository_dispatch`（`types: [trip-updated]`）：供各独立旅行站点仓库在推送更新后自动通知门户重构建。

#### 必需的 GitHub Secrets 与 Variables

| 名称 | 类型 | 用途与最小权限 |
| --- | --- | --- |
| `TRIPS_GITHUB_TOKEN` | Secret | Fine-grained GitHub PAT，对所有私有旅行仓库（如 `yunnan_travel_interactive_site`、`guangzhou-cinematic`）授予只读 `Contents: Read`。通过 `git -c http.extraheader=...` 认证，不出现在 URL 或日志中。 |
| `CLOUDFLARE_API_TOKEN` | Secret | Cloudflare API Token，授予 `Cloudflare Pages: Edit` 权限。 |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | 目标 Cloudflare Account ID。 |
| `CF_PAGES_PROJECT_NAME` | Variable（可选） | Cloudflare Pages 项目名，未设置时默认 `travel-portal`。 |

> 注意：切换到 GitHub Actions + Wrangler Direct Upload 之前，如果 Cloudflare Pages 原先仍开启着 GitHub 自动构建，请将其切换为 Direct Upload 或在 Pages 侧关闭重复自动构建，避免同一次提交触发双份部署。

### 备选链路：Cloudflare Pages 原生 Git 构建

装配脚本完全与 CI 平台解耦。若暂时保留 Cloudflare Pages 自带的 Git 集成，只需在 Cloudflare Pages 环境变量中配置只读 `TRIPS_GITHUB_TOKEN`，并将构建命令设为：

```bash
npm run build:ci
```

输出目录仍为 `dist`。

---

## 2. 本地验证与发布前门禁

提交前在本地运行：

```bash
npm test
npm run build
npm run verify:dist
git diff --check
```

- `npm run build` 依次执行 `tsc -b`、`vite build`（输出应用指纹包到 `dist/assets/app/`）、`node scripts/assemble-trips.mjs --source=auto`（本地优先读取相邻仓库，自动装配四个 `/trips/<slug>/` 站点、生成 `dist/_redirects` 并净化 `dist/` 冗余文件）以及 `node scripts/verify-dist.mjs`。
- `npm run build:ci` 将装配来源切换为 `--source=git`，强制按各 `trip.config.json` 中锁定的 40 位 `site.git.ref` 浅克隆装配，与 CI 行为完全一致。
- `verify:dist` 强制检查 Cloudflare Pages 限制（单文件 `<= 25 MiB`、总文件数 `< 20,000`；其中英国站有三支 `21.2–21.8 MiB` 影片会打印 `>= 20 MiB` 预警以便提前关注余量）、黑名单与敏感信息零泄露、桥接注入、无未重写根绝对路径以及 `_headers` 规则合规。

---

## 3. 缓存、安全头、404 与重定向策略

| 文件 | 作用 |
| --- | --- |
| `public/_headers` | `/assets/app/*` 与 `/assets/generated/optimized/*` 设为一年 `immutable`；`/assets/generated/cinematic-atlas/*` 与 `/trips/:slug/{assets,media,styles,scripts}/*` 采用短期缓存 + `stale-while-revalidate`；`/`、`/index.html`、`/404.html`、`/__portal-bridge/*`、`/trips/:slug/`、`/trips/:slug/*.html` 始终 `max-age=0, must-revalidate`；`/trips/:slug/*` 附带 `X-Frame-Options: SAMEORIGIN` 与 `Content-Security-Policy: frame-ancestors 'self'` 以支持门户同源剧场模式并阻止第三方嵌入。 |
| `public/404.html` | 显式静态 404 页面。在 Cloudflare Pages 上存在 `404.html` 会关闭 SPA fallback，防止缺失的子站路径或过期指纹 JS 误返回 `text/html`。 |
| `dist/_redirects` | 构建期由 `assemble-trips.mjs` 根据各 `trip.config.json` 的 `legacySlugAliases` 幂等生成（例如 `/trips/uk/* -> /trips/2026-06-uk/:splat 301`），确保历史短路径平滑跳转。 |

> 旧独立子域名迁移建议：统一站点验证稳定后，可在 Cloudflare 控制台为 `uk.travel.lsyzyz.fun`、`tengchong.travel.lsyzyz.fun`、`yunnan.travel.lsyzyz.fun` 配置 301 Bulk Redirects 指向 `https://travel.lsyzyz.fun/trips/<slug>/`。

---

## 4. 生产验证命令

等待 GitHub Actions `Unified Cloudflare Pages Deploy`（或 Pages check）变为 `completed / success` 后，核对真实生产域名：

```bash
# 1. 验证门户首页与当前应用 JS/CSS 指纹（位于 /assets/app/）
curl -fsSL --retry 3 --retry-all-errors \
  -D /tmp/travel-headers.txt \
  https://travel.lsyzyz.fun/ \
  -o /tmp/travel-index.html

rg -o 'assets/app/[^" ]+\.(js|css)' /tmp/travel-index.html

# 将提取到的 JS 指纹替换到下方 URL，确认返回 200 与 application/javascript
curl -fsSIL --retry 3 --retry-all-errors \
  https://travel.lsyzyz.fun/assets/app/index-REPLACE.js

# 2. 验证所有已挂载旅行子站、子页、短别名重定向与安全头
for path in \
  /trips/2026-06-uk/ \
  /trips/2026-07-tengchong/ \
  /trips/2026-07-tengchong/food-maps.html \
  /trips/2026-09-yunnan/ \
  /trips/2027-01-guangzhou/; do
  echo "=== $path ==="
  curl -fsSIL --retry 3 "https://travel.lsyzyz.fun${path}" | grep -iE 'HTTP/|content-type:|cache-control:|x-frame-options:'
done

# 3. 验证旧短别名 301 重定向、缺失路径返回 404（非 SPA 200 HTML）且私密文件不可访问
curl -sSI https://travel.lsyzyz.fun/trips/uk | grep -iE 'HTTP/|location:'
curl -sSo /dev/null -w "missing=%{http_code}\n" https://travel.lsyzyz.fun/trips/does-not-exist/
curl -sSo /dev/null -w "trip-local=%{http_code}\n" https://travel.lsyzyz.fun/trips/2027-01-guangzhou/trip-local.js
```

同时在真实站点检查桌面端（`1440×900`）、移动端（`390×844`）、点击旅程卡片的共享元素过渡与返回、键盘操作（`Tab`/`Escape`/`⌘K`）和 `prefers-reduced-motion` 降级模式。

---

## 5. 已记录问题：旧 HTML 指向旧 JS 指纹（2026-07-23 历史归档）

2026-07-23 的 PR #2 合并部署中，Cloudflare Pages check 已成功，但一个持续浏览器会话仍使用部署前缓存的 HTML，并请求已不存在的旧 `index-*.js` 文件。当时站点未放置 `404.html`，Pages 对该路径返回了 SPA fallback 的 HTML，浏览器因此报：

```text
Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html".
```

架构升级后，我们已通过以下两项措施根治此类问题：
1. 在 `public/_headers` 中明确对 `/` 与 `/index.html` 设置 `Cache-Control: public, max-age=0, must-revalidate`；
2. 增加 `public/404.html` 关闭静态缺失路径的 SPA fallback，使过期资源明确返回 `404` 而非误回 `text/html`。

排障顺序：

1. 先从生产 HTML 提取当前 `assets/app/` 下的 JS/CSS 指纹，不要手写或沿用旧指纹；
2. 直接请求该指纹资源，检查状态码、`content-type` 与 `cache-control`；
3. 如怀疑本地缓存，执行硬刷新或带查询参数请求 `/?deploy-check=<merge-sha>`；
4. GitHub API 偶发 `EOF` 或连接重置不等同于发布失败，始终以工作流状态、真实 HTTP 响应和浏览器实测为准。
