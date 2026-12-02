# 第三方资源与许可（THIRD-PARTY）

本站为静态站点，所有第三方资源均已下载到仓库内自托管，不再从 CDN 拉取。
下表列出每一项的来源、版本、许可与本站做过的改动。完整许可原文见 [`licenses/`](licenses/)，
站内读者版见 <https://project003125.github.io/INTRE-website/credits/>。

| 资源 | 位置 | 版本 | 许可 | 版权 | 本站改动 |
|---|---|---|---|---|---|
| Inter | `shared/fonts/inter-var.woff2` | 4.001（可变） | SIL OFL 1.1 | © 2016-2019 The Inter Project Authors | 仅保留 latin 子集；未声明保留名称，字族名不变 |
| JetBrains Mono | `shared/fonts/jetbrains-mono-var.woff2` | 2.211（可变） | SIL OFL 1.1 | © 2020 The JetBrains Mono Project Authors | 仅保留 latin 子集；未声明保留名称，字族名不变 |
| Josefin Sans | `shared/fonts/josefin-sans-var.woff2` | 2.001（可变） | SIL OFL 1.1 | © 2010 The Josefin Sans Project Authors，**保留名称 "Josefin Sans"** | 仅保留 latin 子集（属 Modified Version），**已改名字族为 "INTRE Josefin"**（OFL 1.1 第 3 条） |
| Font Awesome Free（Solid 子集） | `shared/vendor/fa-solid-subset.woff2`、`shared/vendor/fa.css` | 6.5.1 | 图标 CC BY 4.0 / 字体 SIL OFL 1.1 / 代码 MIT | © Fonticons, Inc.，**保留名称 "Font Awesome"** | 按站内 64 个码位裁剪（Modified Version），**已改名字族为 "INTRE Icons"**；字形码位来自官方 Free 版 |
| KaTeX | `shared/vendor/katex/` | 0.16.11 | 代码 MIT；字体 SIL OFL 1.1 | © 2013-2020 Khan Academy and other contributors；字体 © Design Science, Inc. / Khan Academy | 未改动；仅去掉 woff/ttf 非 woff2 字体以减少体积 |
| three.js（含 addons） | `3d-hero/lib/three.module.js`、`3d-hero/lib/addons/` | r160 系列 | MIT | © 2010-2024 three.js authors | 未改动；仅被 `rct4-lab/` 实验页引用 |
| Lucide | 仅 `3d-hero/archive/` 演示页从 unpkg 运行时加载 | 1.8.0 | ISC | © Lucide contributors | 未随仓库分发 |

## 合规要点

1. **OFL 保留名称**：Josefin Sans、Font Awesome 均带 Reserved Font Name，任何裁剪/转换后的派生字体不得沿用原名。本站已分别改名为 `INTRE Josefin`、`INTRE Icons`，原始版权声明仍保留在字体文件的 name 表中。
2. **随附许可文本**：`licenses/` 内每项都含完整许可原文，站点部署时随仓库一起发布，满足 OFL 第 2 条"每份副本须附版权声明与许可"。
3. **CC BY 4.0 署名**：Font Awesome 图标属 CC BY 4.0，站内 `/credits/` 页与页脚"字体与图标许可"链接构成可见署名，并注明许可与改动。
4. **未使用任何商业字体、图库照片或付费图标**：站内图片均为自绘、程序生成或项目自有素材；`3d-hero/assets/brain-cortex-texture.jpg` 的来源待核（见下）。

## 待核

- `3d-hero/assets/brain-cortex-texture.jpg`：仅被 `3d-hero/js/brain-scene.js` 引用，而该脚本只出现在 `rct4-lab/` 实验页（未进导航、未进 sitemap、robots 已屏蔽）。如非自制，建议替换为自制贴图或直接移除，避免来源不明素材进仓库。
