// Gabarit commun : 40 ressources dont 21 Blocs, 20 PV, 3 à 5 segments.
// Les segments ne rapportent que des PV : les bonus viennent du biome.
// Les deux empires bâtissent la merveille du biome tiré ; le premier à l'achever la rend unique.
// Une nouvelle merveille n'utilisant que la bibliothèque d'effets s'ajoute ici sans code.
import type { BiomeId, WonderDef } from '../types/game';

export const WONDER_BUDGET = { total: 40, blocs: 21, pv: 20, minSegments: 3, maxSegments: 5 } as const;

export const WONDERS: WonderDef[] = [
  {
    id: 'colosse',
    name: 'Le Colosse de Granit',
    biome: 'montagneux',
    segments: [
      { total: 11, blocs: 6, pv: 4 },
      { total: 25, blocs: 14, pv: 6 },
      { total: 40, blocs: 21, pv: 10 },
    ],
  },
  {
    id: 'jardins',
    name: 'Les Jardins Suspendus',
    biome: 'fluvial',
    segments: [
      { total: 9, blocs: 4, pv: 3 },
      { total: 19, blocs: 10, pv: 4 },
      { total: 29, blocs: 15, pv: 5 },
      { total: 40, blocs: 21, pv: 8 },
    ],
  },
  {
    id: 'necropole',
    name: 'La Nécropole Astrale',
    biome: 'desertique',
    segments: [
      { total: 11, blocs: 6, pv: 4 },
      { total: 25, blocs: 14, pv: 6 },
      { total: 40, blocs: 21, pv: 10 },
    ],
  },
  {
    id: 'phare',
    name: 'Le Grand Phare Éternel',
    biome: 'littoral',
    segments: [
      { total: 6, blocs: 3, pv: 2 },
      { total: 12, blocs: 6, pv: 3 },
      { total: 21, blocs: 10, pv: 4 },
      { total: 30, blocs: 15, pv: 5 },
      { total: 40, blocs: 21, pv: 6 },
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
