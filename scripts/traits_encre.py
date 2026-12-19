"""Traits d'encre provisoires (en attendant la planche Gemini « N ») : filets tracés à la plume, effilés, à l'épaisseur
qui varie, avec des manques de plume et un peu de grain. Sortie : src/assets/ui/encre_<n>.webp (1600 × 36, fond transparent).
Usage : python3 scripts/traits_encre.py"""
import numpy as np
from PIL import Image, ImageFilter

W, H, S = 1600, 36, 4  # dessin sur-échantillonné ×4 puis réduit
INK = (52, 34, 20)


def stroke(rng, y0, amp, width, taper=0.12, gaps=3, alpha=1.0):
    w, h = W * S, H * S
    x = np.arange(w)
    t = x / w
    # ondulation lente de la main + petit tremblement
    y = y0 * S + amp * S * (np.sin(t * np.pi * rng.uniform(1.2, 2.2) + rng.uniform(0, 6)) + 0.35 * np.sin(t * np.pi * rng.uniform(5, 9)))
    y += np.convolve(rng.normal(0, 0.6 * S, w), np.ones(60) / 60, 'same')
    # épaisseur : appui au départ, s'allège, reprend ; effilé aux deux bouts
    th = width * S * (0.75 + 0.35 * np.sin(t * np.pi * rng.uniform(1, 3) + rng.uniform(0, 6)))
    th *= np.clip(np.minimum(t, 1 - t) / taper, 0, 1) ** 0.6
    a = np.zeros((h, w), np.float32)
    yy = np.arange(h)[:, None]
    d = np.abs(yy - y[None, :]) - th[None, :] / 2
    a = np.clip(0.5 - d / (1.2 * S), 0, 1)
    # manques de plume (plume qui sèche)
    for _ in range(gaps):
        c, l = rng.uniform(0.15, 0.9), rng.uniform(0.01, 0.04)
        m = np.exp(-((t - c) / l) ** 2) * rng.uniform(0.3, 0.7)
        a *= (1 - m)[None, :]
    return a * alpha


def render(layers, seed, ink=INK):
    rng = np.random.default_rng(seed)
    a = np.zeros((H * S, W * S), np.float32)
    for kw in layers:
        a = np.maximum(a, stroke(rng, **kw))
    grain = rng.uniform(0.82, 1.0, a.shape).astype(np.float32)
    a = a * grain
    img = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)).resize((W, H), Image.LANCZOS)
    rgba = Image.new('RGBA', (W, H), ink + (0,))
    rgba.putalpha(img)
    return rgba


VARIANTS = {
    1: [dict(y0=18, amp=1.6, width=5.5)],                                            # filet simple
    2: [dict(y0=16, amp=1.4, width=5.5), dict(y0=25, amp=1.2, width=2.2, alpha=0.6)],  # filet doublé
    3: [dict(y0=18, amp=2.2, width=3.6, gaps=5)],                                    # trait léger
}

CREAM = (233, 216, 178)


def oval(seed, w=360, h=120, width=4.0):
    """Ovale tracé d'un geste, qui ne se referme pas tout à fait : entoure le choix retenu."""
    rng = np.random.default_rng(seed)
    a = np.zeros((h * S, w * S), np.float32)
    yy, xx = np.mgrid[0:h * S, 0:w * S].astype(np.float32)
    n = 900
    t = np.linspace(-0.35, 2 * np.pi + 0.25, n)
    cx, cy, rx, ry = w * S / 2, h * S / 2, w * S * 0.43, h * S * 0.33
    wob = 1 + 0.03 * np.sin(t * 3 + rng.uniform(0, 6))
    px = cx + rx * wob * np.cos(t) + np.linspace(0, -0.04 * w * S, n)
    py = cy + ry * wob * np.sin(t) * (1 + 0.06 * np.cos(t)) + np.linspace(-0.06 * h * S, 0.05 * h * S, n)
    k = np.linspace(0, 1, n)
    th = width * S * (0.55 + 0.6 * np.sin(np.pi * k) ** 0.7)
    for x, y, r in zip(px, py, th):
        x0, x1 = int(max(0, x - r - 4)), int(min(w * S, x + r + 4))
        y0, y1 = int(max(0, y - r - 4)), int(min(h * S, y + r + 4))
        d = np.hypot(xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y) - r / 2
        a[y0:y1, x0:x1] = np.maximum(a[y0:y1, x0:x1], np.clip(0.5 - d / (1.2 * S), 0, 1))
    a *= rng.uniform(0.85, 1.0, a.shape).astype(np.float32)
    img = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
    out = Image.new('RGBA', (w, h), (122, 44, 26, 0))
    out.putalpha(img)
    return out


if __name__ == '__main__':
    for n, layers in VARIANTS.items():
        render(layers, 100 + n).save(f'src/assets/ui/encre_{n}.webp', lossless=False, quality=90)
        render(layers, 100 + n, CREAM).save(f'src/assets/ui/encre_{n}_clair.webp', lossless=False, quality=90)
        print('encre', n)
    oval(7).save('src/assets/ui/encre_ovale.webp', lossless=False, quality=90)
    print('ovale')
