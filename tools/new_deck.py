"""Create a new deck: the Flides engine from its official starter kit, then this skill's template on top.

Usage:  python tools/new_deck.py <target-folder> [--look bold|kraft] [--example explain|pitch] [--engine <existing-deck>]
        (run from the skill folder; the target must not exist yet)

By default the deck is empty: the machinery, no subject. --look bold (default) is css/bold.css, full 16:9 slides;
--look kraft is css/kraft.css, warm paper after KraftDeck. --example copies one of examples/ instead, to see how a finished
deck is built: never start a real deck from it, its subject, order and colours belong to its own case.

The Flides engine (js/flides.js, css/style.css, css/fonts.css, its PT Serif fonts, MathJax) is fetched from
https://github.com/nathanael-fijalkow/Flides (starter-kit/) at a fixed version (MIT, now in flides_engine) rather
than shipped here. Everything else (house style, camera, bar, checks, tools, fonts under the SIL OFL) comes from
template/. Needs internet once per deck, or none with --engine, which copies the engine from
a deck already on the machine. A deck is self-contained and works offline afterwards.
"""
import os
import shutil
import sys
import urllib.request

# Exact versions, never "the latest": the engine moved to another repository once, and an untested change would reach every new deck.
# To move to a newer one: change the first line, create both examples, open their check.html, then try the keys and the editor.
RAW = ['https://raw.githubusercontent.com/nathanael-fijalkow/Flides/a9cae7f0470338c98cb51a030b9caf3427b2c452/starter-kit/',             # the version this skill is tested with
       'https://raw.githubusercontent.com/nathanael-fijalkow/flides_engine/117e4079706be617a32a2e548a7aed23ecdec9bd/starter-kit/']      # its new home, used if the first is gone
ENGINE = ['js/flides.js', 'css/style.css', 'css/fonts.css', 'js/mathjax/tex-svg.js'] + [
    'css/fonts/pt-serif-latin%s-%s.woff2' % (ext, v)
    for ext in ('', '-ext') for v in ('400-normal', '400-italic', '700-normal', '700-italic')]


LOOK = {'bold': 'data-width="2400" data-height="1350" data-max-scale="8"', 'kraft': 'data-width="1400" data-height="1120" data-max-scale="4"'}


def relook(path, look):
    with open(path, encoding='utf-8') as f:
        html = f.read()
    html = html.replace('css/bold.css', 'css/%s.css' % look).replace(LOOK['bold'], LOOK[look])
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)


def fetch():
    """All the engine's files from one version, before anything is created."""
    why = ''
    for base in RAW:
        try:
            got = {}
            for rel in ENGINE:
                with urllib.request.urlopen(base + rel, timeout=60) as r:
                    got[rel] = r.read()
            print('engine fetched from', '/'.join(base.split('/')[3:6]))
            return got
        except Exception as e:
            why = '%s: %s' % (base + rel, e)
    sys.exit('stop: could not fetch the Flides engine (%s); nothing was created. Offline: --engine <existing-deck>' % why)


def main(target, engine=None, look=None, example=None):
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if os.path.exists(target):
        sys.exit('stop: %s already exists; choose a new folder' % target)
    src = os.path.join(here, 'examples', example) if example else None
    if src and not os.path.isdir(src):
        sys.exit('stop: no example called %s; there are: %s' % (example, ', '.join(sorted(os.listdir(os.path.join(here, 'examples'))))))
    if look and example:
        sys.exit('stop: an example has its own look; drop --look')
    look = look or ('kraft' if example == 'explain' else 'bold')
    if look not in LOOK:
        sys.exit('stop: --look is bold or kraft')
    if engine:
        lost = [rel for rel in ENGINE if not os.path.exists(os.path.join(engine, *rel.split('/')))]
        if lost:
            sys.exit('stop: %s has no %s; nothing was created' % (engine, ', '.join(lost)))
    got = None if engine else fetch()
    shutil.copytree(os.path.join(here, 'template'), target)
    if src:
        shutil.rmtree(os.path.join(target, 'facts'))
        shutil.copytree(src, target, dirs_exist_ok=True)
    else:
        relook(os.path.join(target, 'index.html'), look)
    relook(os.path.join(target, 'scenes.html'), look)
    for rel in ENGINE:
        dst = os.path.join(target, *rel.split('/'))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if engine:
            shutil.copyfile(os.path.join(engine, *rel.split('/')), dst)
            continue
        with open(dst, 'wb') as f:
            f.write(got[rel])
    print('deck ready:', target)


if __name__ == '__main__':
    args, opt = sys.argv[1:], {}
    while len(args) >= 3 and args[-2] in ('--engine', '--look', '--example'):
        opt[args[-2][2:]] = args[-1]
        args = args[:-2]
    if len(args) != 1 or args[0].startswith('-'):
        sys.exit(__doc__)
    main(args[0], **opt)
