"""Plans de l'architecte peints sur parchemin (Gemini, prompt O, pastilles d'étapes incluses) :
ui/peint/13_plan_<merveille>.jpg → src/assets/plans/<merveille>_peint.webp (768 px de large, bords du parchemin gardés).
Usage : python3 scripts/plans_peints.py [dossier des images peintes]"""
import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint')
for m in ('jardins', 'phare', 'necropole', 'colosse'):
    f = src / f'13_plan_{m}.jpg'
    if not f.exists():
        continue
    im = Image.open(f).convert('RGB')
    w = 768
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'src/assets/plans/{m}_peint.webp', quality=84)
    print(m, im.size)
