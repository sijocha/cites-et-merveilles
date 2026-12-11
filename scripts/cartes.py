"""Prépare les faces et le dos des cartes pour le jeu.

Usage : python3 scripts/cartes.py <dossier cartes/>

Le dossier partagé cartes/ contient, au même cadre portrait 1664 × 2480 :
- illu_<famille>.jpg : l'illustration pleine carte peinte par Gemini (sans texte) ;
- surcouches/surcouche_<famille>.jpg : les éléments de lisibilité (coût, plaque du nom, parchemin, médaillon)
  peints sur un vert uni #00B140 ;
- dos.jpg : le dos, peint sur le même vert.
Le vert est détouré (alpha selon g − max(r, b), puis on retire le reflet vert) et tout est écrit en WebP dans
src/assets/cartes/ : face et surcouche à 600 px de large (fiche de carte), illustration mini à 160 px (marché).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1664, 2480
GRAND, MINI = 600, 160
QUALITE = 82
FAMILLES = ['production', 'militaire', 'science', 'monument']
DEST = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'cartes'


def detoure(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert('RGB').resize((W, H), Image.LANCZOS)).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    vert = g - np.maximum(r, b)
    alpha = np.clip(1 - (vert - 25) / 45, 0, 1)
    a[..., 1] = np.where(vert > 0, np.maximum(r, b), g)
    return Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), 'RGBA')


def ecrit(img: Image.Image, nom: str, largeur: int):
    h = round(largeur * H / W)
    img.resize((largeur, h), Image.LANCZOS).save(DEST / f'{nom}.webp', quality=QUALITE, method=6)


def main(src: Path):
    DEST.mkdir(parents=True, exist_ok=True)
    for f in FAMILLES:
        illu = Image.open(src / f'illu_{f}.jpg').convert('RGB').resize((W, H), Image.LANCZOS)
        ecrit(illu, f'illu_{f}', GRAND)
        ecrit(illu, f'illu_{f}_mini', MINI)
        ecrit(detoure(Image.open(src / 'surcouches' / f'surcouche_{f}.jpg')), f'surcouche_{f}', GRAND)
    ecrit(detoure(Image.open(src / 'dos.jpg')), 'dos', GRAND)
    ecrit(detoure(Image.open(src / 'dos.jpg')), 'dos_mini', MINI)
    for p in sorted(DEST.iterdir()):
        print(p.name, p.stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
