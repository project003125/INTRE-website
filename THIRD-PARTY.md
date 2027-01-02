# 第三方资源与许可（THIRD-PARTY）

本站为静态站点，所有第三方资源均已下载到仓库内自托管，页面运行时不再向任何 CDN 取资源。
下表列出每一项的来源、版本、许可与本站做过的改动。完整许可原文见 [`licenses/`](licenses/)，
站内读者版见 <https://project003125.github.io/INTRE-website/credits/>。

| 资源 | 位置 | 版本 | 许可 | 版权 | 本站改动 |
|---|---|---|---|---|---|
| Inter | `shared/fonts/inter-var.woff2` | 4.001（可变） | SIL OFL 1.1 | © 2016-2019 The Inter Project Authors | 仅保留 latin 子集；未声明保留名称，字族名不变 |
| JetBrains Mono | `shared/fonts/jetbrains-mono-var.woff2` | 2.211（可变） | SIL OFL 1.1 | © 2020 The JetBrains Mono Project Authors | 仅保留 latin 子集；未声明保留名称，字族名不变 |
| Josefin Sans | `shared/fonts/josefin-sans-var.woff2` | 2.001（可变） | SIL OFL 1.1 | © 2010 The Josefin Sans Project Authors，**保留名称 "Josefin Sans"** | 仅保留 latin 子集（属 Modified Version），**已改名字族为 "INTRE Josefin"**（OFL 1.1 第 3 条） |
| Noto Serif SC | `shared/fonts/noto-serif-sc-subset.woff2` | 2.003（可变 wght 200–900） | SIL OFL 1.1 | © 2017-2024 Adobe | 仅 `03-a-07/read.html` 使用；按该页实际用字裁剪到 1189 字、339 KB；未声明保留名称，字族名不变 |
| Font Awesome Free（Solid 子集） | `shared/vendor/fa-solid-subset.woff2`、`shared/vendor/fa.css` | 6.5.1 | 图标 CC BY 4.0 / 字体 SIL OFL 1.1 / 代码 MIT | © Fonticons, Inc.，**保留名称 "Font Awesome"** | 按站内 64 个码位裁剪（Modified Version），**已改名字族为 "INTRE Icons"**；字形码位来自官方 Free 版 |
| KaTeX | `shared/vendor/katex/` | 0.16.11 | 代码 MIT；字体 SIL OFL 1.1 | © 2013-2020 Khan Academy and other contributors；字体 © Design Science, Inc. / Khan Academy | 未改动；仅去掉 woff/ttf 非 woff2 字体以减少体积 |
| three.js（含 addons） | `3d-hero/lib/three.module.js`、`3d-hero/lib/addons/` | r160 系列 | MIT | © 2010-2024 three.js authors | 未改动；仅供已下线的 3D 实验原型使用 |
| 脑解剖网格 | `3d-hero/assets/brain-anatomy.bin`、`brain-fallback.png`、`assets/cortex-{0,1,2}.webp`、`assets/mesh-{0,1,2}.webp` | Allen_F_Brain.glb → HuBMAP CCF 3D Reference Object Library v1.2 | **CC BY 4.0** | Allen Human Reference Atlas 3D (2020)；GLB 转换 Jim Gee；解剖映射 Amy Bernard | 取皮层/小脑/脑干网格，简化几何、归一化坐标、打包为四个二进制批次；`brain-fallback.png` 为其渲染衍生物。首页脑图谱沿用小脑与脑干。原始出处与改动说明见 `3d-hero/assets/brain-anatomy.LICENSE.txt` |
| 白质纤维图 | `white-matter/` | HCP842 (Yeh et al., 2018) via DIPY | CC BY-SA 4.0 与 WU-Minn HCP 条款 | [来源、版权与致谢](white-matter/NOTICE.txt) | 抽样重建轨迹、方向着色、Blender 静帧与交互展示，三维专题共用轨迹 |
| 首页三维脑图谱 | `assets/psce-atlas/` | Colin 27 (FieldTrip)、Allen、HCP1065 (Yeh, 2022) | MNI、CC BY 4.0、纤维图层 CC BY-SA 4.0 与 WU-Minn HCP 条款 | [来源、版权与致谢](assets/psce-atlas/NOTICE.txt) | 简化皮层、合并小脑与脑干、抽样白质轨迹并渲染同视角的静态图 |
| Lucide | 仅 `3d-hero/archive/` 演示页从 unpkg 运行时加载 | 1.8.0 | ISC | © Lucide contributors | 未随仓库分发 |

## 合规要点

1. **OFL 保留名称**：Josefin Sans、Font Awesome 均带 Reserved Font Name，任何裁剪或转换后的派生字体不得沿用原名。本站已分别改名为 `INTRE Josefin`、`INTRE Icons`，原始版权声明仍保留在字体文件 name 表中；两个派生字体另写了 nameID 13/14 的许可声明。Inter / JetBrains Mono / Noto Serif SC 未声明保留名称，子集沿用原名合法。
2. **随附许可文本**：`licenses/` 内每项都含完整许可原文，随仓库与站点一起发布，满足 OFL 第 2 条"每份副本须附版权声明与许可"。
3. **CC BY 4.0 署名**　Font Awesome 图标与脑解剖模型的作者、来源、许可及改动集中列于 [使用许可](credits/index.html)，可从首页和名字说明页进入。
4. **无商业素材**：站内没有商业字体、付费图标、图库照片；图片均为自绘、程序生成或上述 CC BY 素材的衍生。

## 已处理的历史疑点

- `3d-hero/assets/brain-cortex-texture.jpg`（796 KB，来源不明、全站零引用）已于 2026-12-02 删除。将来若需要皮层纹理，用 `brain-scene.js` 里的 canvas 程序化生成，不要引进来源不明的贴图。
- `03-a-07/read.html` 曾从 `miaoda.feishu.cn` 拉 Noto Serif SC，2026-12-02 改为本地子集，全站运行时第三方请求归零。
