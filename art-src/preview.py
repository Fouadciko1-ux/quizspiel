# Ebenen zu einer Vorschau zusammensetzen: python preview.py ordner ziel.png breite namen...
import sys
from PIL import Image
src, dst, w, *names = sys.argv[1:]; w = int(w); M = ('normal', 'happy', 'sad'); s = Image.new('RGB', (w * 3, w * len(names)), '#10204f')
for j, n in enumerate(names):
    for i, m in enumerate(M):
        for l in ('koerper', f'kopf-{m}', f'augen-{m}'): im = Image.open(f'{src}/{n}-{l}.png').convert('RGBA').resize((w, w), 3); s.paste(im, (i * w, j * w), im)
s.save(dst)
