# Zuschneiden und als WebP speichern: python pack.py quellordner zielordner kantenlänge   (Stimmungen einer Figur behalten denselben Ausschnitt)
import sys, glob, os
from PIL import Image
src, dst, size = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(dst, exist_ok=True); sets = {}
for f in sorted(glob.glob(src + '/*.png')): sets.setdefault(os.path.basename(f)[:-4].split('-')[0], []).append(f)
for name, fs in sets.items():
    im = [Image.open(f).convert('RGBA') for f in fs]; bb = [i.getchannel('A').point(lambda a: 255 * (a > 12)).getbbox() for i in im]
    x0, y0, x1, y1 = min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb)
    if x0 == 0 or y0 == 0 or x1 == im[0].width or y1 == im[0].height: print('ragt aus dem Bild:', name)
    k = int(max(x1 - x0, y1 - y0) * 1.03); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; box = [round(cx - k / 2), round(cy - k / 2)]; box += [box[0] + k, box[1] + k]
    for f, i in zip(fs, im): i.crop(box).resize((size, size), Image.LANCZOS).save(f'{dst}/{os.path.basename(f)[:-4]}.webp', quality=86, alpha_quality=92, method=6)
