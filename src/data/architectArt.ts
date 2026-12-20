// Apparence des architectes : portraits peints (scripts/portraits.py, planche S) et bannières peintes (scripts/bannieres.py).
// Le portrait et la bannière ne sont pas dans l'état de partie : chaque téléphone retient ceux des architectes qui y ont joué
// (clé `cm-apparences`, par nom). Un architecte inconnu (rival IA, ami en ligne) reçoit un portrait et une bannière tirés de son nom.
import type { CSSProperties } from 'react';
import type { BiomeId } from '../types/game';

const big = import.meta.glob<string>('../assets/ui/portrait_*.webp', { eager: true, query: '?url', import: 'default' });
const mini = import.meta.glob<string>('../assets/ui/portrait_*_mini.webp', { eager: true, query: '?url', import: 'default' });
/** Autant de portraits que de tableaux découpés (8 emplacements « à venir » tant qu'il n'y en a aucun). */
export const PORTRAIT_COUNT = Object.keys(mini).length || 8;
export const BANNER_COUNT = 8;
/** Portrait en buste (3:4), ou undefined tant que la planche n'est pas découpée. */
export const portraitSrc = (i: number): string | undefined => big[`../assets/ui/portrait_${i + 1}.webp`];
/** Portrait recadré sur le visage, pour les médaillons ronds. */
export const portraitMini = (i: number): string | undefined => mini[`../assets/ui/portrait_${i + 1}_mini.webp`];

const bannerImgs = import.meta.glob<string>('../assets/ui/banniere_?.webp', { eager: true, query: '?url', import: 'default' });
const bannerMasks = import.meta.glob<string>('../assets/ui/banniere_?_tissu.png', { eager: true, query: '?url', import: 'default' });
/** Couleur du tissu des bannières sur chaque terre. */
export const LAND_TINT: Record<BiomeId, string> = { desertique: '#c9934a', fluvial: '#4f8a7a', littoral: '#4f6c9a', montagneux: '#8e5a48' };
/** Variables CSS d'une bannière peinte (`.pg-banner`, `.ban`) : l'image, le masque du tissu, et la teinte de la terre. */
export const bannerStyle = (i: number, tint?: string) =>
  ({
    '--bn': `url(${bannerImgs[`../assets/ui/banniere_${i + 1}.webp`]})`,
    '--bn-m': `url(${bannerMasks[`../assets/ui/banniere_${i + 1}_tissu.png`]})`,
    ...(tint ? { '--bn-tint': tint } : {}),
  }) as CSSProperties;

export interface Look {
  portrait: number;
  banner: number;
}
const LOOKS_KEY = 'cm-apparences';
const readLooks = (): Record<string, Look> => {
  try {
    return JSON.parse(localStorage.getItem(LOOKS_KEY) ?? '{}');
  } catch {
    return {};
  }
};
/** Retient l'apparence d'un architecte qui joue sur ce téléphone. */
export function rememberLook(name: string, look: Look) {
  try {
    localStorage.setItem(LOOKS_KEY, JSON.stringify({ ...readLooks(), [name]: { portrait: look.portrait, banner: look.banner } }));
  } catch {
    /* stockage plein ou interdit : l'apparence sera tirée du nom */
  }
}
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
/** Apparence d'un architecte : celle choisie sur ce téléphone, sinon tirée de son nom (jamais le portrait de `avoid`). */
export function lookOf(name: string, avoid?: Look): Look {
  const known = readLooks()[name];
  if (known) return known;
  const h = hash(name);
  let portrait = h % PORTRAIT_COUNT;
  if (avoid && portrait === avoid.portrait) portrait = (portrait + 1) % PORTRAIT_COUNT;
  let banner = (h >>> 8) % BANNER_COUNT;
  if (avoid && banner === avoid.banner) banner = (banner + 3) % BANNER_COUNT;
  return { portrait, banner };
}
