// Gabarit commun : 40 ressources dont 21 Blocs, 20 PV, 3 à 5 segments.
// Une nouvelle merveille n'utilisant que la bibliothèque d'effets s'ajoute ici sans code.
import type { BiomeId, WonderDef } from '../types/game';

export const WONDER_BUDGET = { total: 40, blocs: 21, pv: 20, minSegments: 3, maxSegments: 5 } as const;

export const WONDERS: WonderDef[] = [
  {
    id: 'colosse',
    name: 'Le Colosse de Granit',
    biome: 'montagneux',
    segments: [
      { total: 11, blocs: 6, pv: 4, effects: [{ kind: 'force', amount: 2 }] },
      { total: 25, blocs: 14, pv: 6, effects: [{ kind: 'force', amount: 2 }] },
      { total: 40, blocs: 21, pv: 10, effects: [] },
    ],
  },
  {
    id: 'jardins',
    name: 'Les Jardins Suspendus',
    biome: 'fluvial',
    segments: [
      { total: 9, blocs: 4, pv: 3, effects: [{ kind: 'coins', amount: 3 }] },
      { total: 19, blocs: 10, pv: 4, effects: [{ kind: 'recycleBonus', amount: 1 }] },
      { total: 29, blocs: 15, pv: 5, effects: [{ kind: 'income', bag: { pierre: 1 } }] },
      { total: 40, blocs: 21, pv: 8, effects: [] },
    ],
  },
  {
    id: 'necropole',
    name: 'La Nécropole Astrale',
    biome: 'desertique',
    segments: [
      { total: 11, blocs: 6, pv: 4, effects: [{ kind: 'coins', amount: 3 }] },
      { total: 25, blocs: 14, pv: 6, effects: [{ kind: 'familyDiscount', family: 'SCIENTIFIC', amount: 1 }] },
      { total: 40, blocs: 21, pv: 10, effects: [] },
    ],
  },
  {
    id: 'phare',
    name: 'Le Grand Phare Éternel',
    biome: 'littoral',
    segments: [
      { total: 6, blocs: 3, pv: 2, effects: [{ kind: 'coins', amount: 2 }] },
      { total: 12, blocs: 6, pv: 3, effects: [{ kind: 'force', amount: 1 }] },
      { total: 21, blocs: 10, pv: 4, effects: [{ kind: 'coins', amount: 3 }] },
      { total: 30, blocs: 15, pv: 5, effects: [{ kind: 'reserveCap', amount: 3 }] },
      { total: 40, blocs: 21, pv: 6, effects: [] },
    ],
  },
];

export const getWonder = (id: string): WonderDef => {
  const w = WONDERS.find((x) => x.id === id);
  if (!w) throw new Error(`Merveille inconnue : ${id}`);
  return w;
};

/** Plusieurs merveilles par biome sont prévues : la première est celle par défaut. */
export const wondersForBiome = (biome: BiomeId): WonderDef[] => WONDERS.filter((w) => w.biome === biome);
