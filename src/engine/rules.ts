// Constantes des règles v0.4 : à régler par simulation, jamais en dur ailleurs.
import type { Age, Resource } from '../types/game';

export const RULES = {
  startingCoins: 0,
  /** Salaire versé par le souverain à l'architecte, chaque tour. */
  salary: 3,
  stockCap: 12,
  sellCoins: 2,
  sellReservedCoins: 2,
  buyPrice: 2,
  /** Âge à partir duquel chaque matériau existe (production et achat). */
  unlockAge: { bois: 1, argile: 1, pierre: 1, verre: 2, marbre: 3 } as Record<Resource, Age>,
  militaryVictory: 15,
  scienceVictory: 5,
  assaultPv: [2, 4, 6],
  assaultPillage: [1, 2, 3],
  sabotageForceCost: 4,
  /** Matériaux détruits au maximum sur le chantier adverse par un sabotage. */
  sabotageDamage: 3,
  graceTurnsPerPlayer: 2,
  firstWonderPv: 3,
  coinsPerPv: 3,
  pvPerSymbol: 2,
  duplicateSymbolCoins: 2,
} as const;
