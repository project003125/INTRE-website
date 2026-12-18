#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""INTRE 站点同步脚本 —— 导航单一来源、相对路径、缓存版本号。

用法:
    python tools/sync_shared.py            # 写入修改
    python tools/sync_shared.py --check    # 只报告，不写
    python tools/sync_shared.py --only-nav # 只重渲染导航

它做三件事:

1. 用 tools/partials/nav-carbon.html / nav-silicon.html 重渲染每页的 <nav class="site-nav">。
   导航只有这两个模板，改菜单 = 改模板 + 跑一次本脚本。
2. 把站内绝对链接 href="/INTRE-website/xxx" 换成相对路径（404.html 除外，它在任意层级被访问，
   必须保持绝对）。这样本地 python -m http.server 直接可预览，换域名也不用改。
3. 把 shared/ 下静态资源的 ?v= 版本号换成文件内容哈希，不再手工维护。

页面里的 active 状态从现有导航读出来，重渲染后写回，不需要额外的数据文件。
"""
from __future__ import print_function

import hashlib
import os
import posixpath
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTIALS = os.path.join(ROOT, 'tools', 'partials')
SKIP_DIRS = ('_font-lab', '_redesign-demo', 'rct4-lab', 'intre-site-audit', 'rct4-visual',
             'tools', '.git', 'node_modules')
BASE = '/INTRE-website/'
KEEP_ABSOLUTE = ('404.html',)

CARBON_ITEMS = [('pmfs', 'pmfs'), ('etfs', 'etfs'), ('pse', 'pse'), ('uplp', 'uplp'), ('unip', 'unip'),
                ('ubmp', 'ubmp'), ('rever', 'rever'),
                ('textbook', 'textbook'), ('compare', 'compare'), ('review', 'review'),
                ('downloads', 'downloads'), ('glossary', 'glossary'), ('statement', 'statement')]
SILICON_ITEMS = [('core', 'silicon/core'), ('aose', 'silicon/aose'), ('icce', 'silicon/icce'),
                 ('isce', 'silicon/isce'), ('sipe', 'silicon/sipe'), ('engram', 'silicon/engram')]


def pages():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.')]
        for name in filenames:
            if name.endswith('.html'):
                full = os.path.join(dirpath, name)
                rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
                if rel != 'silicon/icre/index.html':
                    yield rel


def rel_href(target, page):
    """从页面所在目录指向 target（站内相对，posix 形式）。"""
    start = posixpath.dirname(page) or '.'
    tgt = target or '.'
    rel = posixpath.relpath(tgt, start)
    if rel == '.':
        return './'
    return rel + '/' if not rel.endswith('/') else rel


def rel_file(target, page):
    """指向具体文件（如 index.html），不加结尾斜杠。"""
    start = posixpath.dirname(page) or '.'
    return posixpath.relpath(target, start)


def load_partial(name):
    with open(os.path.join(PARTIALS, name), encoding='utf-8') as fh:
        return fh.read()


def active_key(page):
    """按页面路径判定导航高亮，不读现有标记（免得把历史写错的高亮一路沿袭）。"""
    if page in ('index.html', '404.html'):
        return 'home' if page == 'index.html' else None
    parts = page.split('/')
    if len(parts) == 1:
        return None
    top = parts[0]
    if top == 'silicon':
        if len(parts) >= 3 and parts[1] in dict(SILICON_ITEMS):
            return parts[1]
        return None
    for name, target in CARBON_ITEMS:
        if target and top == target:
            return name
    return None


def render_nav(page, body):
    is_silicon = 'data-domain="silicon"' in body
    tpl = load_partial('nav-silicon.html' if is_silicon else 'nav-carbon.html')
    key = active_key(page)
    values = {
        'home': rel_href('', page),
        'silicon': rel_href('silicon', page),
        'aria_carbon': ' aria-current="page"' if not is_silicon else '',
        'aria_silicon': ' aria-current="page"' if is_silicon else '',
    }
    items = SILICON_ITEMS if is_silicon else CARBON_ITEMS
    for name, target in items:
        values['sil_' + name] = rel_href(target, page)
        values[name] = rel_href(target, page)
        values['c_' + name] = ' class="active"' if key == name else ''
    out = tpl
    for k, v in values.items():
        out = out.replace('{{%s}}' % k, v)
    return out.strip()


def ensure_theme_color(body, page):
    """补 theme-color（手机地址栏跟随纸色）。日间 A1 #F4ECD8，夜间由 JS 改成 B4。"""
    if 'name="theme-color"' in body:
        return body
    color = '#431410' if 'data-domain="silicon"' in body else '#F4ECD8'
    tag = '<meta name="theme-color" content="%s">' % color
    m = re.search(r'[ \t]*<meta name="viewport"[^>]*>', body)
    if m:
        return body[:m.end()] + '\n' + tag + body[m.end():]
    m = re.search(r'[ \t]*<meta charset="[^"]*">', body)
    if m:
        return body[:m.end()] + '\n' + tag + body[m.end():]
    return body.replace('</head>', tag + '\n</head>', 1)


def relativize(body, page):
    """把 /INTRE-website/xxx 绝对引用换成相对路径。"""
    if page in KEEP_ABSOLUTE:
        return body, 0

    def repl(m):
        attr, val = m.group(1), m.group(2)
        rest = ''
        for sep in ('#', '?'):
            if sep in val:
                val, tail = val.split(sep, 1)
                rest = sep + tail
        path = val[len(BASE):]
        trailing = path.endswith('/') or path == ''
        path = path.rstrip('/')
        if path == '':
            new = rel_href('', page)
        elif trailing:
            new = rel_href(path, page)
        else:
            new = rel_file(path, page)
        return '%s="%s%s"' % (attr, new, rest)

    body, n = re.subn(r'(href|src)="(/INTRE-website/[^"]*)"', repl, body)
    return body, n


def stamp_versions(body, page):
    """shared/ 下资源的 ?v= 换成内容哈希。"""
    start = posixpath.dirname(page) or '.'

    def repl(m):
        quote, path, ver = m.group(1), m.group(2), m.group(3)
        clean = path.split('?')[0].split('#')[0]
        if clean.startswith(BASE):            # 404.html 这类保留绝对路径的页
            target = clean[len(BASE):]
        else:
            target = posixpath.normpath(posixpath.join(start, clean))
        full = os.path.join(ROOT, target)
        if not os.path.isfile(full):
            return m.group(0)
        with open(full, 'rb') as fh:
            digest = hashlib.md5(fh.read()).hexdigest()[:8]
        return '%s%s?v=%s%s' % (quote, path.split('?')[0], digest, m.group(4))

    body, n = re.subn(r'(["\'])([^"\']*shared/[^"\']*?)\?v=([^"\']*)(["\'])', repl, body)
    return body, n


def ensure_footer_credit(body, page):
    """在页脚补一行第三方许可署名（Font Awesome 的 CC BY 要求可见署名），并挂上「版本记录」入口。

    多数页有 .footer-meta 容器，署名塞进去；硅基页与少数页只有 .footer-sitemap，
    就退到 </footer> 前。已存在的 footer-credit 段落按同一份模板重写，保证幂等且能升级。
    """
    line = ('<p class="footer-credit"><a href="%s">字体与图标许可</a>'
            ' · <a href="%s">版本记录</a>'
            ' · Inter / JetBrains Mono / Josefin 子集（OFL 1.1）· Font Awesome（图标 CC BY 4.0）</p>'
            % (rel_href('credits', page), rel_href('changelog', page)))
    existing = re.search(r'<p class="footer-credit">.*?</p>', body, re.S)
    if existing:
        if existing.group(0) == line:
            return body
        return body[:existing.start()] + line + body[existing.end():]
    m = re.search(r'<div class="footer-meta">(.*?)</div>', body, re.S)
    if m:
        return body[:m.end() - len('</div>')] + '\n<p class="footer-credit">' + line[len('<p class="footer-credit">'):] + '\n</div>' + body[m.end():]
    if '<footer class="site-footer">' in body:
        return body.replace('</footer>', '    ' + line + '\n</footer>', 1)
    return body


def main():
    check = '--check' in sys.argv
    only_nav = '--only-nav' in sys.argv
    changed = []
    nav_changed = 0
    path_fixed = 0
    ver_fixed = 0
    for page in pages():
        with open(os.path.join(ROOT, page), encoding='utf-8') as fh:
            body = fh.read()
        orig = body
        m = re.search(r'<nav class="site-nav">.*?</nav>', body, re.S)
        if m:
            nav_html = m.group(0)
            new_nav = render_nav(page, body)
            if new_nav != nav_html:
                body = body[:m.start()] + new_nav + body[m.end():]
                nav_changed += 1
        # 自带旧导航壳的页面（如 method/ 的 .global-nav）：结构不动，只把条目刷成与全站一致，
        # 免得栏目改名、增减项后又被落在后面。
        m = re.search(r'<div class="global-links">(.*?)</div>', body, re.S)
        if m:
            rendered = render_nav(page, body)
            inner = re.search(r'<div class="nav-links"[^>]*>(.*?)</div>', rendered, re.S)
            if inner:
                links = re.findall(r'<a href="([^"]+)"[^>]*>([^<]+)</a>', inner.group(1))
                new_links = '\n' + '\n'.join(
                    '      <a href="%s">%s</a>' % (href, label.strip()) for href, label in links) + '\n    '
                if new_links != m.group(1):
                    body = body[:m.start(1)] + new_links + body[m.end(1):]
                    nav_changed += 1
        if not only_nav:
            body = ensure_theme_color(body, page)
            body = ensure_footer_credit(body, page)
            body, n1 = relativize(body, page)
            path_fixed += n1
            body, n2 = stamp_versions(body, page)
            ver_fixed += n2
        if body != orig:
            changed.append(page)
            if not check:
                with open(os.path.join(ROOT, page), 'w', encoding='utf-8', newline='') as fh:
                    fh.write(body)
    print('%s: 导航重渲染 %d 页，绝对路径改写 %d 处，版本号刷新 %d 处，有改动 %d 页'
          % ('检查' if check else '写入', nav_changed, path_fixed, ver_fixed, len(changed)))
    if check and changed:
        print('  待改页面:', ', '.join(changed[:10]), '...' if len(changed) > 10 else '')


if __name__ == '__main__':
    main()
