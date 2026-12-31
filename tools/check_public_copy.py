"""Check reader-facing copy offline. Research records and attribution are reviewed separately."""
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SKIP = {'_font-lab', '_redesign-demo', 'intre-site-audit', 'rct4-lab',
        'rct4-visual-diagnosis', 'tools', 'assets'}
RECORDS = {'standards', 'review', 'downloads', 'changelog', 'credits',
           'statement', 'about'}
ISSUE = re.compile(
    r'(?<![\dA-Z])(?:\d\d-[A-Z]{1,6}-(?:[A-Z0-9]+-)?\d{2,3}|DR-\d{3,})'
    r'|原文依据|工作假设表|候主理裁定|主理会话令|99-归档|定义规范副本\.yaml'
)


class Reader(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hidden = False
        self.hits = []

    def check(self, text):
        for hit in ISSUE.finditer(text):
            self.hits.append((self.getpos()[0] + text.count('\n', 0, hit.start()), hit[0]))

    def handle_starttag(self, tag, attrs):
        if tag in ('style', 'script'):
            self.hidden = True
        data = dict(attrs)
        for key in ('alt', 'aria-label', 'title'):
            self.check(data.get(key) or '')
        if tag == 'meta' and (data.get('property') in ('og:title', 'og:description')
                              or data.get('name') in ('description', 'twitter:title', 'twitter:description')):
            self.check(data.get('content') or '')

    def handle_endtag(self, tag):
        if tag in ('style', 'script'):
            self.hidden = False

    def handle_data(self, text):
        if not self.hidden:
            self.check(text)


def main():
    failures = []
    checked = 0
    for page in sorted(ROOT.rglob('*.html')):
        rel = page.relative_to(ROOT)
        if rel.parts[0] in SKIP | RECORDS or rel.parts[:2] in {
                ('3d-hero', 'archive'), ('3d-hero', 'test')}:
            continue
        reader = Reader()
        reader.feed(page.read_text(encoding='utf-8'))
        reader.close()
        checked += 1
        failures.extend(f'{rel.as_posix()}:{line} {term}' for line, term in reader.hits)
    for file in ['shared/glossary-data.js', 'schools/series.js']:
        for line, value in enumerate((ROOT / file).read_text(encoding='utf-8').splitlines(), 1):
            failures.extend(f'{file}:{line} {match[0]}' for match in ISSUE.finditer(value))
    for failure in failures:
        print(failure)
    print(f'检查 {checked} 个页面及 2 份动态文案，{len(failures)} 处需核对。署名、校核与存档页另作人工审阅。')
    return int(bool(failures))


if __name__ == '__main__':
    raise SystemExit(main())
