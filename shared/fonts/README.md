# 本地字体（自托管）

站内不再请求 `fonts.googleapis.com`。拉丁字族全部落在本目录，中文交给系统字族。

| 文件 | 字族 | 覆盖 | 体积 |
|---|---|---|---|
| `inter-var.woff2` | Inter（可变） | latin，wght 400–700 | 71 KB |
| `jetbrains-mono-var.woff2` | JetBrains Mono（可变） | latin，wght 400–600 | 31 KB |
| `josefin-sans-var.woff2` | Josefin Sans（可变） | latin，wght 400–600 | 28 KB |

`../fonts.css` 只声明三条 `@font-face`，`font-display: swap`。

## 为什么中文不打包

Noto Sans SC 的完整中文字族有几个 MB，按需子集化又要随正文变动维护。
中文统一走系统字族（`PingFang SC` → `Hiragino Sans GB` → `Microsoft YaHei`），
与系统阅读体验一致、零等待。令牌定义见 `../brand.css` 的 `--font-body` / `--font-chinese`。

## 重新生成

```powershell
# 1) 取 Google 的 CSS（带 Chrome UA 才会返回 woff2 + unicode-range 子集）
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
$q  = 'https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600&family=Inter:opsz,wght@14..32,400;14..32,500;14..32,600;14..32,700&family=JetBrains+Mono:wght@400;500;600&display=swap'
Invoke-WebRequest $q -Headers @{ 'User-Agent' = $ua } | Select-Object -Expand Content > google.css

# 2) 只保留下 latin 子集那段 @font-face，把 gstatic 的 url 换成同目录文件名
#    同一字族不同字重返回的是同一个可变字体文件，按 MD5 去重即可
# 3) 体积验收：三个文件合计应在 130 KB 上下
```

## 许可（重要）

三个字族都是 SIL OFL 1.1。全文见仓库根目录 `licenses/Inter.txt`、`JetBrainsMono.txt`、`JosefinSans.txt`。

- **Inter、JetBrains Mono**：版权声明里没有 Reserved Font Name，子集可以继续沿用原字族名。
- **Josefin Sans**：版权声明带 `with Reserved Font Name "Josefin Sans"`。按 OFL 第 3 条，
  裁剪过的子集不得再叫这个名字，所以 `fonts.css` 里的 `font-family` 用 **`INTRE Josefin`**，
  字体文件内部 name 表也一并改过（版权与许可记录保留）。`brand.css` 的 `--font-logo` 指向这个新名字，
  想换回原名会同时违反许可和品牌约束。

站点上给读者的说明在 `/credits/`。
