"""Bannières peintes (Gemini, project-files cites-merveilles/ui/peint/05_bannieres.jpg) : 2 lignes × 4 bannières crème sur
hampe de bois à embouts de laiton. Détoure le vert #00B140 et écrit src/assets/ui/banniere_<n>.webp (n = 1..8, 360 px de haut)
et banniere_<n>_tissu.png (masque du tissu, sans la hampe ni ses embouts : sert à teinter la bannière à la couleur de la terre)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/05_bannieres.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
im = Image.open(src).convert('RGB'); W, H = im.size
a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1) * 0.9
# tissu = clair et peu saturé (la hampe est brune, les embouts de laiton jaunes et saturés)
cloth = alpha * np.clip(((r + g + b) / 3 - 120) / 40, 0, 1) * np.clip(1 - ((r - b) - 70) / 30, 0, 1)
rgba = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
rgba.putalpha(rgba.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
mask = Image.fromarray((cloth * 255).astype('uint8'), 'L').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
n = 0
for i in range(2):
    for j in range(4):
        n += 1
        box = (j * W // 4, i * H // 2, (j + 1) * W // 4, (i + 1) * H // 2)
        cell, m = rgba.crop(box), mask.crop(box)
        bb = cell.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        cell, m = cell.crop(bb), m.crop(bb)
        # sous la hampe, tout le tissu (filets et coutures compris) se teinte : masque = alpha
        y0 = round(cell.height * 0.13)
        m.paste(cell.getchannel('A').crop((0, y0, cell.width, cell.height)), (0, y0))
        h = 360; w = round(cell.width * h / cell.height)
        cell.resize((w, h), Image.LANCZOS).save(f'{OUT}/banniere_{n}.webp', quality=88)
        mm = Image.new('RGBA', (w, h), (0, 0, 0, 0)); mm.putalpha(m.resize((w, h), Image.LANCZOS))
        mm.save(f'{OUT}/banniere_{n}_tissu.png', optimize=True)
        print(n, cell.size, '→', (w, h))
