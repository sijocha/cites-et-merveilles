// Constantes des règles v0.2 : à régler par simulation, jamais en dur ailleurs.
export const RULES = {
  startingCoins: 3,
  baseIncome: 3,
  reserveCap: 10,
  recycleCoins: 2,
  recycleBloc: 1,
  handSize: 8,
  removedPerAge: 4,
  militaryVictory: 15,
  scienceVictory: 5,
  assaultPv: [2, 4, 6],
  assaultPillage: [1, 2, 3],
  graceTurns: 2,
  coinsPerPv: 3,
  pvPerSymbol: 2,
  duplicateSymbolCoins: 2,
  reservationsPerAge: 1,
} as const;
