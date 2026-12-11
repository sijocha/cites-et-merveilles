"""Prépare les décors peints des biomes pour le jeu.

Usage : python3 scripts/biomes.py <dossier biomes/> [id ...]

Chaque biome a un dossier <id>/couches/ dans le dossier partagé, toutes les couches au même cadre
(paysage 16:9, 2688 × 1512 ou 2636 × 1472 selon Gemini) : 0_ciel.jpg, 1_decor.png, 2_debarcadere.png (facultatif), 4_promontoire.png.
Chaque couche est recadrée sur sa boîte utile, réduite à ÉCHELLE et écrite en WebP dans
src/assets/biomes/<id>/. biome.json donne le cadre, la boîte de chaque couche et la place de la merveille :
la boîte (en pixels du décor) où se pose le cadre peint des merveilles (1664 × 2408, commun aux quatre).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ECHELLE = 0.762  # 2688 px → 2048 px : net sur un écran ×3 quand le décor couvre la scène
QUALITE = 80
DEST = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'biomes'

# Place de la merveille, mesurée sur l'image d'ambiance (la merveille peinte dans le décor, appariement SIFT) :
# boîte du cadre 1664 × 2408 en pixels du décor. Littoral : Phare, ×0,581.
MERVEILLE = {
    'littoral': [349.4, -31.0, 966.7, 1398.9],
    'desertique': [176.6, -217.2, 1089.1, 1576.1],  # Nécropole peinte dans le désert : ×0,6545
    'montagneux': [219.7, -206.5, 1021.3, 1477.9],  # Jardins peints sur l'éperon : ×0,6138
    'fluvial': [337.3, -188.5, 1102.7, 1595.7],  # Colosse peint au bord du Nil : ×0,6627
}
COUCHES = [('ciel', '0_ciel.jpg'), ('decor', '1_decor.png'), ('debarcadere', '2_debarcadere.png'), ('promontoire', '4_promontoire.png')]


def boite(img: Image.Image):
    if img.mode != 'RGBA':
        return [0, 0, img.width, img.height]
    a = np.asarray(img.getchannel('A'))
    ys, xs = np.nonzero(a > 8)
    return [int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]


def traiter(src: Path, bid: str):
    dossier = src / bid / 'couches'
    out = DEST / bid
    out.mkdir(parents=True, exist_ok=True)
    manifest = {'cadre': None, 'couches': {}, 'merveille': MERVEILLE[bid]}
    for nom, fichier in COUCHES:
        p = dossier / fichier
        if not p.exists():
            continue
        img = Image.open(p)
        img = img.convert('RGBA') if img.mode in ('RGBA', 'LA', 'P') else img.convert('RGB')
        manifest['cadre'] = [img.width, img.height]
        x, y, w, h = b = boite(img)
        crop = img.crop((x, y, x + w, y + h))
        crop = crop.resize((round(w * ECHELLE), round(h * ECHELLE)), Image.LANCZOS)
        crop.save(out / f'{nom}.webp', 'WEBP', quality=QUALITE, method=6, alpha_quality=90)
        manifest['couches'][nom] = b
        print(bid, nom, b)
    (out / 'biome.json').write_text(json.dumps(manifest, indent=1) + '\n')


if __name__ == '__main__':
    src = Path(sys.argv[1])
    ids = sys.argv[2:] or [p.name for p in src.iterdir() if (p / 'couches').is_dir()]
    for bid in ids:
        traiter(src, bid)
