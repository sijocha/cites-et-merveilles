// Le biome est tiré au hasard et partagé : ses bonus s'appliquent aux deux empires.
import type { BiomeDef, BiomeId } from '../types/game';

export const BIOMES: Record<BiomeId, BiomeDef> = {
  montagneux: {
    id: 'montagneux',
    name: 'Montagneux',
    description: 'Les carrières abondent : chaque empire reçoit +1 Bloc par tour dès sa première Infrastructure de Bloc.',
    effects: [{ kind: 'blocIfBlocInfrastructure', amount: 1 }],
  },
  fluvial: {
    id: 'fluvial',
    name: 'Fluvial',
    description: 'Le fleuve porte le commerce : chaque empire peut convertir 3 ressources en 1 Bloc, une fois par tour.',
    effects: [{ kind: 'conversion', ratio: 3 }],
  },
  desertique: {
    id: 'desertique',
    name: 'Désertique',
    description: 'Les étoiles guident les savants : cartes Scientifiques −1 pièce, et 1 Bloc tous les 3 tours.',
    effects: [
      { kind: 'familyDiscount', family: 'SCIENTIFIC', amount: 1 },
      { kind: 'blocEveryTurns', turns: 3 },
    ],
  },
  littoral: {
    id: 'littoral',
    name: 'Littoral',
    description: 'Les ports enrichissent les cités : +1 pièce par tour et recyclage +1 pièce.',
    effects: [
      { kind: 'income', coins: 1 },
      { kind: 'recycleBonus', amount: 1 },
    ],
  },
};

export const BIOME_IDS = Object.keys(BIOMES) as BiomeId[];
