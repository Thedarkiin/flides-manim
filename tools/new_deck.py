"""Create a new deck: the Flides engine from its official starter kit, then this skill's template on top.

Usage:  python tools/new_deck.py <target-folder>
        (run from the skill folder; the target must not exist yet)

The Flides engine (js/flides.js, css/style.css, css/fonts.css, its PT Serif fonts, MathJax) is fetched from
https://github.com/nathanael-fijalkow/Flides (starter-kit/) rather than shipped here, because that repository
states no licence. Everything else (house style, camera, bar, checks, tools, fonts under the SIL OFL) comes from
template/. Needs internet once per deck; a deck is self-contained and works offline afterwards.
"""
import os
import shutil
import sys
import urllib.request

RAW = 'https://raw.githubusercontent.com/nathanael-fijalkow/Flides/master/starter-kit/'
ENGINE = ['js/flides.js', 'css/style.css', 'css/fonts.css', 'js/mathjax/tex-svg.js'] + [
    'css/fonts/pt-serif-latin%s-%s.woff2' % (ext, v)
    for ext in ('', '-ext') for v in ('400-normal', '400-italic', '700-normal', '700-italic')]


def main(target):
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if os.path.exists(target):
        sys.exit('stop: %s already exists; choose a new folder' % target)
    shutil.copytree(os.path.join(here, 'template'), target)
    for rel in ENGINE:
        dst = os.path.join(target, *rel.split('/'))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        try:
            with urllib.request.urlopen(RAW + rel, timeout=60) as r, open(dst, 'wb') as f:
                f.write(r.read())
        except Exception as e:
            shutil.rmtree(target)
            sys.exit('stop: could not fetch %s (%s); nothing was created' % (rel, e))
        print('fetched', rel)
    print('deck ready:', target)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
