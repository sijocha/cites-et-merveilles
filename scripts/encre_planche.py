"""Planche Gemini de traits d'encre (prompt N, ui/peint/14_traits_encre.jpg, 2688 × 1512 sur vert #00B140) :
chaque trait détouré en encre brune (et en version crème pour l'ardoise), rangé dans src/assets/ui/encre_<nom>.webp.
Les filets encre_1/2/3 remplacent les traits provisoires de scripts/traits_encre.py.
Usage : python3 scripts/encre_planche.py [chemin de la planche]"""
import sys
import numpy as np
from PIL import Image

src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/14_traits_encre.jpg'
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)  # vert franc = transparent, encre = opaque

INK, CREAM = (52, 34, 20), (233, 216, 178)
# (nom, boîte x0, y0, x1, y1 dans la planche)
PIECES = [
    ('1', 150, 185, 870, 285), ('2', 990, 185, 1700, 285), ('losange_filet', 1820, 180, 2530, 290),
    ('volutes', 150, 480, 870, 620), ('volutes2', 995, 480, 1690, 620), ('trait_courbe', 1955, 480, 2390, 620),
    ('ovale', 275, 775, 630, 980), ('coche', 870, 790, 1045, 960), ('croix', 1325, 810, 1470, 950),
    ('etoile', 1765, 795, 1905, 950), ('losange', 2205, 800, 2325, 955),
    ('coin_hg', 250, 1130, 480, 1350), ('coin_hd', 655, 1130, 880, 1350), ('coin_bg', 1120, 1130, 1340, 1350),
    ('coin_bd', 1515, 1130, 1745, 1350), ('accolade_g', 1995, 1130, 2075, 1350), ('accolade_d', 2335, 1130, 2410, 1350),
]


def cut(x0, y0, x1, y1, pad=6):
    al = alpha[y0:y1, x0:x1]
    ys, xs = np.where(al > 0.1)
    ya, yb, xa, xb = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    return al[ya:yb, xa:xb]


def save(al, name, ink):
    h, w = al.shape
    im = Image.new('RGBA', (w, h), ink + (0,))
    im.putalpha(Image.fromarray((al * 255).astype(np.uint8)))
    im.save(f'src/assets/ui/encre_{name}.webp', quality=90)


if __name__ == '__main__':
    for name, *box in PIECES:
        al = cut(*box)
        save(al, name, INK)
        if name in ('1', '2', 'losange_filet', 'volutes'):
            save(al, f'{name}_clair', CREAM)
        print(name, al.shape[::-1])
    # filet léger des lignes de liste : le filet simple, un peu plus pâle
    al = cut(*PIECES[0][1:]) * 0.75
    save(al, '3', INK)
    save(al, '3_clair', CREAM)
    # filet vertical (séparateurs de colonnes) : le filet simple pâle, tourné d'un quart de tour
    save(np.rot90(al), '3_v', INK)
    # ovale fermé (sélection des réglages) : l'ovale de la planche superposé à lui-même tourné d'un demi-tour, pour boucher l'ouverture
    ov = np.asarray(Image.open('src/assets/ui/encre_ovale.webp').convert('RGBA'))
    rot = np.rot90(ov, 2)
    ferme = ov.copy(); m = rot[..., 3] > ov[..., 3]; ferme[m] = rot[m]
    Image.fromarray(ferme, 'RGBA').save('src/assets/ui/encre_ovale_ferme.webp', quality=90)
