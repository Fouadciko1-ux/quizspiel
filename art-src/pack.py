# Zuschneiden und als WebP speichern: python pack.py quellordner zielordner kantenlänge   (Stimmungen einer Figur behalten denselben Ausschnitt)
import sys, glob, os
from PIL import Image, ImageEnhance, ImageFilter
def halo(i):  # Leuchten um die Augen
    A = i.getchannel('A'); i = ImageEnhance.Brightness(ImageEnhance.Color(i.convert('RGB')).enhance(1.55)).enhance(1.22); i.putalpha(A)
    a = i.filter(ImageFilter.GaussianBlur(i.width * .012)); b = i.filter(ImageFilter.GaussianBlur(i.width * .035)); o = Image.new('RGBA', i.size)
    for l, k in ((b, 1.1), (a, .7)): l = l.copy(); l.putalpha(l.getchannel('A').point(lambda v: min(255, int(v * k)))); o.alpha_composite(l)
    o.alpha_composite(i); return o
src, dst, size = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(dst, exist_ok=True); sets = {}
for f in sorted(glob.glob(src + '/*.png')): sets.setdefault(os.path.basename(f)[:-4].split('-')[0], []).append(f)
for name, fs in sets.items():
    im = [Image.open(f).convert('RGBA') for f in fs]; im = [halo(i) if '-augen' in f else i for f, i in zip(fs, im)]; bb = [i.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox() for i in im]
    x0, y0, x1, y1 = min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb)
    if x0 == 0 or y0 == 0 or x1 == im[0].width or y1 == im[0].height: print('ragt aus dem Bild:', name)
    k = int(max(x1 - x0, y1 - y0) * 1.03); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; box = [round(cx - k / 2), round(cy - k / 2)]; box += [box[0] + k, box[1] + k]
    for f, i in zip(fs, im): i.crop(box).resize((size, size), Image.LANCZOS).save(f'{dst}/{os.path.basename(f)[:-4]}.webp', quality=86, alpha_quality=92, method=6)
# Nur bei Figuren: Standbild für Listen und Höhe der Augen (Drehpunkt beim Blinzeln)
if any('-augen' in f for fs in sets.values() for f in fs):
    import json; eyes = {}
    for name in sorted(sets):
        L = lambda l: Image.open(f'{dst}/{name}-{l}.webp').convert('RGBA'); im = L('koerper'); im.alpha_composite(L('kopf-normal')); im.alpha_composite(L('augen-normal')); im.resize((160, 160), Image.LANCZOS).save(f'{dst}/{name}.webp', quality=86, method=6); eyes[name] = {}
        for m in ('normal', 'happy', 'sad'): b = L('augen-' + m).getchannel('A').point(lambda a: 255 * (a > 200)).getbbox(); eyes[name][m] = round((b[1] + b[3]) / 2 / size * 100, 1)
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../js/data/eyes.js'), 'w').write('// Höhe der Augen je Figur und Stimmung in Prozent. Erzeugt von art-src/pack.py\nexport const EYES = ' + json.dumps(eyes, separators=(',', ':')) + ';\n')
