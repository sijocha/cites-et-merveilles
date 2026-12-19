"""Régénère seulement les blocs « en construction » (chantier_<calque>.webp) avec l'échafaudage peint,
à partir des calques déjà recolorés de chaque scène (src/assets/scenes/<b>_<m>/) et des calques neutres.
Usage : python3 scripts/chantiers.py"""
import sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import scenes as S

for d in sorted(S.DEST.iterdir()):
    if not d.is_dir():
        continue
    for f in sorted(d.glob('[0-9][0-9]_*.webp')):
        k = f.stem
        if k.startswith('00_'):
            continue
        S.ecrire(S.chantier(Image.open(f).convert('RGBA'), graine=int(k[:2])), d / f'chantier_{k}.webp')
    print(d.name)
for m in sorted(S.MERV.iterdir()):
    for f in sorted(m.glob('[0-9][0-9]_*.webp')):
        k = f.stem
        if k.startswith('00_') or not (m / f'chantier_{k}.webp').exists():
            continue
        S.ecrire(S.chantier(Image.open(f).convert('RGBA'), graine=int(k[:2])), m / f'chantier_{k}.webp')
    print(m.name)
