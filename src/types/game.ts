// Types du jeu Cités & Merveilles (règles v0.4)

/** 5 matériaux : 3 courants dès l'Âge I, le Verre à l'Âge II, le Marbre à l'Âge III. */
export const RESOURCES = ['bois', 'argile', 'pierre', 'verre', 'marbre'] as const;
export type Resource = (typeof RESOURCES)[number];
export type ResourceBag = Record<Resource, number>;

export type Family = 'INFRASTRUCTURE' | 'MILITARY' | 'SCIENTIFIC' | 'PRESTIGE';
export const SCIENCE_SYMBOLS = ['rouage', 'astrolabe', 'alambic', 'parchemin', 'balance'] as const;
export type ScienceSymbol = (typeof SCIENCE_SYMBOLS)[number];
export type BiomeId = 'montagneux' | 'fluvial' | 'desertique' | 'littoral';
export type Age = 1 | 2 | 3;
export type PlayerIndex = 0 | 1;

/**
 * Bibliothèque d'effets : cartes, biomes, origines et événements sont décrits avec ces briques.
 * Une nouvelle carte ou merveille qui n'utilise que ces briques ne demande aucun code.
 */
export type Effect =
  // Immédiats (appliqués une fois)
  | { kind: 'coins'; amount: number }
  | { kind: 'force'; amount: number }
  | { kind: 'resources'; bag: Partial<ResourceBag> }
  /** Détruit des matériaux d'un type choisi dans le stock adverse. */
  | { kind: 'raid'; amount: number }
  // Permanents
  | { kind: 'income'; coins?: number; bag?: Partial<ResourceBag>; fromAge?: Age }
  | { kind: 'stockCap'; amount: number }
  | { kind: 'sellBonus'; amount: number }
  | { kind: 'familyDiscount'; family: Family; amount: number }
  | { kind: 'buyDiscount'; amount: number }
  | { kind: 'buyMalus'; resource: Resource; amount: number }
  // Modificateurs d'Âge (événements)
  /** Les grandes étapes s'achèvent sans sacrifice. */
  | { kind: 'noSacrifice' }
  | { kind: 'assaultPvMultiplier'; factor: number }
  | { kind: 'noAggression' };

/** Briques de score de fin de partie (cartes Prestige). */
export type Scoring =
  | { kind: 'flat'; pv: number }
  | { kind: 'perFamily'; family: Family; pv: number }
  | { kind: 'perWonderStep'; pv: number }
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
  /** Chaînage : gratuite (ni pièces ni matériaux) pour qui a déjà bâti la carte de ce nom, à un Âge précédent. */
  chainFrom?: string;
}

export interface WonderStepDef {
  name: string;
  /** Matériaux à poser sur le chantier. */
  recipe: Partial<ResourceBag>;
  pv: number;
  /** Grande étape : il faut sacrifier une carte pour l'achever. */
  major?: boolean;
  /** Étapes qui doivent être achevées avant celle-ci. */
  requires: number[];
  /** Dessin : [colonne 0–2, rangée depuis le bas, largeur en colonnes]. */
  cell: [number, number, number];
}

export interface WonderDef {
  id: string;
  name: string;
  /** Une phrase de légende, pour la présentation. */
  story: string;
  description: string;
  steps: WonderStepDef[];
}

export interface BiomeDef {
  id: BiomeId;
  name: string;
  description: string;
  effects: Effect[];
}

export interface DiscoveryDef {
  id: string;
  name: string;
  icon: string;
  description: string;
  effects: Effect[];
}

export interface OriginDef {
  id: string;
  name: string;
  story: string;
  description: string;
  effects: Effect[];
}

export interface EventDef {
  id: string;
  name: string;
  story: string;
  description: string;
  effects: Effect[];
}

/** Une carte posée sur le marché. Elle est prenable si aucune carte de la rangée suivante ne la recouvre. */
export interface MarketSlot {
  id: number;
  row: number;
  /** Position horizontale en demi-largeurs de carte. */
  x: number;
  cardId: string;
  faceUp: boolean;
  taken: boolean;
}

export interface PlayerState {
  name: string;
  isAI: boolean;
  biome: BiomeId;
  wonderId: string;
  originId: string;
  coins: number;
  stock: ResourceBag;
  /** Indices des étapes achevées. */
  doneSteps: number[];
  /** Matériaux posés sur chaque étape (même ordre que les étapes de la merveille). */
  sites: ResourceBag[];
  force: number;
  symbols: ScienceSymbol[];
  built: string[];
  /** Cartes sacrifiées sous la merveille. */
  sacrificed: string[];
  reserved: string | null;
  reservedThisAge: boolean;
  sabotagedThisAge: boolean;
  turnsPlayed: number;
  wonderDone: boolean;
  firstWonder: boolean;
  permanents: Effect[];
  discoveries: string[];
  /** Paliers de la piste militaire déjà déclenchés par ce joueur. */
  militaryLoot: number[];
  assaultsWon: number;
  assaultPv: number;
}

export type CardAction = 'build' | 'sell' | 'reserve' | 'playReserved' | 'sacrifice';

export interface TurnAction {
  /** Emplacement du marché dont on prend la carte. */
  slot: number;
  action: CardAction;
  /** Vendre la carte en réserve (2 pièces), en plus de l'action. */
  sellReserved?: boolean;
  /** Acheter 1 matériau (une fois par tour), avant la carte. */
  buy?: Resource;
  /** Matériaux posés sur le chantier, après la carte (le sacrifice achève la grande étape remplie). */
  place?: Partial<ResourceBag>;
  /** Étape de la merveille visée par la pose ou le sacrifice. */
  placeStep?: number;
  /** Découverte choisie si la carte construite double un symbole. */
  discovery?: string;
  /** Type de matériau visé par une carte Raid. */
  raidTarget?: Resource;
  /** Sacrifier de la Force pour détruire le chantier en cours de l'adversaire. */
  sabotage?: boolean;
}

export type VictoryKind = 'military' | 'science' | 'points';

export interface ScoreBreakdown {
  wonder: number;
  first: number;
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

export interface TurnReport {
  player: PlayerIndex;
  cardId: string;
  action: CardAction;
  playedReservedId?: string;
  soldReserved: boolean;
  bought?: Resource;
  income: { coins: number; resources: Partial<ResourceBag> };
  placed: number;
  newSteps: number;
  raid?: { target: Resource; destroyed: number };
  loot?: number;
  discovery?: string;
  sabotage: boolean;
}

export interface PrologueChoice {
  wonders: [string, string];
  origins: [string, string];
  chosen: boolean;
}

export interface GameState {
  seed: number;
  rng: number;
  phase: 'prologue' | 'ageIntro' | 'play' | 'finished';
  prologue: [PrologueChoice, PrologueChoice];
  age: Age;
  layoutName: string;
  eventId: string;
  usedEvents: string[];
  order: PlayerIndex[];
  pick: number;
  current: PlayerIndex;
  turn: number;
  market: MarketSlot[];
  discard: string[];
  /** Découvertes exposées, puis la pioche. */
  discoveryOffer: string[];
  discoveryDeck: string[];
  players: [PlayerState, PlayerState];
  graceTurnsLeft: number | null;
  incomeThisTurn: TurnReport['income'];
  lastReport: TurnReport | null;
  result: GameResult | null;
  log: LogEntry[];
}

export interface PlayerSetup {
  name: string;
  isAI?: boolean;
  biome?: BiomeId;
}
