"""Rature à l'encre provisoire (trait de plume repassé deux fois, pression variable, encre sèche).
Sortie : src/assets/ui/encre_rature.webp. À remplacer par la planche peinte (prompt R)."""
import math, random
from PIL import Image, ImageDraw, ImageFilter
random.seed(7)
W, H, S = 420, 90, 3
im = Image.new('L', (W*S, H*S), 0)
d = ImageDraw.Draw(im)
def stroke(y0, y1, amp, w0, phase):
    n = 160
    for i in range(n):
        t = i/(n-1)
        x = (10 + t*(W-20))*S
        y = (y0 + (y1-y0)*t + amp*math.sin(t*math.pi*2.2+phase) + random.uniform(-0.6,0.6))*S
        p = math.sin(math.pi*min(1, t*1.15)) ** 0.6   # attaque, puis plume qui se relève
        w = max(1.2, w0*(0.35+0.75*p)*random.uniform(0.85,1.1))*S
        a = int(255*min(1, 0.55+0.6*p))
        d.ellipse([x-w, y-w*0.7, x+w, y+w*0.7], fill=a)
stroke(52, 40, 4, 5.5, 0.3)
stroke(44, 50, 3, 3.8, 2.1)
im = im.resize((W, H), Image.LANCZOS)
# encre sèche : trous de grain dans le trait
grain = Image.effect_noise((W, H), 70).filter(ImageFilter.GaussianBlur(0.6))
im = Image.composite(im, im.point(lambda v: int(v*0.55)), grain.point(lambda v: 255 if v > 95 else 0))
out = Image.new('RGBA', (W, H), (38, 26, 16, 0)); out.putalpha(im)
out.save('src/assets/ui/encre_rature.webp', quality=92)
