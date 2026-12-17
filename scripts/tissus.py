"""Bandes de tissu peintes (Gemini, project-files cites-merveilles/ui/peint/04_tissus.jpg) : 4 lignes (rouille, vert, ocre, bleu)
× 3 colonnes (queue d'aronde à gauche, bouts carrés effilochés, bouts en biais). Détoure le vert #00B140 et écrit
src/assets/ui/onglet_<couleur>[_carre|_biais].webp, à 116 px de haut (les tranches du border-image dans styles.css en dépendent)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/04_tissus.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
im = Image.open(src).convert('RGB'); W, H = im.size
a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1) * 0.9
rgba = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
rgba.putalpha(rgba.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
colors = ['rouille', 'vert', 'ocre', 'bleu']; ends = ['', '_carre', '_biais']
for i, c in enumerate(colors):
    for j, e in enumerate(ends):
        cell = rgba.crop((j * W // 3, i * H // 4, (j + 1) * W // 3, (i + 1) * H // 4))
        cell = cell.crop(cell.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        h = 116; w = round(cell.width * h / cell.height)
        cell.resize((w, h), Image.LANCZOS).save(f'{OUT}/onglet_{c}{e}.webp', quality=88)
        print(c, e, cell.size, '→', (w, h))
