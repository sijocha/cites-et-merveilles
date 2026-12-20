"""Découpe les planches d'icônes au trait crème (Gemini, fond vert #00B140, grille 4 × 3).

Usage : python3 scripts/icones.py <dossier icones/>

Chaque icône devient un WebP 96 px dont seul l'alpha compte : le jeu l'utilise en masque CSS
(teinte = currentColor). Les planches absentes sont ignorées.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

DEST = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'icones'
PLANCHES = {
    'planche_icones.jpg': ['bois', 'argile', 'pierre', 'verre', 'marbre', 'rouage', 'astrolabe', 'alambic',
                           'parchemin', 'balance', 'force', 'pv'],
    '../ui/peint/17_icones_menu.jpg': (['menu_reprendre', 'menu_journal', 'menu_cite', 'menu_plein_ecran',
                                        'menu_fenetre', 'menu_regles', 'menu_reglages', 'menu_quitter', 'menu_retour'], 3, 3),
    'planche_icones_2.jpg': ['but', 'tour', 'marche', 'merveille', 'raid', 'sabotage', 'decouverte', 'decompte',
                             'evenement', 'inauguration', 'biome', 'origine'],
}
COTE = 96


def alpha_creme(img: Image.Image) -> np.ndarray:
    a = np.asarray(img.convert('RGB')).astype(float)
    vert = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    return np.clip(1 - (vert - 25) / 45, 0, 1)


def main(src: Path):
    DEST.mkdir(parents=True, exist_ok=True)
    for planche, noms in PLANCHES.items():
        cols, rows = (noms[1], noms[2]) if isinstance(noms, tuple) else (4, 3)
        noms = noms[0] if isinstance(noms, tuple) else noms
        if not (src / planche).exists():
            print('absente :', planche); continue
        alpha = alpha_creme(Image.open(src / planche))
        h, w = alpha.shape
        for k, nom in enumerate(noms):
            c, r = k % cols, k // cols
            cell = alpha[r * h // rows:(r + 1) * h // rows, c * w // cols:(c + 1) * w // cols]
            m = Image.fromarray((cell * 255).astype(np.uint8), 'L')
            box = m.point(lambda v: 255 if v > 40 else 0).getbbox()
            m = m.crop(box)
            s = COTE / max(m.size)
            m = m.resize((max(1, round(m.width * s)), max(1, round(m.height * s))), Image.LANCZOS)
            sq = Image.new('L', (COTE, COTE), 0)
            sq.paste(m, ((COTE - m.width) // 2, (COTE - m.height) // 2))
            out = Image.merge('RGBA', [Image.new('L', sq.size, 232), Image.new('L', sq.size, 220),
                                       Image.new('L', sq.size, 192), sq])
            out.save(DEST / f'{nom}.webp', lossless=True)
        print(planche, 'ok')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
