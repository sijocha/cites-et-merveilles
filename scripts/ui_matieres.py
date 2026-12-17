"""Matières peintes de l'interface, découpées dans le livre peint par Gemini (project-files cites-merveilles/ui/peint/01_livre_4x3.jpg).
Sorties dans src/assets/ui/ : panneau_bois.webp (bureau de bois sculpté sans le livre, 9-slice), onglet_vert.webp / onglet_rouille.webp (onglets de tissu détourés).
Usage : python3 scripts/ui_matieres.py [chemin du livre]"""
import sys, os
SRC = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/cites-merveilles/ui/peint/01_livre_4x3.jpg'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'ui')
TMP = '/tmp/ui_matieres'; os.makedirs(TMP, exist_ok=True)
from PIL import Image, ImageFilter, ImageChops
import numpy as np
im=Image.open(SRC).convert('RGB')
s=1.152
def crop(b): return im.crop(tuple(int(v*s) for v in b))
for name,box,kind in [('vert',(125,525,300,625),'g'),('rouille',(125,385,312,495),'r')]:
    c=crop(box); a=np.asarray(c).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]
    m = (g>=r-8) if kind=='g' else ((r-g)>62)
    mi=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7))
    rgba=c.copy(); rgba.putalpha(mi.filter(ImageFilter.GaussianBlur(0.8)))
    rgba.save(f'/tmp/ui_matieres/tab_{name}.png')
    bg=Image.new('RGB',c.size,(0,0,0)); bg.paste(rgba,(0,0),rgba); bg.save(f'/tmp/ui_matieres/tabprev_{name}.png')

from PIL import Image, ImageFilter, ImageOps, ImageDraw
import numpy as np, random
random.seed(3)
im=Image.open(SRC).convert('RGB')
W,H=im.size; s=1.152
D=lambda v:int(v*s)
# remplir la zone du livre (et des onglets) avec des planches prises au-dessus du livre
band=im.crop((D(420),D(125),D(1000),D(240)))
ba=np.asarray(band).astype(float); rm=ba.mean(axis=(1,2),keepdims=True); ba=ba/rm*ba.mean()
ba[:4]*=0.55; ba[4:7]*=0.8
band=Image.fromarray(np.clip(ba,0,255).astype('uint8'))
fill=Image.new('RGB',(D(1700),D(1120)))
y=0;i=0
while y<fill.height:
    b=band.resize((fill.width*2,band.height)); sh=random.randint(0,fill.width); b=b.crop((sh,0,sh+fill.width,band.height))
    fill.paste(b,(0,y)); y+=band.height-6; i+=1
x0,y0=D(118),D(228)
mask=Image.new('L',fill.size,0); ImageDraw.Draw(mask).rectangle((14,14,fill.width-14,fill.height-14),255)
mask=mask.filter(ImageFilter.GaussianBlur(8))
base=im.copy(); base.paste(fill,(x0,y0),mask)
# moitié droite = miroir de la gauche (retire livre, boussole, parchemin, bougie)
L=base.crop((0,0,W//2,H)); base.paste(ImageOps.mirror(L),(W-W//2,0))
# couture du miroir adoucie
seam=base.crop((W//2-30,0,W//2+30,H)).filter(ImageFilter.GaussianBlur(6)); base.paste(seam,(W//2-30,0))
# assombrir + lumière chaude venant du haut-gauche
a=np.asarray(base).astype(float)/255
yy,xx=np.mgrid[0:H,0:W]
d=np.sqrt(((xx-W*0.25)/W)**2+((yy-H*0.1)/H)**2)
light=np.clip(1.05-0.4*d,0.62,1.0)[...,None]
a=a*0.82*light
base=Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
base.save('/tmp/ui_matieres/panneau_bois.jpg',quality=90)
base.resize((W//2,H//2)).save('/tmp/ui_matieres/panneau_prev.jpg')
# onglets : rouille recoloré à partir du vert
g=Image.open('/tmp/ui_matieres/tab_vert.png'); ga=np.asarray(g).astype(float)
lum=(0.3*ga[...,0]+0.59*ga[...,1]+0.11*ga[...,2])/255
stops=np.array([[0,40,18,12],[0.35,120,45,28],[0.55,168,72,44],[0.75,212,128,88],[1,240,200,160]])
out=np.zeros_like(ga)
for c in range(3): out[...,c]=np.interp(lum,stops[:,0],stops[:,c+1])
out[...,3]=ga[...,3]
Image.fromarray(out.astype('uint8'),'RGBA').save('/tmp/ui_matieres/tab_rouille2.png')

from PIL import Image as _I
_I.open(TMP + '/panneau_bois.jpg').resize((1600, 1200), _I.LANCZOS).save(OUT + '/panneau_bois.webp', quality=80)
_I.open(TMP + '/tab_vert.png').save(OUT + '/onglet_vert.webp', quality=88)
_I.open(TMP + '/tab_rouille2.png').save(OUT + '/onglet_rouille.webp', quality=88)

# Feuille de parchemin : bord barbé doux (pas déchiré), brûlure légère sur le pourtour.
import numpy as _np
from PIL import ImageFilter as _F
def feuille(w, h, seed, amp=7, name='feuille'):
    rng = _np.random.default_rng(seed)
    def bruit(n, k):
        v = _np.zeros(n)
        for f, a in [(3, 1.0), (9, 0.5), (27, 0.3), (81, 0.18)]:
            pts = rng.normal(0, a, f + 2); v += _np.interp(_np.linspace(0, f + 1, n), _np.arange(f + 2), pts)
        return v / 1.6 * k
    m = _np.zeros((h, w), _np.uint8); y = _np.arange(h)[:, None]; x = _np.arange(w)[None, :]
    top = 14 + bruit(w, amp); bot = h - 14 - bruit(w, amp); lef = 14 + bruit(h, amp); rig = w - 14 - bruit(h, amp)
    inside = (y > top[None, :]) & (y < bot[None, :]) & (x > lef[:, None]) & (x < rig[:, None])
    m[inside] = 255
    mi = _I.fromarray(m).filter(_F.GaussianBlur(1.2))
    rgba = _I.new('RGBA', (w, h), (0, 0, 0, 0)); rgba.putalpha(mi); rgba.save(OUT + f'/masque_{name}.png', optimize=True)
    # brûlure : brun sombre près du bord, transparent au centre
    d = _np.asarray(mi.filter(_F.GaussianBlur(14))).astype(float) / 255
    burn = _np.clip((1 - d) * 2.2, 0, 1) * 0.55 * (_np.asarray(mi) > 0)
    b = _np.zeros((h, w, 4), _np.uint8); b[..., 0] = 92; b[..., 1] = 58; b[..., 2] = 28; b[..., 3] = (burn * 255).astype(_np.uint8)
    if name == 'feuille': _I.fromarray(b, 'RGBA').save(OUT + f'/bord_{name}.webp', quality=80)
feuille(820, 704, 7, name='feuille')
feuille(820, 704, 11, amp=9, name='feuille_dessous')

# Onglets de tissu en plusieurs couleurs et bouts (JONATHAN 17/12 : boutons voisins de couleurs différentes, pas tous en queue d'aronde).
_g = _np.asarray(_I.open(TMP + '/tab_vert.png')).astype(float)
_lum = (0.3 * _g[..., 0] + 0.59 * _g[..., 1] + 0.11 * _g[..., 2]) / 255
PALETTES = {
    'rouille': [[0, 40, 18, 12], [0.35, 120, 45, 28], [0.55, 168, 72, 44], [0.75, 212, 128, 88], [1, 240, 200, 160]],
    'ocre': [[0, 44, 30, 10], [0.35, 128, 88, 30], [0.55, 176, 128, 52], [0.75, 214, 176, 104], [1, 244, 222, 170]],
    'bleu': [[0, 16, 24, 32], [0.35, 52, 70, 88], [0.55, 82, 104, 124], [0.75, 140, 160, 176], [1, 210, 222, 228]],
}
def _teinte(stops):
    st = _np.array(stops, float); out = _np.zeros_like(_g)
    for c in range(3): out[..., c] = _np.interp(_lum, st[:, 0], st[:, c + 1])
    out[..., 3] = _g[..., 3]
    return _I.fromarray(out.astype('uint8'), 'RGBA')
def _carre(im):
    """Bout carré : la moitié droite (bord droit) recopiée en miroir à gauche."""
    w, h = im.size; half = int(w * 0.48)
    right = im.crop((w - half, 0, w, h)); out = _I.new('RGBA', (half * 2, h)); out.paste(right, (half, 0)); out.paste(right.transpose(_I.FLIP_LEFT_RIGHT), (0, 0))
    return out
tabs = {'vert': _I.open(TMP + '/tab_vert.png').convert('RGBA')}
for k, st in PALETTES.items(): tabs[k] = _teinte(st)
for k, im in tabs.items():
    if k in ('ocre', 'bleu'): im.save(OUT + f'/onglet_{k}.webp', quality=88)
    _carre(im).save(OUT + f'/onglet_{k}_carre.webp', quality=88)
