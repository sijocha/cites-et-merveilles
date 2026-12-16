// Scènes ancrées : la merveille d'un joueur peinte DANS son biome, pas posée dessus.
// Pour chaque paire biome × merveille qui a son image d'ambiance, `python3 scripts/scenes.py <dossier cites-merveilles/>`
// écrit dans src/assets/scenes/<biome>_<merveille>/ :
// - esplanade.webp : l'ambiance sans la merveille (esplanade aménagée, fondue dans le terrain) : l'image de départ ;
// - finale.webp : l'ambiance elle-même, en fondu quand la merveille est achevée ;
// - <calque>.webp : les calques recolorés à la lumière du biome ; chantier_<calque>.webp : le bloc visé en construction ;
// - scene.json : la place du cadre des merveilles dans le décor pour cette paire et la boîte des deux images.
// Les fichiers ne sont chargés que pour la paire affichée (URL seulement, pas d'import des images).
import type { BiomeId } from '../types/game';

type Box = [x: number, y: number, w: number, h: number];
interface Manifest {
  cadre: [number, number];
  merveille: Box;
  boite: Box;
  finale: boolean;
}

const WONDER_FRAME: [number, number] = [1664, 2408];

const manifests = import.meta.glob<Manifest>('../assets/scenes/*/scene.json', { eager: true, import: 'default' });
const urls = import.meta.glob<string>('../assets/scenes/*/*.webp', { eager: true, query: '?url', import: 'default' });

export interface Placed {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SceneArt {
  /** L'esplanade aménagée, sans merveille (couvre le socle des calques). */
  esplanade: { src: string } & Placed;
  /** L'image complète de la merveille achevée dans ce biome (null si elle ne se superpose pas à la pile). */
  finale: ({ src: string } & Placed) | null;
  /** Place un calque (boîte du cadre 1664 × 2408) en % du décor, à la place mesurée pour cette paire. */
  placeWonder: (box: Box) => Placed;
  /** Le calque recoloré à la lumière du biome. */
  layer: (file: string) => string | undefined;
  /** Le bloc en construction, recoloré. */
  chantier: (file: string) => string | undefined;
}

export function sceneArt(biome: BiomeId, wonderId: string): SceneArt | null {
  const dir = `../assets/scenes/${biome}_${wonderId}`;
  const m = manifests[`${dir}/scene.json`];
  const plate = urls[`${dir}/esplanade.webp`];
  if (!m || !plate) return null;
  const [W, H] = m.cadre;
  const pct = ([x, y, w, h]: Box): Placed => ({ left: (100 * x) / W, top: (100 * y) / H, width: (100 * w) / W, height: (100 * h) / H });
  const [mx, my, mw] = m.merveille;
  const s = mw / WONDER_FRAME[0];
  const fin = m.finale ? urls[`${dir}/finale.webp`] : undefined;
  return {
    esplanade: { src: plate, ...pct(m.boite) },
    finale: fin ? { src: fin, ...pct(m.boite) } : null,
    placeWonder: ([x, y, w, h]) => pct([mx + x * s, my + y * s, w * s, h * s]),
    layer: (file) => urls[`${dir}/${file}.webp`],
    chantier: (file) => urls[`${dir}/chantier_${file}.webp`],
  };
}
