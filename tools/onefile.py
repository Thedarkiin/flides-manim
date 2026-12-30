"""Pack a deck into one HTML file to send: styles, fonts, scripts, pictures and clips are inside. It stays editable (E).

Usage:  python tools/onefile.py <deck-folder> <out.html>

Stops if a file is missing. Pictures loaded by a script (img/ in js/) are reported: they are not packed.
"""
import base64
import os
import re
import sys

KIND = {'.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg',
        '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml'}


def main(deck, out):
    def read(rel):
        with open(os.path.join(deck, rel), encoding='utf-8') as f:
            return f.read()

    def uri(rel):
        with open(os.path.join(deck, rel), 'rb') as f:
            return 'data:%s;base64,%s' % (KIND[os.path.splitext(rel)[1].lower()], base64.b64encode(f.read()).decode())

    def css(m):
        base = os.path.dirname(m[1])
        s = re.sub(r'url\(\s*["\']?(?!data:|#|https?:)([^"\')]+)["\']?\s*\)', lambda u: 'url("%s")' % uri(os.path.normpath(os.path.join(base, u[1]))), read(m[1]))
        assert '</style' not in s.lower(), m[1]
        return '<style>/* %s */\n%s</style>' % (m[1], s)

    loaded = []

    def js(m):
        s = re.sub(r'</(script)', r'<\\/\1', read(m[2]), flags=re.I)
        assert '<!--' not in s or m[2].endswith('tex-svg.js'), m[2] + ': write "<" + "!--" instead of "<!--"'      # it changes how a browser reads a script
        loaded.extend(re.findall(r'["\'](img/[^"\'\s]+\.\w+)["\']', s))
        return '<script%s>\n%s\n</script>' % (m[1] or '', s.replace('<!--', '<\\!--'))

    h = read('index.html')
    h = re.sub(r'(\s(?:src|data-src|poster))="(?!data:|https?:|js/)([^"#?]+\.(?:mp4|webm|mp3|jpe?g|png|gif|webp|svg))"', lambda m: '%s="%s"' % (m[1], uri(m[2])), h)
    left = [u for u in re.findall(r'<(?:img|video|source|audio|image)\b[^>]{0,200}?\s(?:src|data-src|href)="(?!data:|#)([^"]{1,120})"', re.sub(r'<!--.*?-->', '', h, flags=re.S))]
    h = re.sub(r'<link href="(css/[^"]+)" rel="stylesheet" ?/?>', css, h)
    h = re.sub(r'<script( id="[^"]+")? src="(js/[^"]+)"></script>', js, h)
    left += [u for u in re.findall(r'<(?:link|script)\b[^>\n]{0,80}\s(?:src|href)="((?:css|js)/[^"\n]+)"', h) if os.path.exists(os.path.join(deck, u))]
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(h)
    print('%s: %.1f MB' % (out, os.path.getsize(out) / 1e6))
    if left or loaded:
        print('NOT inside the file:', ', '.join(sorted(set(left + loaded))))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
