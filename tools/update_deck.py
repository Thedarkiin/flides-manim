"""Bring an older deck up to date with this skill: page editor (E), presenter window (S), latest fixes and checks.

Usage:  python tools/update_deck.py <deck-folder>

Replaces the shared layer only. Never touched: the slides, css/deck.css, js/scenes.js, js/figures*, art, media, img, facts.
In index.html it only adds the missing <script> line. Every file it replaces is first copied to <deck>/before-update/.
Then open check.html: a deck made with a much older layer can need a small correction in its css/deck.css.
"""
import filecmp
import os
import re
import shutil
import sys

KEEP = {'css/deck.css', 'js/scenes.js', 'index.html'}
LINE = '<script src="js/edit.js"></script>             <!-- E: change texts, fonts, colours, notes in the page, then save -->\n'


def main(deck):
    src = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'template')
    page = os.path.join(deck, 'index.html')
    if not os.path.exists(page):
        sys.exit('stop: %s has no index.html' % deck)
    html = open(page, encoding='utf-8').read()
    if 'js/versions.js' not in html or 'js/presenter.js' not in html:
        sys.exit('stop: this deck does not load js/versions.js and js/presenter.js; it was not made with this layer (a one-file deck is updated from its folder)')
    old = os.path.join(deck, 'before-update')
    if os.path.exists(old):
        sys.exit('stop: %s exists already; look at it, then move it away' % old)
    todo = [os.path.relpath(os.path.join(d, f), src).replace(os.sep, '/') for top in ('js', 'css') for d, _, fs in os.walk(os.path.join(src, top)) for f in fs]
    todo = [r for r in todo + ['check.html', 'scenes.html'] if r not in KEEP]
    done = 0
    for rel in todo:
        a, b = os.path.join(src, *rel.split('/')), os.path.join(deck, *rel.split('/'))
        if os.path.exists(b) and filecmp.cmp(a, b, shallow=False):
            continue
        if rel == 'scenes.html' and os.path.exists(b) and 'css/kraft.css' in open(b, encoding='utf-8').read():
            continue                                            # the template's page has the other look
        if os.path.exists(b):
            c = os.path.join(old, *rel.split('/'))
            os.makedirs(os.path.dirname(c), exist_ok=True)
            shutil.copyfile(b, c)
        os.makedirs(os.path.dirname(b), exist_ok=True)
        shutil.copyfile(a, b)
        done += 1
        print('updated', rel)
    if 'js/edit.js' not in html:
        os.makedirs(old, exist_ok=True)
        shutil.copyfile(page, os.path.join(old, 'index.html'))
        html, n = re.subn(r'(<script src="js/presenter\.js"></script>[^\n]*\n)', lambda m: m[1] + LINE, html, count=1)
        if not n:
            sys.exit('stop: add this line after js/presenter.js in index.html:\n' + LINE)
        with open(page, 'w', encoding='utf-8', newline='\n') as f:
            f.write(html)
        done += 1
        print('updated index.html (one line)')
    print('%d file(s) changed; the old ones are in %s' % (done, old) if done else 'already up to date')


if __name__ == '__main__':
    if len(sys.argv) != 2 or sys.argv[1].startswith('-'):
        sys.exit(__doc__)
    main(sys.argv[1])
