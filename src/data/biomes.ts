// Chaque empire reçoit un biome tiré au hasard : un bonus et un malus.
import type { BiomeDef, BiomeId } from '../types/game';

export const BIOMES: Record<BiomeId, BiomeDef> = {
  montagneux: {
    id: 'montagneux',
    name: 'Montagneux',
    description: '+1 Pierre par tour. Acheter du Bois coûte 1 pièce de plus.',
    effects: [
      { kind: 'income', bag: { pierre: 1 } },
      { kind: 'buyMalus', resource: 'bois', amount: 1 },
    ],
  },
  fluvial: {
    id: 'fluvial',
    name: 'Fluvial',
    description: "+1 Argile par tour. Acheter de la Pierre coûte 1 pièce de plus.",
    effects: [
      { kind: 'income', bag: { argile: 1 } },
      { kind: 'buyMalus', resource: 'pierre', amount: 1 },
    ],
  },
  desertique: {
    id: 'desertique',
    name: 'Désertique',
    description: "+1 Verre par tour dès l'Âge II, les cartes Scientifiques coûtent 1 pièce de moins. Acheter de l'Argile coûte 1 pièce de plus.",
    effects: [
      { kind: 'income', bag: { verre: 1 }, fromAge: 2 },
      { kind: 'familyDiscount', family: 'SCIENTIFIC', amount: 1 },
      { kind: 'buyMalus', resource: 'argile', amount: 1 },
    ],
  },
  littoral: {
    id: 'littoral',
    name: 'Littoral',
    description: 'Vendre une carte rapporte 1 pièce de plus. Acheter du Verre coûte 1 pièce de plus.',
    effects: [
      { kind: 'sellBonus', amount: 1 },
      { kind: 'buyMalus', resource: 'verre', amount: 1 },
    ],
  },
};

export const BIOME_IDS = Object.keys(BIOMES) as BiomeId[];
