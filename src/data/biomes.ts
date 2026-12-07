import type { BiomeDef, BiomeId } from '../types/game';

export const BIOMES: Record<BiomeId, BiomeDef> = {
  montagneux: {
    id: 'montagneux',
    name: 'Montagneux',
    description: "1 Métal par tour. +1 Bloc par tour dès qu'une Infrastructure de Bloc est construite.",
    effects: [
      { kind: 'income', bag: { metal: 1 } },
      { kind: 'blocIfBlocInfrastructure', amount: 1 },
    ],
  },
  fluvial: {
    id: 'fluvial',
    name: 'Fluvial',
    description: '1 Pierre par tour. Peut convertir 3 ressources en 1 Bloc, une fois par tour.',
    effects: [
      { kind: 'income', bag: { pierre: 1 } },
      { kind: 'conversion', ratio: 3 },
    ],
  },
  desertique: {
    id: 'desertique',
    name: 'Désertique',
    description: '1 Bloc tous les 2 tours. Cartes Scientifiques −1 pièce.',
    effects: [
      { kind: 'blocEveryTurns', turns: 2 },
      { kind: 'familyDiscount', family: 'SCIENTIFIC', amount: 1 },
    ],
  },
  littoral: {
    id: 'littoral',
    name: 'Littoral',
    description: '+1 pièce par tour. Recyclage à 3 pièces au lieu de 2.',
    effects: [
      { kind: 'income', coins: 1 },
      { kind: 'recycleBonus', amount: 1 },
    ],
  },
};

export const BIOME_IDS = Object.keys(BIOMES) as BiomeId[];
