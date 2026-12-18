"""Plaques d'ardoise neutres (Gemini, project-files cites-merveilles/ui/peint/06_plaques.jpg) : 1 longue, 1 à médaillon,
1 moyenne, 3 petites sur vert #00B140. Détoure et écrit src/assets/ui/plaque_<nom>.webp à mi-taille (≈158 px de haut) ;
les tranches du border-image (styles.css, --pl-*) en dépendent."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/06_plaques.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1) * 0.9
rgba = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
rgba.putalpha(rgba.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
# boîtes approximatives (x0, y0, x1, y1) ; recadrées ensuite sur l'alpha
boxes = {'longue': (120, 130, 2570, 490), 'medaillon': (120, 580, 1340, 935), 'moyenne': (1340, 580, 2570, 935),
         'petite': (120, 1025, 900, 1385), 'petite2': (950, 1025, 1760, 1385), 'petite3': (1790, 1025, 2570, 1385)}
for name, box in boxes.items():
    cell = rgba.crop(box)
    cell = cell.crop(cell.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    w, h = cell.width // 2, cell.height // 2
    cell.resize((w, h), Image.LANCZOS).save(f'{OUT}/plaque_{name}.webp', quality=86)
    print(name, (w, h))
