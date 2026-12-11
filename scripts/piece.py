"""Prépare la pièce de monnaie peinte pour le jeu.

Usage : python3 scripts/piece.py <dossier piece/>

Le dossier partagé piece/ contient les images Gemini sur fond vert #00B140 (carré 2048 px) :
piece_01_face.jpg, piece_02_trois_quarts.jpg, piece_03_petit_tas.jpg, piece_03_gros_tas.jpg, piece_04_icone.jpg.
Le vert est détouré, chaque image recadrée sur la pièce puis écrite en WebP dans src/assets/piece/.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

DEST = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'piece'
SORTIES = {  # nom : (fichier source, plus grand côté en px)
    'face': ('piece_01_face.jpg', 256),
    'trois_quarts': ('piece_02_trois_quarts.jpg', 256),
    'petit_tas': ('piece_03_petit_tas.jpg', 320),
    'gros_tas': ('piece_03_gros_tas.jpg', 480),
    'icone': ('piece_04_icone.jpg', 96),
}


def detoure(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    vert = g - np.maximum(r, b)
    alpha = np.clip(1 - (vert - 25) / 45, 0, 1)
    a[..., 1] = np.where(vert > 0, np.maximum(r, b), g)
    out = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), 'RGBA')
    return out.crop(out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())


def main(src: Path):
    DEST.mkdir(parents=True, exist_ok=True)
    for nom, (fichier, cote) in SORTIES.items():
        img = detoure(Image.open(src / fichier))
        s = cote / max(img.size)
        img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
        img.save(DEST / f'{nom}.webp', quality=85, method=6)
        print(nom, img.size, (DEST / f'{nom}.webp').stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
