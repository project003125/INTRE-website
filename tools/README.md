# tools/ —— 站点维护脚本

## sync_shared.py

站点是纯静态的（GitHub Pages），但导航在每个页面里都有一份拷贝。这个脚本把"改一处、全站生效"补回来。

```powershell
# 改完 templates 后写入
python tools/sync_shared.py

# 只检查有没有漂移（CI / 上线前跑）
python tools/sync_shared.py --check

# 只重渲染导航，不碰路径和版本号
python tools/sync_shared.py --only-nav
```

它做三件事：

1. **导航单一来源**：`tools/partials/nav-carbon.html`（碳基 10 项）、`nav-silicon.html`（硅基 6 项）。
   高亮由页面路径推导（`active_key()`），不再依赖页面里手写的 `class="active"`，
   所以历史写错的高亮会被纠正，重跑不会漂移。
2. **相对路径**：`/INTRE-website/xxx` → 相对当前页面的路径。
   这样 `python -m http.server` 能直接预览，将来换域名也不用全站替换。
   `404.html` 例外——它在任意层级被访问，必须保持绝对路径（见 `KEEP_ABSOLUTE`）。
3. **缓存版本号**：`shared/**.css|js?v=…` 换成文件内容 md5 前 8 位。
   不再手工维护 `?v=20261202d`，也不会出现"改了 CSS 但版本号忘升"。

页面里没有占位符、没有构建产物：跑完脚本，仓库里仍是可直接部署的静态 HTML。

## 加一个新的导航项 / 改菜单

改 `partials/nav-carbon.html`，再在 `sync_shared.py` 的 `CARBON_ITEMS` 里登记
`(键名, 目录)`，跑一次脚本即可。`{{c_键名}}` 展开成 ` class="active"`。
