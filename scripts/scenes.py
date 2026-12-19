"""Ancre les merveilles dans les décors : une scène par paire biome × merveille.

Usage : python3 scripts/scenes.py <dossier cites-merveilles/> [biome/merveille ...]
Dépendances : numpy, Pillow, opencv-python-headless.

À lancer après scripts/calques.py et scripts/biomes.py (il relit les WebP qu'ils ont écrits).

Pour chaque paire qui a son image d'ambiance (la merveille achevée, peinte dans le décor :
biomes/<b>/<b>_01_ambiance.jpg pour la merveille du biome, biomes/<b>/ambiances/<b>_<m>.jpg sinon),
on écrit dans src/assets/scenes/<b>_<m>/ :

- esplanade.webp : l'ambiance dont on a retiré la merveille. L'esplanade reste telle que l'image
  l'a peinte (bords fondus dans le terrain, marches, lumière) ; sous l'emprise de la merveille on remet
  le socle des calques, à la lumière du biome ; au-dessus, le décor vide. C'est l'image de départ.
- finale.webp : l'ambiance elle-même, montrée quand la merveille est achevée (sauf si FINALE_NON).
- <calque>.webp : chaque calque de la merveille recoloré à la lumière du biome (correspondance
  d'histogramme entre la pile des calques et la merveille peinte dans l'ambiance).
- chantier_<calque>.webp : le même bloc « en construction » (bas monté, haut en échafaudage),
  posé à la place du bloc visé.
- scene.json : place du cadre des merveilles dans le décor pour cette paire (PLACES), boîte de
  l'esplanade et de la finale (pixels du décor).

Les blocs en construction neutres (sans biome) vont dans src/assets/merveilles/<m>/chantier_<calque>.webp.
Les deux images de scène sont fondues sur leurs bords : hors de la merveille, l'ambiance et le décor
sont presque identiques, la jointure ne se voit pas.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

RACINE = Path(__file__).resolve().parent.parent
MERV = RACINE / 'src' / 'assets' / 'merveilles'
BIOMES = RACINE / 'src' / 'assets' / 'biomes'
DEST = RACINE / 'src' / 'assets' / 'scenes'
ECHELLE_DECOR = 0.762  # comme scripts/biomes.py
QUALITE = 80
CADRE = (1664, 2408)

NATIVE = {'littoral': 'phare', 'desertique': 'necropole', 'montagneux': 'jardins', 'fluvial': 'colosse'}

# Place du cadre 1664 × 2408 dans le décor, mesurée sur chaque ambiance (meilleure corrélation des contours
# des calques, échelle et décalage) : chaque image a peint la merveille à sa taille.
PLACES = {
    'littoral/phare': [348.9, -56.9, 981.8, 1420.7],
    'littoral/necropole': [358.4, 7.3, 956.8, 1384.6],
    'littoral/jardins': [298.6, -129.9, 1073.3, 1553.2],
    'littoral/colosse': [450.5, 80.5, 832.0, 1204.0],
    'desertique/phare': [226.2, -87.6, 998.4, 1444.8],
    'desertique/necropole': [170.8, -198.5, 1098.2, 1589.3],
    'desertique/jardins': [180.6, -157.9, 1073.3, 1553.2],
    'desertique/colosse': [187.5, -139.0, 1048.3, 1517.0],
    'montagneux/phare': [275.1, -81.0, 931.8, 1348.5],
    'montagneux/necropole': [239.6, -92.4, 940.2, 1360.5],
    'montagneux/jardins': [217.5, -207.6, 1023.4, 1480.9],
    'fluvial/phare': [408.9, -42.9, 981.8, 1420.7],
    'fluvial/necropole': [329.0, -210.9, 1123.2, 1625.4],
    'fluvial/jardins': [323.7, -202.2, 1123.2, 1625.4],
    'fluvial/colosse': [349.7, -185.9, 1089.9, 1577.2],
}
# Ambiances où Gemini a changé les proportions de la merveille : la pile ne s'y superpose pas,
# on garde l'esplanade mais pas le fondu vers l'image finale.
FINALE_NON = {'littoral/necropole'}

# Pile de la merveille achevée (variantes de la fin), pour mesurer la lumière du biome.
PILE = {
    'phare': ['00_socle', '02_mole_est_gris', '05_base_tour_avec_escalier', '03_mole_ouest_rouge', '04_escalier',
              '01_quai_ponton', '06_fut', '07_tour_octogonale', '08_galeries_avec_tour', '09_lanterne'],
    'necropole': ['00_socle', '01_fondations', '02_allee_gauche', '04_allee_droite', '05_couronnement', '08_lueur',
                  '06_obelisque_gauche', '07_obelisque_droit'],
    'jardins': ['00_socle', '01_terrasse_basse_ouest', '02_terrasse_basse_est', '03_canaux_2e_etage',
                '04_terrasse_haute_ouest', '05_terrasse_haute_est', '06_eaux', '07_vegetation', '08_couronnement'],
    'colosse': ['00_socle', '01_fondation_gauche', '02_jambe_gauche', '03_fondation_droite', '04_jambe_droite',
                '05_torse', '06_bras_arc', '07_bras_flambeau', '08_tete'],
}


def ambiance(src: Path, bid: str, wid: str) -> Path:
    if NATIVE[bid] == wid:
        return src / 'biomes' / bid / f'{bid}_01_ambiance.jpg'
    return src / 'biomes' / bid / 'ambiances' / f'{bid}_{wid}.jpg'


def calques_neutres(wid: str):
    """Les calques tels que le jeu les a (WebP réduits) et leur boîte dans le cadre."""
    m = json.loads((MERV / wid / 'calques.json').read_text())
    return {k: (Image.open(MERV / wid / f'{k}.webp').convert('RGBA'), b) for k, b in m['calques'].items()}


def poser(img: Image.Image, b, place, taille) -> Image.Image:
    """Pose un calque (boîte b du cadre) dans un canevas du décor, d'après la place du cadre."""
    X, Y, W, _ = place
    s = W / CADRE[0]
    x, y, w, h = b
    r = img.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    can = Image.new('RGBA', taille, (0, 0, 0, 0))
    ox, oy = round(X + x * s), round(Y + y * s)
    cx, cy = max(0, -ox), max(0, -oy)
    can.paste(r.crop((cx, cy, r.width, r.height)), (ox + cx, oy + cy))
    return can


def lut_lumiere(src_px: np.ndarray, ref_px: np.ndarray, force: float = 0.8):
    """Correspondance d'histogramme par canal, lissée et adoucie."""
    luts = []
    for c in range(3):
        hs = np.bincount(src_px[:, c], minlength=256).astype(float)
        hr = np.bincount(ref_px[:, c], minlength=256).astype(float)
        cs, cr = np.cumsum(hs) / hs.sum(), np.cumsum(hr) / hr.sum()
        lut = np.interp(cs, cr, np.arange(256)).astype(np.float32).reshape(1, -1)
        lut = cv2.GaussianBlur(lut, (0, 0), 4).ravel()
        luts.append(np.clip(force * lut + (1 - force) * np.arange(256), 0, 255).astype(np.uint8))
    return luts


def recolorer(img: Image.Image, luts) -> Image.Image:
    a = np.asarray(img).copy()
    for c in range(3):
        a[..., c] = luts[c][a[..., c]]
    return Image.fromarray(a, 'RGBA')


BOIS, SOMBRE, CORDE = (139, 94, 52, 255), (58, 36, 20, 255), (196, 160, 110, 255)


_PIECES: dict = {}
PIECES_SRC = Path('/mnt/project-files/cites-merveilles/ui/peint/12_echafaudages.jpg')
PIECES_BOITES = {'tour': (1447, 81, 1918, 1118), 'etage2': (769, 111, 1313, 956), 'travee': (127, 227, 670, 839),
                 'angle': (94, 871, 856, 1517), 'grue': (898, 966, 1463, 1566), 'pierres': (1544, 1186, 1950, 1557),
                 'poutres': (341, 1590, 923, 1943), 'rampe': (1264, 1605, 1720, 1936)}


def pieces_echafaudage() -> dict:
    """Les pièces d'échafaudage peintes, détourées du vert #00B140 (chargées une fois)."""
    if not _PIECES:
        a = np.asarray(Image.open(PIECES_SRC).convert('RGB')).astype(float)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        al = np.clip(1 - ((g - np.maximum(r, b)) - 35) / 50, 0, 1)
        a[..., 1] -= np.clip(g - np.maximum(r, b), 0, None) * (al < 1) * 0.9
        im = Image.fromarray(np.dstack([np.clip(a, 0, 255), al * 255]).astype('uint8'), 'RGBA')
        for k, box in PIECES_BOITES.items():
            c = im.crop(box)
            _PIECES[k] = c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    return _PIECES


def chantier(img: Image.Image, garde: float = 0.42, graine: int = 1) -> Image.Image:
    """Le bloc en construction : le bas de chaque colonne déjà monté (bord en assises irrégulières),
    une silhouette à peine marquée pour le reste, et un échafaudage de bois sur toute la hauteur.
    Même cadre que le calque, rien ne dépasse."""
    A = np.asarray(img).copy()
    a = A[..., 3]
    ys, xs = np.nonzero(a > 40)
    if len(xs) == 0:
        return img
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    h, w = y1 - y0, x1 - x0
    cols = np.arange(x0, x1 + 1)
    haut = np.array([np.argmax(a[:, c] > 40) if (a[:, c] > 40).any() else y1 for c in cols])
    bas = np.array([a.shape[0] - 1 - np.argmax(a[::-1, c] > 40) if (a[:, c] > 40).any() else y0 for c in cols])
    coupe = bas - (bas - haut) * garde
    rng = np.random.default_rng(graine)
    bruit = cv2.GaussianBlur(rng.normal(0, 1, a.shape).astype(np.float32), (0, 0), max(1.5, w / 120)) * max(2, h / 60)
    yy = np.arange(a.shape[0])[:, None]
    monte = np.zeros(a.shape, bool)
    monte[:, x0:x1 + 1] = (yy + bruit[:, x0:x1 + 1]) >= coupe[None, :]
    monte &= a > 0
    # pas d'éclats isolés : on garde les morceaux d'une certaine taille
    n, lab, stats, _ = cv2.connectedComponentsWithStats(monte.astype(np.uint8), 8)
    if n > 1:
        grand = stats[1:, cv2.CC_STAT_AREA].max()
        ok = np.zeros(n, bool)
        ok[1:] = stats[1:, cv2.CC_STAT_AREA] >= max(30, grand * 0.08)
        monte = ok[lab]
    out = A.copy()
    out[..., 3] = np.where(monte, a, 0)
    reste = ((~monte) & (a > 40)).astype(np.uint8) * 34
    fantome = Image.new('RGBA', img.size, (236, 226, 206, 0))
    fantome.putalpha(Image.fromarray(reste))
    res = Image.new('RGBA', img.size)
    res.alpha_composite(fantome)
    res.alpha_composite(Image.fromarray(out, 'RGBA'))
    # Échafaudage peint (Gemini, ui/peint/12_echafaudages.jpg) choisi selon la forme du bloc, posé au pied du bloc.
    pieces = pieces_echafaudage()
    r = h / max(1, w)
    nom = 'tour' if r > 1.4 else 'etage2' if r > 0.85 else 'angle' if w > h * 2.2 else 'travee'
    gauche = graine % 2 == 0

    def poser(p: Image.Image, largeur: float, a_gauche: bool):
        lw = max(8, round(largeur)); lh = round(p.height * lw / p.width)
        if lh > h * 1.02:
            lh = round(h * 1.02); lw = round(p.width * lh / p.height)
        q = p.resize((lw, lh), Image.LANCZOS)
        x = int(x0 + w * 0.04) if a_gauche else int(x1 - w * 0.04 - lw)
        y = int(y1 - lh + h * 0.01)
        res.alpha_composite(q, (max(0, x), max(0, y)))

    poser(pieces[nom], w * (0.5 if nom == 'tour' else 0.62 if nom != 'angle' else 0.8), gauche)
    if w > h * 1.6 and nom != 'angle':
        poser(pieces['travee'], w * 0.4, not gauche)
    elif w > 60:
        poser(pieces['pierres'], w * 0.2, not gauche)
    return res


def ecrire(img: Image.Image, chemin: Path, **kw):
    img.save(chemin, 'WEBP', quality=QUALITE, method=6, alpha_quality=88, **kw)


def chantiers_neutres(wid: str):
    for k, (img, _) in calques_neutres(wid).items():
        if k in ('finale',) or k.startswith('00_'):
            continue
        ecrire(chantier(img), MERV / wid / f'chantier_{k}.webp')
    print(f'{wid} : blocs en construction neutres')


def scene(src: Path, bid: str, wid: str):
    cle = f'{bid}/{wid}'
    p = ambiance(src, bid, wid)
    if cle not in PLACES or not p.exists():
        print(f'{cle} : pas d’ambiance, ignorée')
        return
    place = PLACES[cle]
    decor = Image.open(src / 'biomes' / bid / 'couches' / '1_decor.png').convert('RGB')
    taille = decor.size
    amb = Image.open(p).convert('RGB').resize(taille, Image.LANCZOS)
    D = np.asarray(decor).astype(np.float32)
    A = np.asarray(amb).astype(np.float32)
    calques = calques_neutres(wid)
    poses = {k: poser(img, b, place, taille) for k, (img, b) in calques.items() if k in PILE[wid]}
    pile = Image.new('RGBA', taille)
    for k in PILE[wid]:
        pile.alpha_composite(poses[k])
    P = np.asarray(pile)
    m = cv2.erode((P[..., 3] > 250).astype(np.uint8), np.ones((9, 9))) > 0
    luts = lut_lumiere(P[..., :3][m], np.asarray(amb)[m])

    # Esplanade : l'ambiance sans la merveille.
    emprise = np.zeros(taille[::-1], np.float32)
    for k in PILE[wid]:
        if not k.startswith('00_'):
            emprise = np.maximum(emprise, np.asarray(poses[k])[..., 3] / 255)
    emprise = cv2.dilate((emprise > 0.05).astype(np.uint8), np.ones((15, 15))) > 0
    soc = np.asarray(recolorer(poses['00_socle'], luts)).astype(np.float32)
    sa = soc[..., 3:] / 255
    socm = cv2.dilate((sa[..., 0] > 0.5).astype(np.uint8), np.ones((9, 9))) > 0
    # ce que l'ambiance a peint en plus du décor autour de la merveille (flamme, arc…), hors esplanade
    diff = cv2.GaussianBlur(np.abs(A - D).max(-1), (0, 0), 2) > 28
    enveloppe = cv2.dilate((P[..., 3] > 10).astype(np.uint8), np.ones((121, 121))) > 0
    extra = (diff & ~socm & enveloppe).astype(np.uint8)
    extra = cv2.dilate(cv2.morphologyEx(extra, cv2.MORPH_OPEN, np.ones((3, 3))), np.ones((11, 11))) > 0
    zone = emprise | extra
    w = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), 4)[..., None]
    sous = cv2.GaussianBlur((emprise & socm).astype(np.float32), (0, 0), 3)[..., None]
    remplissage = (soc[..., :3] * sa + D * (1 - sa)) * sous + D * (1 - sous)
    esplanade = A * (1 - w) + remplissage * w

    # Boîte des images de scène : la zone touchée, l'esplanade et la merveille, avec une marge de fondu.
    touche = zone | socm | (P[..., 3] > 10)
    ys, xs = np.nonzero(touche)
    marge = 90
    x0, y0 = max(0, xs.min() - marge), max(0, ys.min() - marge)
    x1, y1 = min(taille[0], xs.max() + marge), min(taille[1], ys.max() + marge)
    boite = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]

    def fondu():
        """Alpha qui s'efface sur les bords de la boîte (sauf au bord de l'image)."""
        hh, ww = y1 - y0, x1 - x0
        fx = np.ones(ww, np.float32)
        fy = np.ones(hh, np.float32)
        r = np.linspace(0, 1, marge, dtype=np.float32)
        if x0 > 0: fx[:marge] = np.minimum(fx[:marge], r)
        if x1 < taille[0]: fx[-marge:] = np.minimum(fx[-marge:], r[::-1])
        if y0 > 0: fy[:marge] = np.minimum(fy[:marge], r)
        if y1 < taille[1]: fy[-marge:] = np.minimum(fy[-marge:], r[::-1])
        return np.outer(fy, fx)

    def coupe(rgb: np.ndarray) -> Image.Image:
        c = rgb[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
        im = Image.fromarray(np.dstack([c, (fondu() * 255).astype(np.uint8)]), 'RGBA')
        return im.resize((round(im.width * ECHELLE_DECOR), round(im.height * ECHELLE_DECOR)), Image.LANCZOS)

    out = DEST / f'{bid}_{wid}'
    out.mkdir(parents=True, exist_ok=True)
    for vieux in out.glob('*.webp'):
        vieux.unlink()
    ecrire(coupe(esplanade), out / 'esplanade.webp')
    finale = cle not in FINALE_NON
    if finale:
        ecrire(coupe(A), out / 'finale.webp')
    for k, (img, _) in calques.items():
        g = recolorer(img, luts)
        ecrire(g, out / f'{k}.webp')
        if not k.startswith('00_') and k != 'finale':
            ecrire(chantier(g), out / f'chantier_{k}.webp')
    manifeste = {'cadre': list(taille), 'merveille': place, 'boite': boite, 'finale': finale}
    (out / 'scene.json').write_text(json.dumps(manifeste, indent=1) + '\n')
    poids = sum(f.stat().st_size for f in out.glob('*.webp')) // 1024
    print(f'{cle} : boîte {boite}, {poids} Ko')


if __name__ == '__main__':
    src = Path(sys.argv[1])
    paires = sys.argv[2:] or list(PLACES)
    for wid in sorted({p.split('/')[1] for p in paires}):
        chantiers_neutres(wid)
    for cle in paires:
        scene(src, *cle.split('/'))
