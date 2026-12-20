"""Lieux des origines (Gemini, prompts T de project-files cites-merveilles/ui/ui_peinte_prompts.md) : un tableau 3:4 par
origine, ui/peint/20_origine_<id>.jpg. Écrit src/assets/origines/<id>.webp (1200 px de large), lu par src/data/originArt.ts.
L'identifiant est celui de src/data/origins.ts (marchand, maitre_oeuvre, stratege…)."""
import sys, os, glob
from PIL import Image
srcs = sys.argv[1:] or sorted(glob.glob('/mnt/project-files/cites-merveilles/ui/peint/20_origine_*.jpg'))
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'origines')
os.makedirs(OUT, exist_ok=True)
for src in srcs:
    oid = os.path.basename(src).rsplit('.', 1)[0].replace('20_origine_', '')
    im = Image.open(src).convert('RGB')
    w = min(1200, im.width); h = round(im.height * w / im.width)
    im.resize((w, h), Image.LANCZOS).save(f'{OUT}/{oid}.webp', quality=84)
    print(oid, im.size, '→', (w, h))
