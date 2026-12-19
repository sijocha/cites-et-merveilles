"""Chantier peint d'une merveille (Gemini : la merveille entière « en construction », retouche de l'image de référence).

Usage : python3 scripts/chantier_peint.py <merveille> [image]
  image par défaut : /mnt/project-files/cites-merveilles/merveilles/<m>/<m>_chantier.jpg

1. Recale l'image sur la référence (<m>_reference_style.jpg, cadre 1664 × 2408) par ECC affine : Gemini rend en 9:16,
   l'image est donc légèrement étirée et décalée.
2. Découpe chaque bloc avec l'alpha de son calque (un peu élargi pour garder l'échafaudage collé aux murs, sans le fond
   crème) et écrit src/assets/merveilles/<m>/chantier_<calque>.webp.
3. Pour chaque scène <biome>_<m>, recolore le bloc à la lumière du biome (correspondance d'histogramme calque neutre →
   calque de la scène) et écrit src/assets/scenes/<b>_<m>/chantier_<calque>.webp.
scripts/chantiers.py (échafaudage posé par code) saute les merveilles qui ont un chantier peint."""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scenes as S

PF = Path('/mnt/project-files/cites-merveilles/merveilles')
SANS_CHANTIER = {'06_eaux', '07_vegetation', '08_lueur'}


def recaler(ref: Image.Image, img: Image.Image) -> Image.Image:
    r = np.asarray(ref.convert('L')).astype(np.float32) / 255
    c = np.asarray(img.convert('L')).astype(np.float32) / 255

    def fond(a):
        ys, xs = np.nonzero(np.abs(a - np.median(a[:50, :50])) > 0.08)
        return xs.min(), xs.max(), ys.max()
    rx0, rx1, ry1 = fond(r)
    cx0, cx1, cy1 = fond(c)
    s = (rx1 - rx0) / (cx1 - cx0)
    W = cv2.invertAffineTransform(np.array([[s, 0, rx0 - cx0 * s], [0, s, ry1 - cy1 * s]], np.float32)).astype(np.float32)
    flou = lambda a: cv2.GaussianBlur(a, (0, 0), 3)
    for lvl in (0.25, 0.5, 1):
        Wl = W.copy(); Wl[:, 2] *= lvl
        cc, Wl = cv2.findTransformECC(flou(cv2.resize(r, None, fx=lvl, fy=lvl)), flou(cv2.resize(c, None, fx=lvl, fy=lvl)), Wl,
                                      cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
        W = Wl.copy(); W[:, 2] /= lvl
    print(f'recalage : corrélation {cc:.3f}')
    out = cv2.warpAffine(np.asarray(img.convert('RGB')), W, ref.size, flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP,
                         borderMode=cv2.BORDER_REPLICATE)
    return Image.fromarray(out)


def lut(src: np.ndarray, dst: np.ndarray, m: np.ndarray):
    """Correspondance d'histogramme canal par canal (pixels de m)."""
    luts = []
    for ch in range(3):
        a, b = src[..., ch][m], dst[..., ch][m]
        ca = np.cumsum(np.bincount(a, minlength=256)) / max(1, a.size)
        cb = np.cumsum(np.bincount(b, minlength=256)) / max(1, b.size)
        luts.append(np.searchsorted(cb, ca).clip(0, 255).astype(np.uint8))
    return luts


def main(wid: str, chemin: Path):
    ref = Image.open(PF / wid / f'{wid}_reference_style.jpg').convert('RGB')
    A = recaler(ref, Image.open(chemin))
    a = np.asarray(A).astype(np.float32)
    fond = np.median(a[:60, :60].reshape(-1, 3), 0)
    # fond = pixels proches du crème du fond ET reliés au bord de l'image (les colonnes claires restent)
    proche = (np.abs(a - fond).sum(2) < 30).astype(np.uint8)
    n, lab = cv2.connectedComponents(proche, connectivity=4)
    bord = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    pas_fond = (~np.isin(lab, bord[bord > 0])).astype(np.uint8) * 255
    m = json.loads((S.MERV / wid / 'calques.json').read_text())
    for k, (x, y, w, h) in m['calques'].items():
        if k.startswith('00_') or k == 'finale':
            continue
        neutre = Image.open(S.MERV / wid / f'{k}.webp').convert('RGBA')
        piece = A.crop((x, y, x + w, y + h)).resize(neutre.size, Image.LANCZOS)
        al = np.asarray(neutre.getchannel('A'))
        large = cv2.dilate(al, np.ones((7, 7), np.uint8))
        pf = np.asarray(Image.fromarray(pas_fond[y:y + h, x:x + w]).resize(neutre.size, Image.BILINEAR))
        alpha = np.minimum(np.maximum(al, large), pf)
        if k in SANS_CHANTIER:  # l'eau, les plantes : pas de version « en construction », un fantôme pâle
            g = np.asarray(neutre.convert('L'))
            out = np.dstack([g, g, g, (al * 0.22).astype(np.uint8)]).astype(np.uint8)
            alpha = None
        if alpha is not None:
            out = np.dstack([np.asarray(piece), alpha]).astype(np.uint8)
        S.ecrire(Image.fromarray(out, 'RGBA'), S.MERV / wid / f'chantier_{k}.webp')
        for d in sorted(S.DEST.glob(f'*_{wid}')):
            sc = d / f'{k}.webp'
            if not sc.exists():
                continue
            n = np.asarray(neutre); s_ = np.asarray(Image.open(sc).convert('RGBA'))
            luts = lut(n[..., :3], s_[..., :3], (n[..., 3] > 200) & (s_[..., 3] > 200))
            o = out.copy()
            for c in range(3):
                o[..., c] = luts[c][o[..., c]]
            S.ecrire(Image.fromarray(o, 'RGBA'), d / f'chantier_{k}.webp')
        print(k)


if __name__ == '__main__':
    w = sys.argv[1]
    main(w, Path(sys.argv[2]) if len(sys.argv) > 2 else PF / w / f'{w}_chantier.jpg')
