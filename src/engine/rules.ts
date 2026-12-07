// Constantes des règles v0.3 : à régler par simulation, jamais en dur ailleurs.
export const RULES = {
  startingCoins: 0,
  baseIncome: 3,
  reserveCap: 10,
  recycleCoins: 2,
  recycleBloc: 1,
  /** Cartes retirées face cachée à chaque Âge (20 − 4 = 16 cartes au marché). */
  removedPerAge: 4,
  /** Hauteur des 3 colonnes du marché. Dans une colonne, les cartes alternent face visible / face cachée. */
  marketColumns: [6, 5, 5],
  militaryVictory: 15,
  scienceVictory: 5,
  assaultPv: [2, 4, 6],
  assaultPillage: [1, 2, 3],
  /** Sabotage : Force sacrifiée et dégâts infligés à la jauge adverse. */
  sabotageForceCost: 4,
  sabotageDamage: { total: 6, bloc: 3 },
  /** Tours de grâce par joueur après l'achèvement d'une merveille. */
  graceTurnsPerPlayer: 2,
  uniqueWonderPv: 5,
  coinsPerPv: 3,
  pvPerSymbol: 2,
  duplicateSymbolCoins: 2,
} as const;
