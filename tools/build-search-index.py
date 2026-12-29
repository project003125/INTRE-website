#!/usr/bin/env python3
"""生成全站检索索引 shared/search-index.js

用法：python tools/build-search-index.py [--check]
  --check  比对索引与当日生成结果，过期则退出码 1（用于提交前自检）

索引结构：
  window.INTRE_SEARCH = {
    v: 版本串,                      // 生成日期，同时用于 ?v= 缓存
    pages: [{u,t,s}],               // 页面：地址 / 标题 / 摘要
    secs:  [{u,t,h,a,x}]            // 章节：地址 / 页面标题 / 章节标题 / 锚点 / 正文片段
  }
"""
import json
import re
import sys
from datetime import date, datetime
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'shared' / 'search-index.js'

SKIP_DIRS = ('_redesign-demo', '_font-lab', 'intre-site-audit', 'rct4-lab',
             'rct4-visual-diagnosis', 'assets', '3d-hero/archive', '3d-hero/test')
SKIP_FILES = {'downloads/files/compare-offline.html', 'silicon/icre/index.html', '03-a-07/animation.html'}   # 演示页（动画/语音载荷），不进检索
BLOCK_TAGS = {'p', 'li', 'td', 'th', 'dd', 'dt', 'blockquote', 'figcaption',
              'h1', 'h2', 'h3', 'h4', 'div', 'section', 'article'}
SKIP_TAGS = {'script', 'style', 'nav', 'footer', 'svg', 'noscript', 'template'}


def skipped(rel: str) -> bool:
    return rel in SKIP_FILES or any(rel.startswith(d + '/') for d in SKIP_DIRS)


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ''
        self.in_title = False
        self.depth_skip = 0
        self.blocks = []          # [(tag, text, id)]
        self.buf = []
        self.cur_tag = None
        self.cur_id = None
        self.heading_stack = []
        self.main_depth = 0
        self.seen_main = False
        self.cur_heading = ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag in SKIP_TAGS:
            self.depth_skip += 1
            return
        if tag == 'main':
            self.seen_main = True
            self.main_depth += 1
        if self.depth_skip:
            return
        if tag in ('h1', 'h2', 'h3', 'h4'):
            self.flush()
            self.cur_heading = ''
            self.cur_tag = tag
            self.cur_id = a.get('id', '')
        elif tag in BLOCK_TAGS:
            self.flush()
            self.cur_tag = tag
            self.cur_id = a.get('id', '')
        if tag == 'br':
            self.buf.append(' ')

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag in SKIP_TAGS:
            self.depth_skip = max(0, self.depth_skip - 1)
            return
        if tag == 'main':
            self.main_depth = max(0, self.main_depth - 1)
        if self.depth_skip:
            return
        if tag in ('h1', 'h2', 'h3', 'h4') or tag in BLOCK_TAGS:
            self.flush()

    def handle_data(self, data):
        if self.in_title:
            self.title += data
            return
        if self.depth_skip:
            return
        if self.seen_main and self.main_depth == 0:
            return
        self.buf.append(data)

    def flush(self):
        text = re.sub(r'\s+', ' ', ''.join(self.buf)).strip()
        self.buf = []
        if text:
            self.blocks.append((self.cur_tag or 'p', text, self.cur_id or ''))
        self.cur_id = ''

    def close(self):
        super().close()
        self.flush()


NOISE_PREFIX = ('跳转到主要内容', '跳到主要内容', '跳至主要内容', '跳转到主内容',
                '返回顶部', '返回目录', '返回首页', '← 返回', '←')


def strip_noise(text: str) -> str:
    """去掉无障碍跳转链接、返回条等粘在段首的噪声。"""
    t = text.strip()
    changed = True
    while changed:
        changed = False
        for n in NOISE_PREFIX:
            if t.startswith(n):
                t = t[len(n):].lstrip(' ·|/—-、,，')
                changed = True
    return t.strip()


def is_prose(text: str) -> bool:
    """滤掉跳转链接、目录、返回条这类非正文块，避免变成页面摘要。"""
    t = text.strip()
    if len(t) < 40:
        return False
    if t.startswith(('←', '→', '跳转', '目录', '返回')):
        return False
    if '跳转到主要内容' in t:
        return False
    return True


def hub_sections(raw, title):
    """Index routable panels, arguments, studies, case steps and lessons."""
    desc = re.search(r'<meta name="description" content="([^"]+)"', raw)
    cards = re.findall(r'<a [^>]*href="#(part-\d\d)"[^>]*>(.*?)</a>', raw, re.S)
    panels = re.findall(r'class="hub-part" id="(part-\d\d)" data-name="([^"]+)"', raw)
    sections = []
    if 'class="page-wrap" data-page="index"' in raw:
        chapters = re.findall(r'<article class="chapter" id="(ch-[^"]+)"[^>]*>(.*?)</article>', raw, re.S)
        for anchor, chapter in chapters:
            if anchor.endswith('-quiz'):
                continue
            heading = re.search(r'<h1[^>]*>(.*?)</h1>', chapter, re.S)
            if not heading:
                continue
            label = re.sub(r'<[^>]+>', '', heading[1]).strip()
            plain = ' '.join(re.sub(r'<[^>]+>', ' ', chapter).split())
            sections.append(dict(u='compare/learn.html', t=title, h=label,
                                 a='#'+anchor, x=anchor[3:].upper()+' '+plain[:230]))
        if len(sections) != 41:
            raise ValueError('学习台章节缺失')
        return dict(u='compare/learn.html', t=title, s=desc[1] if desc else ''), sections
    for anchor, name in panels:
        candidates = [re.sub(r'<[^>]+>', ' ', body) for key, body in cards if key == anchor and name in body]
        text = ' '.join(max(candidates, key=len, default=name).split())
        sections.append(dict(u='compare/learn.html', t=title, h=name, a='#'+anchor, x=text))
    chapter_sections = re.compile(
        r'<(?:section|article)\b[^>]*\bid="((?:logic|basis|step|ch-[a-z]+)-\d{2})"[^>]*>'
        r'(.*?)<h2[^>]*>(.*?)</h2>(.*?)</(?:section|article)>', re.S)
    for anchor, label, heading, body in chapter_sections.findall(raw):
        lead = re.search(r'<p\b[^>]*>(.*?)</p>', body, re.S)
        excerpt = label + ' ' + (lead[1] if lead else '')
        text = ' '.join(re.sub(r'<[^>]+>', ' ', excerpt).split())
        sections.append(dict(u='compare/learn.html', t=title, h=heading,
                             a='#'+anchor, x=anchor.upper() + ' ' + text[:230]))
    if not panels:
        raise ValueError('未识别学习台主题')
    return dict(u='compare/learn.html', t=title, s=desc[1] if desc else ''), sections


def build_page(path: Path, rel: str):
    raw = path.read_text(encoding='utf-8', errors='ignore')
    if re.search(r'http-equiv=["\']?refresh', raw, re.I):
        return None, []   # 旧地址跳转页不进索引
    p = PageParser()
    p.feed(raw)
    p.close()
    title = re.sub(r'\s+', ' ', p.title).strip().removeprefix('INTRE · ')
    page_title = title.split(' · ')[0].strip()
    if rel == 'compare/learn.html':
        return hub_sections(raw, title)
    if not page_title:
        for tag, text, _ in p.blocks:
            if tag == 'h1':
                page_title = text
                break
    secs = []
    cur_h, cur_a, cur_parts = '', '', []
    budget = 0
    summary = ''

    def push():
        nonlocal cur_h, cur_a, cur_parts, budget
        if not cur_parts:
            return
        text = strip_noise(re.sub(r'\s+', ' ', ' '.join(cur_parts)))
        if len(text) < 30:
            return
        # 展示层按需截断，检索需要全文：摘录过短会让 220 字之外的关键词漏召回
        # （实测「工作记忆」在 4 页正文中因落在 220 字之外而 0 命中）
        secs.append({'u': rel, 't': page_title, 'h': cur_h, 'a': cur_a, 'x': text[:1000]})
        cur_parts, budget = [], 0

    for tag, text, cid in p.blocks:
        if tag in ('h1', 'h2', 'h3', 'h4'):
            push()
            # 短段与下文合并时，保留已有的章节锚点，避免被无锚点的小标题覆盖。
            if not (cur_parts and cur_a and not cid):
                cur_h = text[:80]
                cur_a = ('#' + cid) if cid else ''
            if tag in ('h2', 'h3'):
                continue
        if not summary and is_prose(text):
            summary = text[:140]
        if budget > 1200:
            push()
            cur_a = cur_a  # 续段沿用同一标题
        cur_parts.append(text)
        budget += len(text)
    push()
    return {'u': rel, 't': page_title, 's': summary}, secs


def main():
    check = '--check' in sys.argv
    pages, secs = [], []
    seen = set()
    for f in sorted(ROOT.rglob('*.html')):
        rel = f.relative_to(ROOT).as_posix()
        if skipped(rel):
            continue
        try:
            pg, sc = build_page(f, rel)
        except Exception as e:
            print('skip', rel, e)
            continue
        if not pg or not pg['t']:
            continue
        pages.append(pg)
        for s in (sc if rel == 'compare/learn.html' else sc[:30]):
            if s['x'] in seen:
                continue
            seen.add(s['x'])
            secs.append(s)

    payload = {'v': date.today().strftime('%Y%m%d'), 'pages': pages, 'secs': secs}
    js = ('/* 全站检索索引 · 由 tools/build-search-index.py 生成 · '
          f'{payload["v"]} · {len(pages)} 页 / {len(secs)} 段 */\n'
          'window.INTRE_SEARCH=' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n')

    if check:
        if not OUT.exists():
            print('索引不存在，请先运行 tools/build-search-index.py')
            return 1
        old = OUT.read_text(encoding='utf-8')
        if old == js:
            print('索引最新')
            return 0
        print('索引已过期，请重新生成')
        return 1

    OUT.write_text(js, encoding='utf-8')
    print(f'页面 {len(pages)} · 章节 {len(secs)} · {OUT.stat().st_size/1024:.0f}KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
