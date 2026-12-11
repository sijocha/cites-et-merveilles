"""Prépare les calques peints des merveilles pour le jeu.

Usage : python3 scripts/calques.py <dossier merveilles/> [id ...]

Pour chaque merveille qui a un dossier calques/ : chaque PNG (1664×2408, même cadre) est recadré
sur sa boîte utile, réduit à ÉCHELLE et écrit en WebP dans src/assets/merveilles/<id>/.
calques.json donne la boîte de la scène (union des calques) et la boîte de chaque calque, en pixels
du cadre d'origine : le jeu les empile en pourcentages, sans décalage.
Si l'image finale peinte est déclarée (FINALES), elle est détourée (fond crème retiré, ombre portée
coupée hors de la silhouette des calques) et rangée en « finale ».
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ECHELLE = 0.4  # 1664 px → 666 px : net sur un écran ×3 pour une scène de ~220 px
QUALITE = 82
FINALES = {'jardins': 'jardins_reference_style.jpg'}
DEST = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'merveilles'


def boite(alpha: np.ndarray, seuil: int = 8):
    ys, xs = np.nonzero(alpha > seuil)
    if len(xs) == 0:
        return None
    return [int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]


def ecrire(img: Image.Image, b, chemin: Path):
    x, y, w, h = b
    crop = img.crop((x, y, x + w, y + h))
    crop = crop.resize((max(1, round(w * ECHELLE)), max(1, round(h * ECHELLE))), Image.LANCZOS)
    crop.save(chemin, 'WEBP', quality=QUALITE, method=6, alpha_quality=90)


def detourer(jpg: Path, blocs: np.ndarray, socle: np.ndarray) -> Image.Image:
    rgb = np.asarray(Image.open(jpg).convert('RGB')).astype(np.float32)
    h, w, _ = rgb.shape
    fond = np.median(np.concatenate([rgb[:40, :40].reshape(-1, 3), rgb[:40, -40:].reshape(-1, 3)]), axis=0)
    dist = np.sqrt(((rgb - fond) ** 2).sum(axis=2))
    a = np.clip((dist - 10) / 30, 0, 1)
    # L'ombre portée (à droite) n'appartient pas à la merveille : on garde la silhouette des blocs, élargie
    # pour les feuillages plus touffus de l'image finale, et le socle au pixel près.
    sil = Image.fromarray((blocs > 8).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(3))
    masque = np.maximum(np.asarray(sil, dtype=np.float32) / 255, socle.astype(np.float32) / 255)
    a = a * masque
    rgba = np.dstack([rgb, a * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def traiter(src: Path, wid: str):
    dossier = src / wid / 'calques'
    pngs = sorted(p for p in dossier.glob('*.png') if not p.stem.endswith('planche'))
    if not pngs:
        print(f'{wid} : pas de calques, ignoré')
        return
    out = DEST / wid
    out.mkdir(parents=True, exist_ok=True)
    for vieux in out.glob('*.webp'):
        vieux.unlink()
    manifeste = {'cadre': None, 'scene': None, 'calques': {}}
    union = None
    blocs = None
    socle = None
    for p in pngs:
        img = Image.open(p).convert('RGBA')
        manifeste['cadre'] = list(img.size)
        alpha = np.asarray(img.getchannel('A'))
        union = alpha.copy() if union is None else np.maximum(union, alpha)
        if p.stem.startswith('00_'):
            socle = alpha
        else:
            blocs = alpha.copy() if blocs is None else np.maximum(blocs, alpha)
        b = boite(alpha)
        if b is None:
            continue
        ecrire(img, b, out / f'{p.stem}.webp')
        manifeste['calques'][p.stem] = b
    finale = FINALES.get(wid)
    if finale and (src / wid / finale).exists():
        img = detourer(src / wid / finale, blocs, socle)
        b = boite(np.asarray(img.getchannel('A')))
        ecrire(img, b, out / 'finale.webp')
        manifeste['calques']['finale'] = b
        union = np.maximum(union, np.asarray(img.getchannel('A')))
    manifeste['scene'] = boite(union)
    (out / 'calques.json').write_text(json.dumps(manifeste, ensure_ascii=False, indent=1) + '\n')
    poids = sum(f.stat().st_size for f in out.glob('*.webp')) // 1024
    print(f'{wid} : {len(manifeste["calques"])} calques, scène {manifeste["scene"]}, {poids} Ko')


if __name__ == '__main__':
    src = Path(sys.argv[1])
    ids = sys.argv[2:] or [d.name for d in sorted(src.iterdir()) if (d / 'calques').is_dir()]
    for wid in ids:
        traiter(src, wid)
