# 本地字体（自托管）

站内不再请求 `fonts.googleapis.com`。拉丁字族全部落在本目录，中文默认交给系统字族。

| 文件 | 字族 | 覆盖 | 体积 |
|---|---|---|---|
| `intre-signature.woff2` | INTRE Signature Text（导航与页脚） | I、N、T、R、E 五个字形 | 664 B |
| `intre-display.woff2` | INTRE Signature Display（大标题） | I、N、T、R、E 五个字形 | 640 B |
| `inter-var.woff2` | Inter（可变） | latin，wght 400–700 | 71 KB |
| `jetbrains-mono-var.woff2` | JetBrains Mono（可变） | latin，wght 400–600 | 31 KB |
| `josefin-sans-var.woff2` | Josefin Sans（可变） | latin，wght 400–600 | 28 KB |
| `noto-serif-sc-subset.woff2` | Noto Serif SC（可变） | 中文，按 `03-a-07/read.html` 用字裁剪 1189 字，wght 200–900 | 339 KB |

`../fonts.css` 声明五条 @font-face。正文使用 swap，字标使用 block。两个字标的 WOFF2 原件以 Base64 内嵌在 fonts.css，更新字标时需同步替换。Noto Serif SC 不进全局表，
只在 `03-a-07/read.html` 里就地声明，免得其他页白拉 339 KB。

## 为什么中文不打包（一个例外）

Noto Sans SC 的完整中文字族有几个 MB，按需子集化又要随正文变动维护，
所以中文默认走系统字族（`PingFang SC` → `Hiragino Sans GB` → `Microsoft YaHei`），
与系统阅读体验一致、零等待。令牌定义见 `../brand.css` 的 `--font-body` / `--font-chinese`。

唯一例外是长篇阅读页 `03-a-07/read.html`：它需要「宋」的阅读质感，系统宋体在
Windows 上只有 SimSun、观感不稳，因此按该页实际用字（1154 个唯一字符）从
Noto Serif SC 可变字体裁出 1189 字、339 KB，本地加载。页面上没出现的字会回落到
`Source Han Serif SC` → `Songti SC` → `SimSun`。改这一页正文后要重裁，见下。

## 重新生成

拉丁三体：

```powershell
# 1) 取 Google 的 CSS（带 Chrome UA 才会返回 woff2 + unicode-range 子集）
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
$q  = 'https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600&family=Inter:opsz,wght@14..32,400;14..32,500;14..32,600;14..32,700&family=JetBrains+Mono:wght@400;500;600&display=swap'
Invoke-WebRequest $q -Headers @{ 'User-Agent' = $ua } | Select-Object -Expand Content > google.css

# 2) 只保留下 latin 子集那段 @font-face，把 gstatic 的 url 换成同目录文件名
#    同一字族不同字重返回的是同一个可变字体文件，按 MD5 去重即可
# 3) 体积验收：三个文件合计应在 130 KB 上下
```

中文衬线（改完 `03-a-07/read.html` 正文后）：

```powershell
# 1) 取可变字体源（21.6 MB）
Invoke-WebRequest 'https://github.com/notofonts/noto-cjk/raw/main/Serif/Variable/OTF/Subset/NotoSerifSC-VF.otf' -OutFile NotoSerifSC-VF.otf

# 2) 抽出该页用到的字（去标签、去空白），加 ASCII 与常用中文标点
python -c "import re,io;s=io.open(r'03-a-07/read.html',encoding='utf-8').read();s=re.sub(r'<(script|style).*?</\1>',' ',s,flags=re.S);t=re.sub(r'<[^>]+>',' ',s);c={x for x in t if not x.isspace()};io.open('chars.txt','w',encoding='utf-8').write(''.join(sorted(c)))"

# 3) 裁剪（保留 wght 可变轴）
python -m fontTools.subset NotoSerifSC-VF.otf --text-file=chars.txt --flavor=woff2 \
  --layout-features='' --no-hinting --desubroutinize --output-file=noto-serif-sc-subset.woff2

# 4) 换文件后让 sync_shared.py 刷 ?v= 哈希
python tools/sync_shared.py
```

## 许可（重要）

`INTRE Signature Display` 与 `assets/logo.svg` 使用同一组自绘轮廓。`INTRE Signature Text` 与大标题采用相同的字形和间距。字高为 100 时总宽 448，R 上肩右缘位于 336.3，右腿与 E 底横相隔 21。E 无竖笔，三横左齐，中横宽 68，上下横宽 85。两者仅用于 INTRE 字标。

其余四个字族都是 SIL OFL 1.1。全文见仓库根目录 `licenses/` 下的
`Inter.txt`、`JetBrainsMono.txt`、`JosefinSans.txt`、`NotoSerifSC.txt`。

- **Inter、JetBrains Mono、Noto Serif SC**：版权声明里没有 Reserved Font Name，
  子集可以继续沿用原字族名。
- **Josefin Sans**：版权声明带 `with Reserved Font Name "Josefin Sans"`。按 OFL 第 3 条，
  裁剪过的子集不得再叫这个名字，所以 `fonts.css` 里的 `font-family` 用 **`INTRE Josefin`**，
  字体文件内部 name 表也一并改过（版权与许可记录保留）。`brand.css` 的 `--font-logo` 指向这个新名字，
  想换回原名会同时违反许可和品牌约束。

站点上给读者的说明在 `/credits/`。
