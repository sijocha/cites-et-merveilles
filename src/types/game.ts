// Types du jeu Cités & Merveilles (règles v0.2)

export const RESOURCES = ['bois', 'metal', 'pierre', 'bloc'] as const;
export type Resource = (typeof RESOURCES)[number];
export type ResourceBag = Record<Resource, number>;

export type Family = 'INFRASTRUCTURE' | 'MILITARY' | 'SCIENTIFIC' | 'PRESTIGE';
export const SCIENCE_SYMBOLS = ['rouage', 'astrolabe', 'alambic', 'parchemin', 'balance'] as const;
export type ScienceSymbol = (typeof SCIENCE_SYMBOLS)[number];
export type BiomeId = 'montagneux' | 'fluvial' | 'desertique' | 'littoral';
export type Age = 1 | 2 | 3;
export type PlayerIndex = 0 | 1;

/**
 * Bibliothèque d'effets : toute carte, merveille ou biome est décrit avec ces briques.
 * Ajouter une merveille qui n'utilise que ces briques ne demande aucun code.
 */
export type Effect =
  // Immédiats (appliqués une fois)
  | { kind: 'coins'; amount: number }
  | { kind: 'force'; amount: number }
  | { kind: 'resources'; bag: Partial<ResourceBag> }
  // Permanents (conservés dans player.permanents)
  | { kind: 'income'; coins?: number; bag?: Partial<ResourceBag> }
  | { kind: 'reserveCap'; amount: number }
  | { kind: 'recycleBonus'; amount: number }
  | { kind: 'familyDiscount'; family: Family; amount: number }
  | { kind: 'conversion'; ratio: number }
  | { kind: 'blocIfBlocInfrastructure'; amount: number }
  | { kind: 'blocEveryTurns'; turns: number }
  // Modificateurs d'Âge (événements)
  | { kind: 'recycleBlocBonus'; amount: number }
  | { kind: 'assaultPvMultiplier'; factor: number }
  | { kind: 'noAggression' };

/** Briques de score de fin de partie (cartes Prestige). */
export type Scoring =
  | { kind: 'flat'; pv: number }
  | { kind: 'perFamily'; family: Family; pv: number }
  | { kind: 'perWonderSegment'; pv: number }
  | { kind: 'perAssaultWon'; pv: number }
  | { kind: 'coinsRate'; coinsPerPv: number };

export interface CardDef {
  id: string;
  name: string;
  family: Family;
  age: Age;
  coinCost: number;
  resourceCost: Partial<ResourceBag>;
  effects: Effect[];
  symbol?: ScienceSymbol;
  scoring?: Scoring[];
  art?: string;
}

export interface WonderSegmentDef {
  /** Total cumulé de ressources scellées nécessaire. */
  total: number;
  /** Minimum cumulé de Blocs scellés. */
  blocs: number;
  pv: number;
}

export interface WonderDef {
  id: string;
  name: string;
  biome: BiomeId;
  segments: WonderSegmentDef[];
}

export interface BiomeDef {
  id: BiomeId;
  name: string;
  description: string;
  /** Bonus partagés par les deux empires. */
  effects: Effect[];
}

export interface EventDef {
  id: string;
  name: string;
  story: string;
  description: string;
  /** Effets actifs pendant tout l'Âge, pour les deux joueurs. */
  effects: Effect[];
}

/** Une carte du marché : index 0 de la colonne = carte accessible. */
export interface MarketSlot {
  cardId: string;
  faceUp: boolean;
}

export interface PlayerState {
  name: string;
  isAI: boolean;
  coins: number;
  reserve: ResourceBag;
  gauge: { total: number; bloc: number };
  segments: number;
  force: number;
  symbols: ScienceSymbol[];
  built: string[];
  reserved: string | null;
  reservedThisAge: boolean;
  sabotagedThisAge: boolean;
  turnsPlayed: number;
  uniqueWonder: boolean;
  permanents: Effect[];
  assaultsWon: number;
  assaultPv: number;
}

export type CardAction = 'build' | 'recycleCoins' | 'recycleBloc' | 'reserve' | 'playReserved';

export interface TurnAction {
  /** Colonne du marché dont on prend la carte accessible. */
  column: number;
  action: CardAction;
  /** Sacrifier de la Force pour endommager la merveille adverse (une fois par Âge). */
  sabotage?: boolean;
  /** Conversion optionnelle (une par tour) : ressources données contre 1 Bloc. */
  convert?: Partial<ResourceBag>;
  /** Ressources scellées dans la jauge après l'action. */
  seal?: Partial<ResourceBag>;
}

export type VictoryKind = 'military' | 'science' | 'points';

export interface ScoreBreakdown {
  wonder: number;
  unique: number;
  prestige: number;
  military: number;
  science: number;
  coins: number;
  total: number;
}

export interface GameResult {
  winner: PlayerIndex;
  kind: VictoryKind;
  scores: [ScoreBreakdown, ScoreBreakdown];
}

export interface LogEntry {
  turn: number;
  player?: PlayerIndex;
  text: string;
}

export interface GameState {
  seed: number;
  rng: number;
  biome: BiomeId;
  wonderId: string;
  age: Age;
  /** Événement de l'Âge en cours. */
  eventId: string;
  usedEvents: string[];
  /** Ordre serpent des joueurs pour l'Âge (A B B A…). */
  order: PlayerIndex[];
  pick: number;
  current: PlayerIndex;
  turn: number;
  market: MarketSlot[][];
  removed: string[];
  discard: string[];
  players: [PlayerState, PlayerState];
  /** Tours de grâce restants (comptés en tours individuels). */
  graceTurnsLeft: number | null;
  /** Vrai entre deux Âges, jusqu'à ce que le joueur valide l'écran de passage. */
  awaitingAge: boolean;
  /** Production reçue par le joueur courant au début de son tour. */
  incomeThisTurn: TurnReport['income'];
  lastReport: TurnReport | null;
  finished: boolean;
  result: GameResult | null;
  log: LogEntry[];
}

export interface PlayerSetup {
  name: string;
  isAI?: boolean;
}

/** Ce qui s'est passé pendant un tour, pour l'affichage. */
export interface TurnReport {
  player: PlayerIndex;
  cardId: string;
  wasHidden: boolean;
  action: CardAction;
  playedReservedId?: string;
  income: { coins: number; resources: Partial<ResourceBag> };
  sealed: number;
  converted: boolean;
  sabotage: boolean;
  newSegments: number;
}
