"""Portraits des architectes (Gemini, project-files cites-merveilles/ui/peint/19_portraits.jpg, prompt S) : 2 lignes × 4
tableaux 3:4 sur vert #00B140. Repère chaque tableau par les bandes vertes qui les séparent, le recadre en 3:4 (sans bord vert)
et écrit src/assets/ui/portrait_<n>.webp (n = 1..8, 480 × 640) et portrait_<n>_mini.webp (carré de 160 px cadré sur le visage,
pour les médaillons ronds)."""
import sys, os
import numpy as np
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/19_portraits.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
paint = (g - np.maximum(r, b)) < 45  # tout ce qui n'est pas le vert

def runs(profile, minlen):
    """Plages consécutives où le profil (part de peinture par ligne/colonne) dépasse 30 %."""
    on = profile > 0.3; out = []; start = None
    for i, v in enumerate(list(on) + [False]):
        if v and start is None: start = i
        if not v and start is not None:
            if i - start >= minlen: out.append((start, i))
            start = None
    return out

rows = runs(paint.mean(axis=1), im.height // 8)
if len(rows) != 2: sys.exit(f'{len(rows)} rangées trouvées au lieu de 2')
n = 0
for y0, y1 in rows:
    cols = runs(paint[y0:y1].mean(axis=0), im.width // 16)
    if len(cols) != 4: sys.exit(f'{len(cols)} colonnes trouvées au lieu de 4 (rangée {y0}-{y1})')
    for x0, x1 in cols:
        n += 1
        m = 6  # rogne le liseré d'antialiasing contre le vert
        x0, x1, ty0, ty1 = x0 + m, x1 - m, y0 + m, y1 - m
        w, h = x1 - x0, ty1 - ty0
        if w / h > 3 / 4:  # trop large : on garde le centre
            nw = round(h * 3 / 4); x0 += (w - nw) // 2; x1 = x0 + nw
        else:  # trop haut : on garde le haut (la tête)
            ty1 = ty0 + round(w * 4 / 3)
        cell = im.crop((x0, ty0, x1, ty1))
        cell.resize((480, 640), Image.LANCZOS).save(f'{OUT}/portrait_{n}.webp', quality=86)
        # médaillon : carré sur le haut du buste (visage dans le tiers supérieur, cadré au prompt)
        cw = cell.width; s = round(cw * 0.86); left = (cw - s) // 2; top = round(cell.height * 0.06)
        cell.crop((left, top, left + s, top + s)).resize((160, 160), Image.LANCZOS).save(f'{OUT}/portrait_{n}_mini.webp', quality=86)
        print(n, (x0, ty0, x1, ty1))
