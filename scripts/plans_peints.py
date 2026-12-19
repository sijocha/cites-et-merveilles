"""Plans de l'architecte peints sur parchemin (Gemini, prompt O, pastilles d'étapes incluses) :
ui/peint/13_plan_<merveille>.jpg → src/assets/plans/<merveille>_peint.webp (768 px de large).
Le fond blanc autour du parchemin (relié aux bords de l'image) devient transparent, puis l'image est recadrée au parchemin.
Usage : python3 scripts/plans_peints.py [dossier des images peintes]"""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

src = Path(sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint')
for m in ('jardins', 'phare', 'necropole', 'colosse'):
    f = src / f'13_plan_{m}.jpg'
    if not f.exists():
        continue
    rgb = np.array(Image.open(f).convert('RGB')).astype(np.int16)
    lo, hi = rgb.min(2), rgb.max(2)
    blanc = ((lo > 232) & (hi - lo < 14)).astype(np.uint8)
    # seul le blanc relié aux bords est du fond (le parchemin clair au centre reste opaque)
    n, lab = cv2.connectedComponents(blanc, connectivity=4)
    bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bord)).astype(np.uint8)
    fond = cv2.morphologyEx(fond, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # bord doux : distance au fond sur 3 px, et le halo clair restant est assombri vers le papier
    d = cv2.distanceTransform(1 - fond, cv2.DIST_L2, 3)
    a = np.clip(d / 3.0, 0, 1)
    ys, xs = np.where(a > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([rgb.astype(np.uint8), (a * 255).astype(np.uint8)])[y0:y1, x0:x1]
    im = Image.fromarray(rgba, 'RGBA')
    w = 768
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'src/assets/plans/{m}_peint.webp', quality=86)
    print(m, im.size, 'fond', round(fond.mean() * 100, 1), '%')
