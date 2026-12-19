"""Grande plaque d'ardoise des fenêtres (Gemini, prompt Q, ui/peint/16_plaque_fenetre.jpg, 16:9) : détoure le vert, recadre
à la plaque et écrit src/assets/ui/plaque_fenetre.webp à mi-taille. Utilisée en border-image (tranches 95) : les coins
coupés et les volutes d'or gardent leur forme, le centre d'ardoise s'étire."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/16_plaque_fenetre.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
a = np.asarray(Image.open(src).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1) * 0.9
rgba = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
rgba.putalpha(rgba.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
rgba = rgba.crop(rgba.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
out = rgba.resize((rgba.width // 2, rgba.height // 2), Image.LANCZOS)
out.save(f'{OUT}/plaque_fenetre.webp', quality=88); print(out.size)
