// Constantes des règles v0.5 : à régler par simulation, jamais en dur ailleurs.
import type { Age, Resource } from '../types/game';

export const RULES = {
  startingCoins: 0,
  /** Cartes prises d'affilée par un joueur avant que la main passe (1 = A B A B, 2 = serpent A B B A). */
  picksPerTurn: 1,
  /** Salaire versé par le souverain à l'architecte, chaque tour. */
  salary: 2,
  stockCap: 10,
  sellCoins: 2,
  sellReservedCoins: 2,
  buyPrice: 2,
  /** Surcoût d'achat des matériaux rares. */
  rareSurcharge: { bois: 0, argile: 0, pierre: 0, verre: 0, marbre: 1 } as Record<Resource, number>,
  /** Âge à partir duquel chaque matériau existe (production et achat). */
  unlockAge: { bois: 1, argile: 1, pierre: 1, verre: 2, marbre: 3 } as Record<Resource, Age>,
  /** Piste militaire en tir à la corde : victoire quand on a 10 de Force de plus que l'adversaire. */
  militaryVictory: 10,
  /** Paliers d'avance militaire : l'adversaire perd des pièces, une fois par palier. */
  militaryLoot: [
    { at: 4, coins: 3 },
    { at: 7, coins: 5 },
  ],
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
} as const;
