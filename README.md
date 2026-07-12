# 行笺地图册

> A Personal Journey Atlas

一个用于收藏、整理和展示个人旅行记录的中文旅行门户。项目以“旅行杂志 + 地图档案馆”为视觉方向，将不同旅程的路线、日期、地图、照片与主题入口汇集在同一首页，同时保留每个独立旅行站点原有的设计与内容。

## 项目特色

- 沉浸式旅行地图册首页
- 按准确日期组织的旅程时间线
- 地区、主题筛选与本地搜索
- 旅程卡片、路线摘要和专题入口
- 跳转至各旅程的完整独立站点
- 响应式布局与 `prefers-reduced-motion` 动效适配

## 已收录旅程

| 旅程 | 日期 | 路线 |
| --- | --- | --- |
| 英伦南行手绘旅行志 | 2026.06.06–06.17 | Brighton → Cotswolds → Cornwall → London |
| 云南腾冲疗休养旅行志 | 2026.07.14–07.19 | 芒市 → 腾冲 → 和顺 → 热海 |
| 2026 国庆云南山水行笺 | 2026.09.28–10.06 | 昆明 → 大理 → 丽江 |

## 技术栈

- React 19
- TypeScript
- Vite 8
- Vitest

## 本地开发

环境要求：Node.js 20 或更高版本。

```bash
git clone https://github.com/DeLaNeige517/travel-portal.git
cd travel-portal
npm install
npm run dev
```

启动后访问终端显示的本地地址。开发服务器默认绑定到 `127.0.0.1`。

## 常用命令

```bash
npm run dev      # 启动开发服务器
npm test         # 运行单元测试
npm run build    # 类型检查并生成生产构建
npm run preview  # 本地预览生产构建
```

生产构建输出到 `dist/`，可部署到任意静态网站托管平台。

## 项目结构

```text
travel-portal/
├── docs/                    # 产品与设计文档
├── public/                  # 静态资源与生成图片
├── src/
│   ├── data/                # 旅程和主题数据
│   ├── lib/                 # 筛选逻辑及测试
│   ├── App.tsx              # 门户页面主体
│   ├── main.tsx             # 应用入口
│   └── styles.css           # 全局样式与响应式设计
├── index.html
└── package.json
```

## 添加新旅程

主要旅程数据位于 `src/data/journeys.ts`。新增旅程时应提供：

- 唯一 `id`
- 准确的 `startDate` 与 `endDate`
- 展示日期、地点、路线和标签
- 封面图片与摘要
- 日期来源记录
- 完整站点及专题页面链接

日期排序使用 ISO 日期字段，避免仅依赖展示文案。相关设计原则见 `docs/superpowers/specs/2026-07-09-travel-blog-portal-design.md`。

## 仓库

- GitHub：[DeLaNeige517/travel-portal](https://github.com/DeLaNeige517/travel-portal)
- 默认分支：`main`
- 当前可见性：Private

## 版权说明

本项目为个人旅行记录与作品展示站点。站内文字、图片和旅行资料未经许可请勿转载或用于商业用途。
