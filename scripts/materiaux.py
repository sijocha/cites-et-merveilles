"""Prépare les matériaux peints pour le jeu.

Usage : python3 scripts/materiaux.py <dossier materiaux/>

planche_materiaux.jpg (Gemini, 16:9 sur fond vert #00B140) contient, de gauche à droite :
bois, argile, pierre, verre, marbre. Le vert est détouré, chaque objet est séparé par les colonnes
vides, recadré, puis écrit en WebP dans src/assets/materiaux/ en deux tailles (grand et _mini).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage  # pip install scipy

DEST = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'materiaux'
NOMS = ['bois', 'argile', 'pierre', 'verre', 'marbre']
GRAND, MINI = 256, 72


def detoure(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    vert = g - np.maximum(r, b)
    alpha = np.clip(1 - (vert - 25) / 45, 0, 1)
    # Le verre est vert et translucide : on ne détoure que le fond relié aux bords de l'image
    # (et une bande de 4 px autour, pour l'anticrénelage) ; l'intérieur des objets reste opaque.
    fond, _ = ndimage.label(vert > 25)
    bords = np.unique(np.concatenate([fond[0], fond[-1], fond[:, 0], fond[:, -1]]))
    exterieur = np.isin(fond, bords[bords > 0])
    bande = ndimage.binary_dilation(exterieur, iterations=4)
    alpha = np.where(bande, alpha, 1)
    a[..., 1] = np.where(bande & (vert > 0), np.maximum(r, b), g)
    return Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), 'RGBA')


def colonnes(alpha: np.ndarray) -> list[tuple[int, int]]:
    plein = (alpha > 128).sum(axis=0) > 3
    runs, debut = [], None
    for x, p in enumerate(plein):
        if p and debut is None:
            debut = x
        elif not p and debut is not None:
            runs.append((debut, x)); debut = None
    if debut is not None:
        runs.append((debut, len(plein)))
    runs = [r for r in runs if r[1] - r[0] > 40]
    if len(runs) != len(NOMS):
        sys.exit(f'{len(runs)} objets trouvés au lieu de {len(NOMS)} : {runs}')
    return runs


def main(src: Path):
    DEST.mkdir(parents=True, exist_ok=True)
    img = detoure(Image.open(src / 'planche_materiaux.jpg'))
    alpha = np.asarray(img.getchannel('A'))
    for nom, (x0, x1) in zip(NOMS, colonnes(alpha)):
        m = 12
        part = img.crop((max(0, x0 - m), 0, min(img.width, x1 + m), img.height))
        part = part.crop(part.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
        for suffixe, cote in (('', GRAND), ('_mini', MINI)):
            s = cote / max(part.size)
            out = part.resize((round(part.width * s), round(part.height * s)), Image.LANCZOS)
            out.save(DEST / f'{nom}{suffixe}.webp', quality=88, method=6)
        print(nom, part.size)


if __name__ == '__main__':
    main(Path(sys.argv[1]))
