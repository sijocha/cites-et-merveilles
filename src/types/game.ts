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
  | { kind: 'blocEveryTurns'; turns: number };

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
  effects: Effect[];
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
  effects: Effect[];
}

export interface PlayerState {
  name: string;
  isAI: boolean;
  biome: BiomeId;
  wonderId: string;
  coins: number;
  reserve: ResourceBag;
  gauge: { total: number; bloc: number };
  segments: number;
  force: number;
  symbols: ScienceSymbol[];
  built: string[];
  reserved: string | null;
  reservedThisAge: boolean;
  permanents: Effect[];
  assaultsWon: number;
  assaultPv: number;
}

export type CardAction = 'build' | 'recycleCoins' | 'recycleBloc' | 'reserve' | 'playReserved';

export interface TurnAction {
  cardId: string;
  action: CardAction;
  /** Conversion optionnelle (une par tour) : ressources données contre 1 Bloc. */
  convert?: Partial<ResourceBag>;
  /** Ressources scellées dans la jauge après l'action. */
  seal?: Partial<ResourceBag>;
}

export type VictoryKind = 'military' | 'science' | 'points';

export interface ScoreBreakdown {
  wonder: number;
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
  age: Age;
  turnInAge: number;
  turn: number;
  hands: [string[], string[]];
  removed: string[];
  discard: string[];
  players: [PlayerState, PlayerState];
  pending: [TurnAction | null, TurnAction | null];
  graceTurnsLeft: number | null;
  finished: boolean;
  result: GameResult | null;
  log: LogEntry[];
}

export interface PlayerSetup {
  name: string;
  biome: BiomeId;
  isAI?: boolean;
}
