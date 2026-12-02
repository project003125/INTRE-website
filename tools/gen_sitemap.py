#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""生成 sitemap.xml —— 只收录“真页面”：有站点导航、且没有 noindex 的页。

    python tools/gen_sitemap.py

URL 形如 https://project003125.github.io/INTRE-website/<相对路径>，
目录页统一到 /dir/ 形式。lastmod 取该文件最后一次 git 提交日期。
"""
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://project003125.github.io/INTRE-website/'
SKIP_DIRS = ('_font-lab', '_redesign-demo', 'rct4-lab', 'intre-site-audit', 'rct4-visual',
             'tools', '.git', 'node_modules')


def pages():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.')]
        for name in filenames:
            if name.endswith('.html'):
                yield os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, '/')


def last_commit(path):
    try:
        out = subprocess.run(['git', 'log', '-1', '--date=short', '--format=%ad', '--', path],
                             cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return out or '2026-12-02'
    except Exception:
        return '2026-12-02'


def main():
    items = []
    for page in sorted(pages()):
        with open(os.path.join(ROOT, page), encoding='utf-8') as fh:
            body = fh.read()
        if '<nav class="site-nav">' not in body:
            continue
        m = re.search(r'<meta name="robots" content="([^"]*)"', body)
        if m and 'noindex' in m.group(1):
            continue
        url = BASE if page == 'index.html' else BASE + page[:-len('index.html')]
        items.append((url, last_commit(page)))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url, mod in items:
        lines += ['  <url>', '    <loc>%s</loc>' % url, '    <lastmod>%s</lastmod>' % mod, '  </url>']
    lines.append('</urlset>')
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines) + '\n')
    print('sitemap: %d 条' % len(items))


if __name__ == '__main__':
    main()
