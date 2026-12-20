"""Planche Gemini de traits au pinceau et au crayon (prompt R bis, ui/peint/18_traits_pinceau.jpg, 2688 × 1512 sur vert #00B140).
Remplace les filets trop propres de la planche N (encre_1/2/3, coche, croix, étoile, trait courbe) et ajoute les ratures.
Les ornements de la planche N (volutes, ovales, coins, accolades, losanges) restent ceux de scripts/encre_planche.py.
Usage : python3 scripts/encre_pinceau.py [chemin de la planche]"""
import sys
import numpy as np
from PIL import Image

src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/18_traits_pinceau.jpg'
img = Image.open(src).convert('RGB')
K = img.width / 2576  # boîtes relevées sur l'aperçu de 2576 px de large
a = np.asarray(img).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 30) / 55, 0, 1)  # vert franc = transparent ; encre sèche = semi-transparente

INK, CREAM = (46, 30, 18), (233, 216, 178)
# (nom, boîte x0, y0, x1, y1 sur l'aperçu)
PIECES = [
    ('1', 950, 140, 1625, 220),          # trait de pinceau moyen, attaque chargée, fin effilée
    ('pinceau_fin', 150, 140, 825, 215),  # trait fin ondulé
    ('pinceau_sec', 1745, 135, 2420, 230),  # gros trait au pinceau sec
    ('2', 150, 335, 1200, 400),          # double filet (pinceau + plume)
    ('2b', 1375, 330, 2425, 400),
    ('3', 155, 505, 1195, 550),          # trait de crayon (lignes de liste)
    ('3b', 1380, 500, 2415, 545),
    ('v', 1260, 590, 1315, 965),         # trait vertical
    ('rature_barre', 195, 965, 470, 1090), ('rature', 740, 980, 1125, 1075),
    ('rature_double', 1395, 965, 1670, 1090), ('rature_zigzag', 1935, 985, 2375, 1065),
    ('coche', 250, 1165, 415, 1325), ('croix', 670, 1180, 800, 1310), ('etoile', 1055, 1165, 1185, 1325),
    ('volute_pinceau', 1445, 1195, 1675, 1290), ('trait_courbe', 1935, 1195, 2345, 1295),
]


def cut(x0, y0, x1, y1, pad=6):
    x0, y0, x1, y1 = (round(v * K) for v in (x0, y0, x1, y1))
    al = alpha[y0:y1, x0:x1]
    ys, xs = np.where(al > 0.12)
    ya, yb, xa, xb = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    return al[ya:yb, xa:xb]


def save(al, name, ink):
    h, w = al.shape
    im = Image.new('RGBA', (w, h), ink + (0,))
    im.putalpha(Image.fromarray((np.clip(al, 0, 1) * 255).astype(np.uint8)))
    im.save(f'src/assets/ui/encre_{name}.webp', quality=90)


if __name__ == '__main__':
    cuts = {}
    for name, *box in PIECES:
        cuts[name] = al = cut(*box)
        out = {'v': '3_v'}.get(name, name)
        save(al, out, INK)
        print(out, al.shape[::-1])
    for name in ('1', '2', '3'):
        save(cuts[name], f'{name}_clair', CREAM)
