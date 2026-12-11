// Décors peints des biomes : le paysage derrière la merveille, en couches pour la parallaxe.
// Les images viennent du dossier partagé biomes/<id>/couches/ et sont préparées par
// `python3 scripts/biomes.py <dossier biomes/>`. biome.json donne, en pixels du décor (2688 × 1512),
// la boîte de chaque couche et la place où se pose le cadre peint des merveilles (1664 × 2408, commun).
// Ordre d'empilement : ciel → décor → débarcadère → merveille → promontoire (premier plan).
// Un biome sans décor garde le fond parchemin.
import type { BiomeId } from '../types/game';

type Box = [x: number, y: number, w: number, h: number];
interface Manifest {
  cadre: [number, number];
  couches: Record<string, Box>;
  merveille: Box;
}

/** Cadre commun des calques de merveille (voir wonderArt.ts). */
const WONDER_FRAME: [number, number] = [1664, 2408];

const manifests = import.meta.glob<Manifest>('../assets/biomes/*/biome.json', { eager: true, import: 'default' });
const urls = import.meta.glob<string>('../assets/biomes/*/*.webp', { eager: true, query: '?url', import: 'default' });

export interface BiomeLayer {
  key: string;
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface BiomeArt {
  /** Largeur / hauteur du décor. */
  ratio: number;
  /** Couches derrière la merveille (ciel, décor, débarcadère), du fond vers l'avant. */
  back: BiomeLayer[];
  /** Couches devant la merveille (promontoire). */
  front: BiomeLayer[];
  /** Centre horizontal de la merveille, en fraction de la largeur du décor (pour cadrer la scène). */
  focusX: number;
  /** Place un calque de merveille (boîte en pixels du cadre 1664 × 2408) en % du décor. */
  placeWonder: (box: Box) => { left: number; top: number; width: number; height: number };
}

const BACK = ['ciel', 'decor', 'debarcadere'];
const FRONT = ['promontoire'];

export function biomeArt(id: BiomeId): BiomeArt | null {
  const m = manifests[`../assets/biomes/${id}/biome.json`];
  if (!m) return null;
  const [W, H] = m.cadre;
  const pct = ([x, y, w, h]: Box) => ({ left: (100 * x) / W, top: (100 * y) / H, width: (100 * w) / W, height: (100 * h) / H });
  const layers = (names: string[]) =>
    names
      .map((key) => ({ key, src: urls[`../assets/biomes/${id}/${key}.webp`], box: m.couches[key] }))
      .filter((l) => l.src && l.box)
      .map(({ key, src, box }) => ({ key, src, ...pct(box) }));
  const [mx, my, mw] = m.merveille;
  const s = mw / WONDER_FRAME[0];
  return {
    ratio: W / H,
    back: layers(BACK),
    front: layers(FRONT),
    focusX: (mx + mw / 2) / W,
    placeWonder: ([x, y, w, h]) => pct([mx + x * s, my + y * s, w * s, h * s]),
  };
}
