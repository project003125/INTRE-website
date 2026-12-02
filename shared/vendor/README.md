# 图标（Font Awesome Free 子集）

站内不再请求 `cdnjs.cloudflare.com` 的 `all.min.css`。

- `fa.css`：只声明站内实际用到的 **64 个图标**的 `content` 码位，加一条 `@font-face`
- `fa-solid-subset.woff2`：由官方 `fa-solid-900.woff2` 用 fontTools 按这些码位裁剪，**7 KB**（原字体 153 KB）

## 加新图标怎么办

1. 从 <https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css> 找 `.fa-<名字>:before{content:"\fxxx"}`
2. 往 `fa.css` 末尾补一行：`.fa-<名字>::before{content:"\fxxx"}`
3. 重新裁剪字体（把码位换成你新加的，以及表里已有的）：

```powershell
python -m pip install fonttools brotli
# 下载官方全量字体到 _fa-src.woff2，然后
python -c "from fontTools import subset; subset.main(['_fa-src.woff2','--output-file=fa-solid-subset.woff2','--flavor=woff2','--layout-features=','--no-hinting','--desubroutinize','--unicodes=e473,f698,...'])"
```

4. 升 `fa.css?v=` 的版本号（`../vendor/fa.css?v=` 在页面 `<head>` 里）

## 注意

- FA 6 里 `fa-chart-radar`、`fa-function` 属 **Pro** 图标，Free 字体没有字形；站内已分别换成
  `fa-chart-simple`、`fa-square-root-variable`。
- 只引入了 solid（`fas` / `fa-solid`）。站内没有用 regular、brands，加之前先确认字体文件是否也需要补。
- 许可证：图标 CC BY 4.0，字体 SIL OFL 1.1，版权归 Fonticons, Inc.；全文见 `../../licenses/FontAwesome-Free.txt`。
- **保留名称**：官方字体带 `Reserved Font Name "Font Awesome"`。裁剪属修改版，故 `fa.css` 的
  `@font-face` 字族名用 **`INTRE Icons`**，字体文件内部 name 表也已改名（版权与 OFL 记录保留）。
  加新图标时不要把字族名改回 `Font Awesome`。
- 站内署名：每页页脚有"字体与图标许可"链接，正文页在 `/credits/`，满足 CC BY 4.0 的署名要求。
