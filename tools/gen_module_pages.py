#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 /pmfs/m1..m6/ 六个模块详情子页（M1-M6 工作定义 v0.10.4，Preview）。

数据源：01-核心理论（THEORY）/01-M-01-BASE-定义规范副本.yaml（copy_version v0.10.4）
用法：python tools/gen_module_pages.py
"""
import os
import re
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), '01-核心理论（THEORY）', '01-M-01-BASE-定义规范副本.yaml')

CODE = {'M1': 'EMB', 'M2': 'COG', 'M3': 'VOL', 'M4': 'EMO', 'M5': 'LIN', 'M6': 'BEH'}
ORD = {'M1': '01', 'M2': '02', 'M3': '03', 'M4': '04', 'M5': '05', 'M6': '06'}

CSS = """
        html { scroll-behavior: smooth; }
        .mod-hero {
            max-width: var(--grid-container, 1200px); margin: 0 auto;
            padding: 2.6rem 1.5rem 1.4rem;
        }
        .mod-eyebrow {
            font-family: var(--font-mono); font-size: .74rem; letter-spacing: .16em;
            color: var(--color-slate-500); text-transform: uppercase;
        }
        .mod-hero h1 {
            font-family: var(--font-body); font-weight: 700;
            font-size: clamp(1.9rem, 3.4vw, 2.4rem); line-height: 1.2;
            color: var(--color-navy-950); margin: .35rem 0 .5rem; letter-spacing: -.02em;
        }
        .mod-hero .mod-lead { font-size: .95rem; color: var(--color-slate-600); }
        .def-version {
            display: flex; align-items: center; gap: .5rem; flex-wrap: wrap;
            margin: 1.1rem 0 0; font-family: var(--font-mono); font-size: .76rem;
            letter-spacing: .04em; color: var(--color-slate-500);
        }
        .def-chip {
            background: var(--color-navy-600); color: #fff; font-size: .7rem; font-weight: 600;
            letter-spacing: .1em; padding: .14rem .45rem; border-radius: 2px;
        }
        .mod-body { max-width: 860px; margin: 0 auto; padding: 0 1.5rem 3.5rem; }
        .mod-body h2 {
            font-size: .95rem; font-weight: 600; font-family: var(--font-mono); letter-spacing: .1em;
            color: var(--color-navy-600); margin: 2.4rem 0 .8rem;
            text-transform: uppercase; border-bottom: 1px solid var(--color-slate-200);
            padding-bottom: .45rem;
        }
        .mod-quote {
            font-size: 1.24rem; font-weight: 500; line-height: 1.9;
            color: var(--color-slate-800); border-left: 3px solid var(--accent, #C9A227);
            padding: .2rem 0 .2rem 1.1rem; margin: 1.2rem 0 0;
        }
        .mod-body p { color: var(--color-slate-700); line-height: 1.9; font-size: 1rem; }
        .mod-body .kv { color: var(--color-slate-700); line-height: 1.9; font-size: 1rem; }
        .mod-note {
            margin-top: 2.6rem; padding: .9rem 1.1rem; font-size: .86rem; line-height: 1.75;
            color: var(--color-slate-600); background: var(--color-slate-100);
            border: 1px solid var(--color-slate-200); border-radius: 2px;
        }
        .mod-note a { color: var(--link, #143F6B); }
        .mod-nav {
            max-width: 860px; margin: 0 auto; padding: 0 1.5rem 3rem;
            display: flex; justify-content: space-between; gap: 1rem; font-size: .9rem;
        }
        .mod-nav a { color: var(--link, #143F6B); }
        .risk-flag {
            font-family: var(--font-mono); font-size: .7rem; color: #8B3226;
            border: 1px solid rgba(139, 50, 38, .35); border-radius: 2px;
            padding: .05rem .32rem; margin-left: .35rem; white-space: nowrap;
        }
        /* 子页只有两列表，取消通用 .table 的 600px 地板，让窄屏整表可读 */
        .mod-body .table { min-width: 0; }
        .mod-body .table th, .mod-body .table td { min-width: 0; }
        .mod-body .table td:first-child, .mod-body .table th:first-child { white-space: nowrap; }
        @media (max-width: 720px) {
            .mod-quote { font-size: 1.08rem; }
            .mod-body .table { font-size: .92rem; }
            .mod-body .table th, .mod-body .table td { padding: .55rem .6rem; }
        }
"""


def md_bold(s: str) -> str:
    return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)


def build(key, mod, prev_mod, next_mod):
    name = mod['name']
    code = CODE[key]
    def_text = mod['def']['text'].strip()
    four = (mod.get('four_sentence') or {}).get('text', '').strip() or def_text
    hint = (mod.get('state') or {}).get('hint', '').strip()
    rows = (mod.get('state') or {}).get('rows') or {}
    cells = (mod.get('state') or {}).get('cells') or []
    bd = mod.get('boundary') or {}
    rg = mod.get('regulation') or {}

    cell_rows = []
    for c in cells:
        flag = '<span class="risk-flag">高险</span>' if c.get('hi_risk') else ''
        q = re.sub(r'^【高险】', '', c['question'].strip())
        cell_rows.append(
            '                    <tr><td class="nowrap"><strong>%s</strong>%s</td><td>%s</td></tr>'
            % (c['cell'], flag, md_bold(q))
        )
    cell_html = '\n'.join(cell_rows)

    state_rows = []
    for axis, label in (('R', 'R 层 · 资源'), ('D', 'D 层 · 调度'), ('S', 'S 层 · 结构')):
        state_rows.append(
            '                    <tr><td class="nowrap"><strong>%s</strong></td><td>%s</td></tr>'
            % (label, rows.get(axis, '').strip()))
    state_html = '\n'.join(state_rows)

    if prev_mod:
        prev_html = '<a href="../%s/">‹ M%s %s</a>' % (prev_mod['key'].lower(), prev_mod['key'][1], prev_mod['name'])
    else:
        prev_html = '<span></span>'
    if next_mod:
        next_html = '<a href="../%s/">M%s %s ›</a>' % (next_mod['key'].lower(), next_mod['key'][1], next_mod['name'])
    else:
        next_html = '<span></span>'

    return """<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#F4ECD8">
    <title>%(key)s %(name)s · 模块定义 · INTRE</title>
    <meta name="description" content="%(key)s %(name)s（%(code)s）的完整定义：一句话定义、定状边调四分句、七格状态层、边界与四类调控操作。取自 M1–M6 工作定义 v0.10.4（Preview）。">
    <meta property="og:title" content="%(key)s %(name)s · 模块定义 · INTRE">
    <meta property="og:description" content="%(name)s模块的完整定义与七格状态层（Preview v0.10.4）。">
    <meta property="og:type" content="article">
    <meta property="og:image" content="https://project003125.github.io/INTRE-website/assets/og-image.png?v=719d5c03">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="canonical" href="https://project003125.github.io/INTRE-website/pmfs/%(key_l)s/">
    <link rel="icon" href="../../assets/favicon-16.png?v=49953c39" sizes="16x16" type="image/png">
    <link rel="icon" href="../../assets/favicon.png?v=5c0d1eab" sizes="32x32" type="image/png">
    <link rel="apple-touch-icon" href="../../assets/apple-touch-icon.png?v=29885166">
    <link rel="stylesheet" href="../../shared/fonts.css?v=4ddc95af">
    <link rel="stylesheet" href="../../shared/vendor/fa.css?v=aec40d5a">
    <link rel="stylesheet" href="../../shared/brand.css?v=2dd1a888">
    <link rel="stylesheet" href="../../shared/components.css?v=fe2e8fa6">
    <link rel="stylesheet" href="../../shared/domain-switch.css?v=94c54ed8">
    <style>%(css)s    </style>
    <link rel="stylesheet" href="../../shared/folio.css?v=8a36af88">
</head>
<body data-domain="carbon" lang="zh">
    <a href="#main-content" class="skip-nav">跳转到主要内容</a>
    <nav class="site-nav">
    <div class="nav-container">
        <a href="../../" class="nav-logo">INTRE</a>
        <div class="domain-switch" role="group" aria-label="受众域切换"><a href="../../" aria-label="碳基 · 心理科学域"><span class="ds-full">碳基 · 心理科学域</span><span class="ds-short"><span class="ds-main">碳基</span><span class="ds-sub">心理科学域</span></span></a><a href="../../silicon/" aria-label="硅基 · 人工智能域"><span class="ds-full">硅基 · 人工智能域</span><span class="ds-short"><span class="ds-main">硅基</span><span class="ds-sub">人工智能域</span></span></a></div>
        <button class="nav-toggle" aria-label="菜单" aria-expanded="false" aria-controls="nav-menu">☰</button>
        <div class="nav-links" id="nav-menu">
            <a href="../">PMFS</a>
            <a href="../../etfs/">ETFS</a>
            <a href="../../pse/">PSCE</a>
            <a href="../../uplp/">UPLP</a>
            <a href="../../unip/">UNIP</a>
            <a href="../../ubmp/">UBMP</a>
            <a href="../../rever/">REVER</a>
            <a href="../../textbook/">教材</a>
            <a href="../../compare/">对比</a>
            <a href="../../review/">校核</a>
            <a href="../../statement/">自述</a>
            <a href="../../downloads/">下载</a>
            <a href="../../glossary/">术语</a>
        </div>
    </div>
</nav>

    <main id="main-content">
        <div class="mod-hero folio-figure"><div class="folio-copy">
            <p class="mod-eyebrow">%(key)s · %(code)s ｜ 模块 %(ord)s / 06</p>
            <h1>%(name)s</h1>
            <p class="mod-lead">%(lead)s</p>
            <p class="def-version"><span class="def-chip">PREVIEW</span>工作定义 v0.10.4 · 2026-09-22 冻结</p>
        </div><img class="etch" src="../../assets/folio/module-%(module_number)s.svg" alt="%(key)s 位于状态矩阵第 %(module_number)s 行，资源 2 格、调度 2 格、结构 3 格" decoding="async">
        </div>

        <div class="mod-body">
            <h2>定义</h2>
            <p class="mod-quote">%(defn)s</p>

            <h2>完整解释（定状边调四分句）</h2>
            <p class="kv">%(four)s</p>

            <h2>状态层 · 七格</h2>
            <p class="kv">%(hint)s</p>
            <div class="table-responsive">
                <table class="table">
                    <thead><tr><th>层级</th><th>该层承载</th></tr></thead>
                    <tbody>
%(state_rows)s
                    </tbody>
                </table>
            </div>

            <h2>七格判定问句</h2>
            <div class="table-responsive">
                <table class="table">
                    <thead><tr><th>格</th><th>当且仅当</th></tr></thead>
                    <tbody>
%(cell_rows)s
                    </tbody>
                </table>
            </div>

            <h2>边界</h2>
            <p class="kv">%(bd)s</p>
            <p class="kv" style="color:var(--color-slate-500);font-size:.9rem;">简记：%(bdbrief)s</p>

            <h2>调控（四类算子）</h2>
            <p class="kv">%(rg)s</p>

            <div class="mod-note">
                定义与七格取自 M1–M6 工作定义 v0.10.4（Preview 身份，2026-09-22 冻结），原文见
                <code>01-M-01-BASE-定义规范副本.yaml</code>。判定问句为预注册待验证条目，不是实测结论；
                高险格（<span class="risk-flag">高险</span>）为判别测试重点。版本与沿革见<a href="../../changelog/">版本记录</a>。
            </div>
        </div>

        <div class="mod-nav">
            %(prev)s
            <a href="../">全部六模块</a>
            %(next)s
        </div>
    </main>

    <footer class="site-footer">
        <div class="footer-brand">INTRE</div>
        <p class="footer-watermark">功能状态心理学 (FSP) · 开放知识入口</p>
        <div class="footer-links">
            <a href="https://github.com/project003125/INTRE-website" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="https://doi.org/10.5281/zenodo.18818607" target="_blank" rel="noopener noreferrer">PSE</a>
            <a href="https://doi.org/10.5281/zenodo.18818307" target="_blank" rel="noopener noreferrer">UPLP</a>
            <a href="https://doi.org/10.5281/zenodo.18820091" target="_blank" rel="noopener noreferrer">REVER</a>
        </div>
        <div class="footer-meta">
            <p>版本 v1.0 (2026-12-02) · CC0 1.0</p>
        </div>
    </footer>

    <script src="../../shared/nav-toggle-20261102.js?v=4b625e42"></script>
    <script src="../../shared/domain-switch.js?v=aeff9e8d"></script>
    <script src="../../shared/gate.js?v=07914efb" defer></script>
    <script src="../../shared/table-scroll.js?v=23702c25" defer></script>
</body>
</html>
""" % dict(key=key, module_number=ORD[key].lstrip('0'), key_l=key.lower(), name=name, code=code, ord=ORD[key], css=CSS,
           lead={
               'M1': '身体怎样调节生理过程，为心理活动提供能量？',
               'M2': '我们怎样判断眼前的情况，推测不同选择会有什么后果？',
               'M3': '几个目标彼此冲突时，我们怎样决定先做哪一件事？',
               'M4': '同一件事，有人期待，有人担心。情绪怎样反映一件事对我们的意义？',
               'M5': '怎样把自己的感受和想法说出来，让别人听懂？',
               'M6': '有了打算以后，我们怎样一步步去做，又怎样根据反馈调整行动？',
           }[key],
           defn=def_text, four=four, hint='七格提示：' + hint, state_rows=state_html, cell_rows=cell_html,
           bd=md_bold(bd['text'].strip()), bdbrief=md_bold(bd['brief'].strip()), rg=md_bold(rg['text'].strip()),
           prev=prev_html, next=next_html)


def main():
    with open(SRC, encoding='utf-8') as fh:
        data = yaml.safe_load(fh)
    mods = data['modules']
    for i, mod in enumerate(mods):
        prev_mod = mods[i - 1] if i > 0 else None
        next_mod = mods[i + 1] if i + 1 < len(mods) else None
        out_dir = os.path.join(ROOT, 'pmfs', mod['key'].lower())
        os.makedirs(out_dir, exist_ok=True)
        html = build(mod['key'], mod, prev_mod, next_mod)
        with open(os.path.join(out_dir, 'index.html'), 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(html)
        print('写入', os.path.relpath(os.path.join(out_dir, 'index.html'), ROOT))


if __name__ == '__main__':
    sys.exit(main())
