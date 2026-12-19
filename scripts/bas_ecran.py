"""Pièces d'ardoise du bas de l'écran (Gemini, project-files cites-merveilles/ui/peint/07_bas_ecran.jpg), grille 3 × 3 sur
vert #00B140 : 3 tuiles carrées, emplacement de carte vide / éclairé, 2 pastilles rondes, onglet, filet. Détoure et écrit
src/assets/ui/bas_<nom>.webp à mi-taille ; tranches du border-image dans styles.css (--bas-*)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/07_bas_ecran.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
im = Image.open(src).convert('RGB'); W, H = im.size
a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1) * 0.9
rgba = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
rgba.putalpha(rgba.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
names = ['tuile', 'tuile2', 'tuile3', 'carte', 'carte_lueur', 'pastille', 'pastille2', 'onglet', 'filet']
for k, name in enumerate(names):
    i, j = divmod(k, 3)
    cell = rgba.crop((j * W // 3, i * H // 3, (j + 1) * W // 3, (i + 1) * H // 3))
    cell = cell.crop(cell.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    w, h = cell.width // 2, cell.height // 2
    cell.resize((w, h), Image.LANCZOS).save(f'{OUT}/bas_{name}.webp', quality=86)
    print(name, (w, h))
