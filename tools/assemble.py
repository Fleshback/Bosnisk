import sys, os
d = sys.argv[1]
src = open(os.path.join(d, 'index.html'), encoding='utf8').read()
head = src.split('<style>', 1)[0]
css = src.split('<style>', 1)[1].split('</style>', 1)[0]
# behold kun original-CSS (før extra.css ble lagt til) ved å kutte ved første linje av extra.css
extra = open(os.path.join(d, 'extra.css'), encoding='utf8').read()
first = extra.splitlines()[0]
if first in css: css = css.split(first, 1)[0]
markup = src.split('</style>', 1)[1].split('<script>', 1)[0]
out = head + '<style>' + css + extra + '</style>' + markup + '<script>\n' + open(os.path.join(d, 'script.js'), encoding='utf8').read() + '</script>\n'
open(os.path.join(d, 'index.html'), 'w', encoding='utf8').write(out)
print(len(out))
