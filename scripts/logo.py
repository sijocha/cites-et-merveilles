"""Logo du titre : détoure le vert #00B140 de project-files cites-merveilles/ui/peint/02_logo.jpg → src/assets/ui/logo.webp."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/02_logo.jpg'
out = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui', 'logo.webp')
a = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
green = g - np.maximum(r, b)  # fort sur le fond vert
alpha = np.clip(1 - (green - 40) / 60, 0, 1)
# retirer le liseré vert sur les bords semi-transparents
spill = np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1)
a[..., 1] -= spill * 0.9
img = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
img.putalpha(img.getchannel('A').filter(ImageFilter.GaussianBlur(0.6)))
img = img.crop(img.getbbox())
img.thumbnail((900, 900), Image.LANCZOS)
img.save(out, quality=88)
print(img.size)
