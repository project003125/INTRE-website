#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""生成 sitemap.xml —— 收录带站点导航的页面和独立专题，排除跳转与 noindex 页面。

    python tools/gen_sitemap.py

URL 形如 https://project003125.github.io/INTRE-website/<相对路径>，
目录页统一到 /dir/ 形式。lastmod 取该文件最后一次 git 提交日期。
"""
import datetime
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://project003125.github.io/INTRE-website/'
SKIP_DIRS = ('_font-lab', '_redesign-demo', 'rct4-lab', 'intre-site-audit', 'rct4-visual', 'rct4-visual-diagnosis',
             'tools', '.git', 'node_modules')


# 独立阅读器、学习台和 3D 页面有自己的导航结构。
STANDALONE_PAGES = {
    '03-a-07/animation.html', '03-a-07/lecture.html', '03-a-07/read.html',
    '03-a-07/script.html', 'compare/learn.html', '3d-hero/pages/3d-hero.html',
}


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
        if out:
            return out
    except Exception:
        pass
    return datetime.date.fromtimestamp(os.path.getmtime(os.path.join(ROOT, path))).isoformat()


def main():
    items = []
    for page in sorted(pages()):
        with open(os.path.join(ROOT, page), encoding='utf-8') as fh:
            body = fh.read()
        if page not in STANDALONE_PAGES and '<nav class="site-nav">' not in body:
            continue
        if re.search(r'http-equiv=["\']?refresh', body, re.I):
            continue
        m = re.search(r'<meta name="robots" content="([^"]*)"', body)
        if m and 'noindex' in m.group(1):
            continue
        if page == 'index.html':
            url = BASE
        elif page.endswith('/index.html'):
            # 目录页收敛到 /dir/ 形式
            url = BASE + page[:-len('index.html')]
        else:
            # 普通页（textbook/ch01.html、verify/01-xxx.html）保留完整文件名。
            # 旧写法对所有页都截掉 len('index.html')=10 个字符，导致章节页被截成
            # /textbook/ 或 /textbook，29 个章节挤成 30 条重复 URL，verify 页也被截断。
            url = BASE + page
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
