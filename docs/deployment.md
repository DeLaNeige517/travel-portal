# Cloudflare Pages 部署与排障

更新日期：2026-07-23

## 当前发布链路

项目从 GitHub 仓库的 `main` 分支连接到 Cloudflare Pages，生产站点为 <https://travel.lsyzyz.fun>。

提交前运行：

```bash
npm test
npm run build
git diff --check
```

通过 PR 合并到 `main` 后，等待该合并提交的 `Cloudflare Pages` check 变为 `completed / success`。不要只根据 GitHub 显示的提交成功就断言生产已更新，还要检查真实域名的 HTML、构建指纹和新增资源。

## 生产验证

```bash
curl -fsSL --retry 3 --retry-all-errors \
  -D /tmp/travel-headers.txt \
  https://travel.lsyzyz.fun/ \
  -o /tmp/travel-index.html

rg -o 'assets/[^" ]+\.(js|css)' /tmp/travel-index.html

# 将上一步 HTML 中的 JS 指纹替换到这里（不要原样使用 REPLACE）
curl -fsSIL --retry 3 --retry-all-errors \
  https://travel.lsyzyz.fun/assets/index-REPLACE.js
```

应确认首页返回 `200`，标题为 `行笺地图册 · A Personal Journey Atlas`，HTML 引用的 JS 返回 `application/javascript`，CSS 和新增图片/视频资源返回正确的 MIME 类型。交互变更还要在真实站点检查桌面、390×844 手机、键盘操作和减少动态效果模式。

## 已记录问题：旧 HTML 指向旧 JS 指纹

2026-07-23 的 PR #2 合并部署中，Cloudflare Pages check 已成功，但一个持续浏览器会话仍使用部署前缓存的 HTML，并请求已不存在的旧 `index-*.js` 文件。Pages 对该路径返回了 SPA fallback 的 HTML；浏览器因此报：

```text
Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html".
```

这不是本次 Pages 构建失败。重新获取当前 HTML 后，页面引用了新的 JS 指纹，资源返回 `application/javascript`，地图旅程面板正常工作。

排查顺序：

1. 先从生产 HTML 提取当前 JS/CSS 指纹，不要手写或沿用旧指纹。
2. 直接请求该指纹资源，检查状态码和 `content-type`；如果是 `text/html`，说明命中了 fallback 或旧资源路径。
3. 使用硬刷新、重新打开页面，或临时追加查询参数重新获取 HTML，例如 `/?deploy-check=<merge-sha>`。
4. 再做一次浏览器交互验证，并确认新资源的实际内容已经出现。

网页资源必须使用版本化文件名。`public/_headers` 对 `optimized/` 资源设置长期不可变缓存，因此不要原地覆盖同名资源；内容变化时生成新指纹文件并更新注册表。

## 其他检查提示

- GitHub API 偶发 `EOF` 或连接重置时，先重试查询；这不等同于 Pages 部署失败。以 GitHub commit check、真实 HTTP 响应和页面行为为准。
- Cloudflare Pages check 成功但新资源仍返回 fallback 时，先等待部署完成并重新获取 HTML，再判断是否存在真实发布问题。
