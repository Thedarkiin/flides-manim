"""Where does each number come from? Every number of a deck (slides, speaker notes, words of the scenes) must have a source.

Usage:  python tools/trace.py <deck-folder>

  <deck>/facts/sources.txt     the documents that are true, one path or pattern per line, from the deck folder or absolute
                               (.pdf .md .txt .tex .csv .html .py ...); lines starting with # are ignored
  <deck>/facts/computed.csv    number,how        numbers computed for the talk, and how
  <deck>/facts/never.txt       patterns that must never appear (a client's name, an abandoned result), one per line

Writes <deck>/facts/traced.csv: each number, the slide it is on, its source, and the line of the source. READ IT ONCE before the talk:
a number found by chance in an unrelated line also passes. Numbers 0 to 5 are not checked, nor formulas, code, dates marked
class="date", and slide furniture (.kicker .num .k .sec-num). Exit code 1 when a number has no source or a forbidden pattern appears.
The idea and the file layout come from KraftDeck (github.com/adam04-D/kraftdeck, MIT).
"""
import csv
import glob
import os
import re
import sys
from html.parser import HTMLParser

SKIP_TAGS = {'script', 'style', 'svg'}
SKIP_CLASS = {'kicker', 'num', 'k', 'sec-num', 'date', 'token'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
FREE = {'0', '1', '2', '3', '4', '5'}
NUMBER = re.compile(r'(?<![\w.])\d+(?:\.\d+)?')


class Slides(HTMLParser):
    """The text of each slide, notes included."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.text, self.slide = [], {}, None

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        a = dict(attrs)
        cls = set((a.get('class') or '').split())
        skip = tag in SKIP_TAGS or bool(cls & SKIP_CLASS) or (tag == 'b' and self.stack and 'habit' in self.stack[-1][3])
        slide = a.get('id', '?') if 'step' in cls else None
        self.stack.append((tag, skip, slide, cls))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):      # tolerate an unclosed tag
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if any(s[1] for s in self.stack):
            return
        slide = next((s[2] for s in reversed(self.stack) if s[2]), None)
        if slide:
            self.text[slide] = self.text.get(slide, '') + data + ' '


def entries(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding='utf-8') as f:
        return [q.strip() for q in f if q.strip() and not q.lstrip().startswith('#')]


def plain(text, french):
    """30 000 and 30,000 -> 30000. In French, 0,65 -> 0.65."""
    text = re.sub(r'\\\(.*?\\\)|\\\[.*?\\\]', ' ', text, flags=re.S)
    text = re.sub(r'(?<=\d)[\u00a0\u202f\u2009](?=\d{3}(?!\d))', '', text)
    text = re.sub(r'(?<![\d.,])(\d{1,3})((?: \d{3})+)(?![\d])', lambda m: m[1] + m[2].replace(' ', ''), text)
    if french:
        return re.sub(r'(?<=\d),(?=\d)', '.', text)
    return re.sub(r'(?<=\d),(?=\d{3}(?!\d))', '', text)


def lines_of(path):
    if path.lower().endswith('.pdf'):
        try:
            from pypdf import PdfReader
        except ImportError:
            sys.exit('stop: %s is a PDF, install pypdf (pip install pypdf) or list a text version' % path)
        out = [('p.%d' % n, q) for n, page in enumerate(PdfReader(path).pages, 1) for q in (page.extract_text() or '').splitlines()]
        if not out:
            sys.exit('stop: no text in %s (a scan?); list a text version' % path)
        return out
    with open(path, encoding='utf-8', errors='replace') as f:
        return [('l.%d' % n, q) for n, q in enumerate(f, 1)]


def words_of_scenes(path):
    if not os.path.exists(path):
        return ''
    with open(path, encoding='utf-8') as f:
        src = f.read()
    blocks = re.findall(r'\bwords:\s*\{(.*?)\}\s*,\s*\n', src, flags=re.S)
    return ' '.join(m[1].replace('\\n', ' ') for b in blocks for m in re.findall(r"(['\"`])((?:\\.|(?!\1).)*)\1", b, flags=re.S))


def main(deck):
    index = os.path.join(deck, 'index.html')
    if not os.path.exists(index):
        sys.exit('stop: no index.html in %s' % deck)
    with open(index, encoding='utf-8') as f:
        html = f.read()
    french = re.search(r'<html[^>]*\blang="fr', html) is not None
    parser = Slides()
    parser.feed(html)
    text = parser.text
    scenes = words_of_scenes(os.path.join(deck, 'js', 'scenes.js'))
    if scenes:
        text['(scenes)'] = scenes
    facts = os.path.join(deck, 'facts')

    computed = {}
    if os.path.exists(os.path.join(facts, 'computed.csv')):
        with open(os.path.join(facts, 'computed.csv'), newline='', encoding='utf-8-sig') as f:
            computed = {plain((r.get('number') or '').strip(), french): r.get('how') or '' for r in csv.DictReader(f)}
    files = []
    for q in entries(os.path.join(facts, 'sources.txt')):
        found = [p for p in sorted(glob.glob(os.path.join(deck, q), recursive=True)) if os.path.isfile(p)]
        if not found:
            sys.exit('stop: facts/sources.txt names a file that does not exist: %s' % q)
        files += found
    source = [('%s %s' % (os.path.basename(p), where), plain(q, french), q.strip()) for p in files for where, q in lines_of(p)]

    traced, missing = [], []
    for slide, t in text.items():
        for n in sorted(set(NUMBER.findall(plain(t, french))), key=float):
            if n in FREE:
                continue
            exact = re.compile(r'(?<![\d.])%s(?!\d|\.\d)' % re.escape(n))
            hit = ('computed', computed[n]) if n in computed else next(((w, raw[:300]) for w, q, raw in source if exact.search(q)), None)
            (traced if hit else missing).append((n, slide) + (hit or ()))
    never = [(slide, m[0]) for pat in entries(os.path.join(facts, 'never.txt')) for slide, t in text.items() for m in re.finditer(pat, t, re.I)]

    if not files and not computed:
        print('NOT CHECKED: list the true documents in %s' % os.path.join(facts, 'sources.txt'))
        print('numbers of the deck: ' + (', '.join('%s (%s)' % m for m in missing) or 'none'))
        sys.exit(1 if missing or never else 0)
    os.makedirs(facts, exist_ok=True)
    with open(os.path.join(facts, 'traced.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        csv.writer(f).writerows([('number', 'slide', 'source', 'text')] + traced)
    print('%d numbers traced to %d document(s) and %d computed number(s): read facts/traced.csv once' % (len(traced), len(files), len(computed)))
    for n, slide in missing:
        print('  ! no source: %s on slide %s' % (n, slide))
    for slide, m in never:
        print('  ! forbidden: "%s" on slide %s' % (m, slide))
    sys.exit(1 if missing or never else 0)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf-8')
    main(sys.argv[1])
