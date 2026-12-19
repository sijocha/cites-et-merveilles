"""Livre des règles (JONATHAN 19/12 : « un esprit onglets dans un livre ») : ui/peint/01_livre.jpg sans le marque-page
qui traverse la page de droite. La page de droite est reprise en miroir de la page de gauche (symétrique autour du dos)
là où passe le ruban ; la queue du ruban, hors de la page, reste et semble glissée sous les feuilles.
Sortie : src/assets/ui/livre.webp (1344 × 756). Usage : python3 scripts/livre.py <chemin de 01_livre.jpg>"""
import sys
import cv2
import numpy as np

src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/01_livre.jpg'
im = cv2.imread(src).astype(np.float32)
SPINE, PAGE_R = 1343, 2163
b, g, r = im[..., 0], im[..., 1], im[..., 2]
rib = ((r - g) > 28) & ((r - b) > 40)
zone = np.zeros_like(rib)
zone[140:900, 1700:PAGE_R] = True
mask = (rib & zone).astype(np.uint8) * 255
mask = cv2.dilate(mask, np.ones((31, 31), np.uint8))
mask[:, PAGE_R:] = 0
mask[205:1285, 1352:PAGE_R - 6] = 255  # toute la page de droite, pour une texture d'un seul tenant
alpha = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 9)[..., None]
mir = im.copy()
w = PAGE_R - SPINE
mir[:, SPINE:PAGE_R] = im[:, SPINE - w:SPINE][:, ::-1]
out = im * (1 - alpha) + mir * alpha
out = cv2.resize(out, (1344, 756), interpolation=cv2.INTER_AREA)
cv2.imwrite('src/assets/ui/livre.webp', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
print('livre.webp')
