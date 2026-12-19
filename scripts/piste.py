"""Piste militaire peinte (Gemini, project-files cites-merveilles/ui/peint/08_piste_militaire.jpg, 9:16) : détoure le vert
et écrit src/assets/ui/piste_militaire.webp à mi-taille. Tranches du border-image (styles.css) : haut 95, bas 100, côtés 65 ;
le milieu (la rainure) s'étire, le trait central reste au milieu."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/08_piste_militaire.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1) * 0.9
rgba = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
rgba.putalpha(rgba.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
rgba = rgba.crop(rgba.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
out = rgba.resize((rgba.width // 2, rgba.height // 2), Image.LANCZOS)
out.save(f'{OUT}/piste_militaire.webp', quality=86); print(out.size)
