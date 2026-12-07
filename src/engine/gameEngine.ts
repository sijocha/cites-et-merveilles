// Moteur pur et déterministe de Cités & Merveilles (règles v0.3).
// Aucune dépendance au navigateur : il tourne côté client (solo, IA) comme dans une Edge Function.
import { CARDS, getCard } from '../data/cards';
import { BIOMES, BIOME_IDS } from '../data/biomes';
import { EVENTS, getEvent } from '../data/events';
import { getWonder, wondersForBiome } from '../data/wonders';
import { RULES } from './rules';
import { nextRandom, shuffle } from './random';
import {
  RESOURCES,
  type Age,
  type BiomeId,
  type CardDef,
  type Effect,
  type GameResult,
  type GameState,
  type MarketSlot,
  type PlayerIndex,
  type PlayerSetup,
  type PlayerState,
  type Resource,
  type ResourceBag,
  type ScoreBreakdown,
  type TurnAction,
  type TurnReport,
} from '../types/game';

// ---------- Outils ressources

export const emptyBag = (): ResourceBag => ({ bois: 0, metal: 0, pierre: 0, bloc: 0 });
export const bagTotal = (bag: Partial<ResourceBag>): number =>
  RESOURCES.reduce((sum, r) => sum + (bag[r] ?? 0), 0);

const addBag = (target: ResourceBag, bag: Partial<ResourceBag>, sign = 1) => {
  for (const r of RESOURCES) target[r] += sign * (bag[r] ?? 0);
};
const hasBag = (source: ResourceBag, bag: Partial<ResourceBag>) =>
  RESOURCES.every((r) => (bag[r] ?? 0) >= 0 && source[r] >= (bag[r] ?? 0));

/** Ressource la plus abondante (égalités : bois, métal, pierre, bloc). */
const largestResource = (bag: ResourceBag): Resource | null => {
  let best: Resource | null = null;
  for (const r of RESOURCES) if (bag[r] > 0 && (best === null || bag[r] > bag[best])) best = r;
  return best;
};

const clone = <T,>(value: T): T => structuredClone(value);
export const other = (p: PlayerIndex): PlayerIndex => (p === 0 ? 1 : 0);

// ---------- Effets actifs : biome commun + événement de l'Âge + cartes du joueur

export const activeEffects = (state: GameState, player: PlayerState): Effect[] => [
  ...BIOMES[state.biome].effects,
  ...getEvent(state.eventId).effects,
  ...player.permanents,
];

const sumEffect = (effects: Effect[], pick: (e: Effect) => number) => effects.reduce((s, e) => s + pick(e), 0);

export const reserveCap = (state: GameState, player: PlayerState) =>
  RULES.reserveCap + sumEffect(activeEffects(state, player), (e) => (e.kind === 'reserveCap' ? e.amount : 0));

export const recycleCoins = (state: GameState, player: PlayerState) =>
  RULES.recycleCoins + sumEffect(activeEffects(state, player), (e) => (e.kind === 'recycleBonus' ? e.amount : 0));

export const recycleBlocs = (state: GameState, player: PlayerState) =>
  RULES.recycleBloc + sumEffect(activeEffects(state, player), (e) => (e.kind === 'recycleBlocBonus' ? e.amount : 0));

export const conversionRatio = (state: GameState, player: PlayerState): number | null => {
  const ratios = activeEffects(state, player).flatMap((e) => (e.kind === 'conversion' ? [e.ratio] : []));
  return ratios.length ? Math.min(...ratios) : null;
};

export const aggressionAllowed = (state: GameState) =>
  !getEvent(state.eventId).effects.some((e) => e.kind === 'noAggression');

export const cardCost = (state: GameState, player: PlayerState, card: CardDef) => {
  const discount = sumEffect(activeEffects(state, player), (e) =>
    e.kind === 'familyDiscount' && e.family === card.family ? e.amount : 0,
  );
  return { coins: Math.max(1, card.coinCost - discount), resources: card.resourceCost };
};

export const canAfford = (state: GameState, player: PlayerState, card: CardDef) => {
  const cost = cardCost(state, player, card);
  return player.coins >= cost.coins && hasBag(player.reserve, cost.resources);
};

// ---------- Marché

/** Carte accessible d'une colonne (null si la colonne est vide). */
export const accessibleCard = (state: GameState, column: number): string | null =>
  state.market[column]?.[0]?.cardId ?? null;

const buildMarket = (cards: string[]): MarketSlot[][] => {
  const market: MarketSlot[][] = [];
  let i = 0;
  for (const height of RULES.marketColumns) {
    const column: MarketSlot[] = [];
    for (let k = 0; k < height; k++) column.push({ cardId: cards[i++], faceUp: k % 2 === 0 });
    market.push(column);
  }
  return market;
};

// ---------- Mise en place

const createPlayer = (setup: PlayerSetup): PlayerState => ({
  name: setup.name,
  isAI: setup.isAI ?? false,
  coins: RULES.startingCoins,
  reserve: emptyBag(),
  gauge: { total: 0, bloc: 0 },
  segments: 0,
  force: 0,
  symbols: [],
  built: [],
  reserved: null,
  reservedThisAge: false,
  sabotagedThisAge: false,
  turnsPlayed: 0,
  uniqueWonder: false,
  permanents: [],
  assaultsWon: 0,
  assaultPv: 0,
});

const random = (state: GameState) => {
  const r = nextRandom(state.rng);
  state.rng = r.state;
  return r.value;
};

const log = (state: GameState, text: string, player?: PlayerIndex) => {
  state.log.push({ turn: state.turn, player, text });
};

/** Ordre serpent : A B B A A B B A… */
const snakeOrder = (first: PlayerIndex, picks: number): PlayerIndex[] =>
  Array.from({ length: picks }, (_, i) => (Math.floor((i + 1) / 2) % 2 === 0 ? first : other(first)));

const dealAge = (state: GameState, age: Age, first: PlayerIndex) => {
  const ageCards = CARDS.filter((c) => c.age === age).map((c) => c.id);
  const { result, rng } = shuffle(ageCards, state.rng);
  state.rng = rng;
  state.age = age;
  state.removed.push(...result.slice(0, RULES.removedPerAge));
  state.market = buildMarket(result.slice(RULES.removedPerAge));
  const picks = state.market.reduce((s, c) => s + c.length, 0);
  state.order = snakeOrder(first, picks);
  state.pick = 0;
  const available = EVENTS.filter((e) => !state.usedEvents.includes(e.id));
  const event = available[Math.floor(random(state) * available.length)];
  state.eventId = event.id;
  state.usedEvents.push(event.id);
  for (const p of state.players) {
    p.reservedThisAge = false;
    p.sabotagedThisAge = false;
  }
  state.awaitingAge = true;
  log(state, `Âge ${age} — événement : ${event.name}`);
};

export const createGame = (setups: [PlayerSetup, PlayerSetup], seed: number, options: { biome?: BiomeId } = {}): GameState => {
  const state: GameState = {
    seed,
    rng: seed >>> 0,
    biome: 'montagneux',
    wonderId: '',
    age: 1,
    eventId: EVENTS[0].id,
    usedEvents: [],
    order: [],
    pick: 0,
    current: 0,
    turn: 0,
    market: [],
    removed: [],
    discard: [],
    players: [createPlayer(setups[0]), createPlayer(setups[1])],
    graceTurnsLeft: null,
    awaitingAge: true,
    incomeThisTurn: { coins: 0, resources: {} },
    lastReport: null,
    finished: false,
    result: null,
    log: [],
  };
  state.biome = options.biome ?? BIOME_IDS[Math.floor(random(state) * BIOME_IDS.length)];
  const wonder = wondersForBiome(state.biome)[0];
  if (!wonder) throw new Error(`Aucune merveille pour le biome ${state.biome}`);
  state.wonderId = wonder.id;
  log(state, `Biome : ${BIOMES[state.biome].name} — merveille : ${wonder.name}`);
  dealAge(state, 1, random(state) < 0.5 ? 0 : 1);
  return state;
};

/** Valide l'écran de passage d'Âge et lance le premier tour de l'Âge. */
export const beginAge = (state: GameState): GameState => {
  if (!state.awaitingAge || state.finished) return state;
  const next = clone(state);
  next.awaitingAge = false;
  startTurn(next);
  return next;
};

// ---------- Production

const sealOverflow = (state: GameState, player: PlayerState) => {
  const cap = reserveCap(state, player);
  while (bagTotal(player.reserve) > cap) {
    const r = largestResource(player.reserve)!;
    player.reserve[r] -= 1;
    player.gauge.total += 1;
    if (r === 'bloc') player.gauge.bloc += 1;
  }
};

const hasBlocInfrastructure = (player: PlayerState) =>
  player.built.some((id) => {
    const c = getCard(id);
    return c.family === 'INFRASTRUCTURE' && c.effects.some((e) => e.kind === 'income' && (e.bag?.bloc ?? 0) > 0);
  });

const produce = (state: GameState, player: PlayerState) => {
  const before = { coins: player.coins, reserve: { ...player.reserve } };
  player.turnsPlayed += 1;
  player.coins += RULES.baseIncome;
  for (const e of activeEffects(state, player)) {
    if (e.kind === 'income') {
      player.coins += e.coins ?? 0;
      if (e.bag) addBag(player.reserve, e.bag);
    } else if (e.kind === 'blocEveryTurns' && player.turnsPlayed % e.turns === 0) {
      player.reserve.bloc += 1;
    } else if (e.kind === 'blocIfBlocInfrastructure' && hasBlocInfrastructure(player)) {
      player.reserve.bloc += e.amount;
    }
  }
  player.coins = Math.max(0, player.coins);
  const resources: Partial<ResourceBag> = {};
  for (const r of RESOURCES) if (player.reserve[r] !== before.reserve[r]) resources[r] = player.reserve[r] - before.reserve[r];
  sealOverflow(state, player);
  return { coins: player.coins - before.coins, resources };
};

const startTurn = (state: GameState) => {
  state.turn += 1;
  state.current = state.order[state.pick];
  state.incomeThisTurn = produce(state, state.players[state.current]);
};

// ---------- Application des actions

const applyImmediate = (player: PlayerState, effects: Effect[]) => {
  for (const e of effects) {
    if (e.kind === 'coins') player.coins += e.amount;
    else if (e.kind === 'force') player.force += e.amount;
    else if (e.kind === 'resources') addBag(player.reserve, e.bag);
    else player.permanents.push(e);
  }
};

const buildCard = (state: GameState, player: PlayerState, card: CardDef) => {
  if (!canAfford(state, player, card)) throw new Error(`Pas assez de pièces ou de ressources pour ${card.name}`);
  const cost = cardCost(state, player, card);
  player.coins -= cost.coins;
  addBag(player.reserve, cost.resources, -1);
  player.built.push(card.id);
  applyImmediate(player, card.effects);
  if (card.symbol) {
    if (player.symbols.includes(card.symbol)) player.coins += RULES.duplicateSymbolCoins;
    player.symbols.push(card.symbol);
  }
};

/** Recalcule les segments après une perte de jauge (sabotage). */
const recomputeSegments = (state: GameState, player: PlayerState) => {
  const wonder = getWonder(state.wonderId);
  while (player.segments > 0) {
    const seg = wonder.segments[player.segments - 1];
    if (player.gauge.total >= seg.total && player.gauge.bloc >= seg.blocs) break;
    player.segments -= 1;
  }
};

export const canSabotage = (state: GameState, p: PlayerIndex): string | null => {
  const me = state.players[p];
  const opp = state.players[other(p)];
  if (!aggressionAllowed(state)) return 'La Trêve sacrée interdit le sabotage cet Âge';
  if (me.sabotagedThisAge) return 'Un seul sabotage par Âge';
  if (me.force < RULES.sabotageForceCost) return `Il faut ${RULES.sabotageForceCost} de Force pour saboter`;
  if (opp.uniqueWonder) return 'Une merveille achevée ne peut plus être sabotée';
  if (opp.gauge.total === 0) return "La merveille adverse n'a pas encore de chantier";
  return null;
};

/** Applique l'action du joueur courant (mutation). Lève une erreur si l'action est illégale. */
const applyAction = (state: GameState, p: PlayerIndex, action: TurnAction): TurnReport => {
  if (state.finished) throw new Error('La partie est terminée');
  if (state.awaitingAge) throw new Error("Valide d'abord le passage d'Âge");
  if (state.current !== p) throw new Error("Ce n'est pas ton tour");
  const column = state.market[action.column];
  if (!column || column.length === 0) throw new Error('Cette colonne du marché est vide');
  const player = state.players[p];
  const cardId = column[0].cardId;
  const card = getCard(cardId);
  const report: TurnReport = {
    player: p,
    cardId,
    wasHidden: false,
    action: action.action,
    income: state.incomeThisTurn,
    sealed: 0,
    converted: false,
    sabotage: false,
    newSegments: 0,
  };

  if (action.sabotage) {
    const why = canSabotage(state, p);
    if (why) throw new Error(why);
    const opp = state.players[other(p)];
    player.force -= RULES.sabotageForceCost;
    opp.gauge.total = Math.max(0, opp.gauge.total - RULES.sabotageDamage.total);
    opp.gauge.bloc = Math.min(opp.gauge.total, Math.max(0, opp.gauge.bloc - RULES.sabotageDamage.bloc));
    recomputeSegments(state, opp);
    player.sabotagedThisAge = true;
    report.sabotage = true;
  }

  switch (action.action) {
    case 'build':
      buildCard(state, player, card);
      break;
    case 'recycleCoins':
      player.coins += recycleCoins(state, player);
      state.discard.push(card.id);
      break;
    case 'recycleBloc':
      player.reserve.bloc += recycleBlocs(state, player);
      state.discard.push(card.id);
      break;
    case 'reserve':
      if (player.reserved) throw new Error('Ta réserve secrète est déjà occupée');
      if (player.reservedThisAge) throw new Error('Une seule réservation par Âge');
      player.reserved = card.id;
      player.reservedThisAge = true;
      break;
    case 'playReserved': {
      if (!player.reserved) throw new Error('Ta réserve secrète est vide');
      const reserved = getCard(player.reserved);
      buildCard(state, player, reserved);
      report.playedReservedId = reserved.id;
      player.reserved = null;
      player.coins += recycleCoins(state, player);
      state.discard.push(card.id);
      break;
    }
  }
  column.shift();
  if (column[0]) column[0].faceUp = true;

  if (action.convert && bagTotal(action.convert) > 0) {
    const ratio = conversionRatio(state, player);
    if (ratio === null) throw new Error("Tu n'as pas de conversion");
    if ((action.convert.bloc ?? 0) > 0) throw new Error('On ne convertit pas des Blocs');
    if (bagTotal(action.convert) !== ratio) throw new Error(`La conversion demande exactement ${ratio} ressources`);
    if (!hasBag(player.reserve, action.convert)) throw new Error('Ressources insuffisantes pour convertir');
    addBag(player.reserve, action.convert, -1);
    player.reserve.bloc += 1;
    report.converted = true;
  }

  if (action.seal && bagTotal(action.seal) > 0) {
    if (!hasBag(player.reserve, action.seal)) throw new Error('Ressources insuffisantes pour sceller');
    addBag(player.reserve, action.seal, -1);
    player.gauge.total += bagTotal(action.seal);
    player.gauge.bloc += action.seal.bloc ?? 0;
    report.sealed = bagTotal(action.seal);
  }
  return report;
};

/** Retourne un message d'erreur si l'action est illégale, sinon null. */
export const validateAction = (state: GameState, p: PlayerIndex, action: TurnAction): string | null => {
  try {
    applyAction(clone(state), p, action);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
};

/** Actions de carte légales (sans sabotage, conversion ni scellement). */
export const legalActions = (state: GameState, p: PlayerIndex): TurnAction[] => {
  const actions: TurnAction[] = [];
  state.market.forEach((col, column) => {
    if (col.length === 0) return;
    for (const action of ['build', 'recycleCoins', 'recycleBloc', 'reserve', 'playReserved'] as const) {
      const a: TurnAction = { column, action };
      if (validateAction(state, p, a) === null) actions.push(a);
    }
  });
  return actions;
};

// ---------- Résolution

/** Valide les segments atteints. La merveille ne peut être achevée que par un seul empire. */
const checkSegments = (state: GameState, p: PlayerIndex): { added: number; completed: boolean } => {
  const player = state.players[p];
  const opp = state.players[other(p)];
  const wonder = getWonder(state.wonderId);
  let added = 0;
  while (player.segments < wonder.segments.length) {
    const isLast = player.segments === wonder.segments.length - 1;
    if (isLast && opp.uniqueWonder) break;
    const seg = wonder.segments[player.segments];
    if (player.gauge.total < seg.total || player.gauge.bloc < seg.blocs) break;
    player.segments += 1;
    added += 1;
    log(state, `${player.name} achève le segment ${player.segments} de ${wonder.name}`, p);
  }
  const completed = player.segments === wonder.segments.length && !player.uniqueWonder;
  if (completed) player.uniqueWonder = true;
  return { added, completed };
};

export const distinctSymbols = (player: PlayerState) => new Set(player.symbols).size;

export const computeScore = (state: GameState, player: PlayerState): ScoreBreakdown => {
  const wonder = getWonder(state.wonderId);
  const wonderPv = wonder.segments.slice(0, player.segments).reduce((s, seg) => s + seg.pv, 0);
  const unique = player.uniqueWonder ? RULES.uniqueWonderPv : 0;
  let prestige = 0;
  let coinsPerPv: number = RULES.coinsPerPv;
  const builtCards = player.built.map(getCard);
  for (const card of builtCards) {
    for (const s of card.scoring ?? []) {
      if (s.kind === 'flat') prestige += s.pv;
      else if (s.kind === 'perFamily') prestige += s.pv * builtCards.filter((c) => c.family === s.family).length;
      else if (s.kind === 'perWonderSegment') prestige += s.pv * player.segments;
      else if (s.kind === 'perAssaultWon') prestige += s.pv * player.assaultsWon;
      else if (s.kind === 'coinsRate') coinsPerPv = Math.min(coinsPerPv, s.coinsPerPv);
    }
  }
  const science = RULES.pvPerSymbol * distinctSymbols(player);
  const coins = Math.floor(player.coins / coinsPerPv);
  const military = player.assaultPv;
  return {
    wonder: wonderPv,
    unique,
    prestige,
    military,
    science,
    coins,
    total: wonderPv + unique + prestige + military + science + coins,
  };
};

const pointsWinner = (state: GameState): PlayerIndex => {
  const scores = state.players.map((p) => computeScore(state, p));
  const key = (i: 0 | 1) => [scores[i].total, scores[i].wonder, state.players[i].coins];
  const ka = key(0);
  const kb = key(1);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] > kb[i] ? 0 : 1;
  return 0;
};

const finish = (state: GameState, winner: PlayerIndex, kind: GameResult['kind']) => {
  state.finished = true;
  state.result = {
    winner,
    kind,
    scores: [computeScore(state, state.players[0]), computeScore(state, state.players[1])],
  };
  const label = { military: 'par suprématie militaire', science: 'par découverte scientifique', points: 'aux points' }[kind];
  log(state, `${state.players[winner].name} gagne ${label}`, winner);
};

const resolveAssault = (state: GameState) => {
  if (!aggressionAllowed(state)) {
    log(state, `Fin de l'Âge ${state.age} : Trêve sacrée, pas d'Assaut`);
    return;
  }
  const [a, b] = state.players;
  if (a.force === b.force) {
    log(state, `Fin de l'Âge ${state.age} : forces égales, pas d'Assaut`);
    return;
  }
  const w: PlayerIndex = a.force > b.force ? 0 : 1;
  const winner = state.players[w];
  const loser = state.players[other(w)];
  const idx = state.age - 1;
  const factor = getEvent(state.eventId).effects.reduce((f, e) => (e.kind === 'assaultPvMultiplier' ? f * e.factor : f), 1);
  const pv = RULES.assaultPv[idx] * factor;
  winner.assaultPv += pv;
  winner.assaultsWon += 1;
  let pillaged = 0;
  for (let i = 0; i < RULES.assaultPillage[idx]; i++) {
    const r = largestResource(loser.reserve);
    if (!r) break;
    loser.reserve[r] -= 1;
    winner.reserve[r] += 1;
    pillaged += 1;
  }
  log(state, `Assaut : l'armée de ${winner.name === 'Toi' ? 'ton empire' : winner.name} attaque ${loser.name === 'Toi' ? 'ta cité' : 'la cité de ' + loser.name} (+${pv} PV, ${pillaged} ressource(s) pillée(s))`, w);
};

const checkImmediateVictory = (state: GameState): boolean => {
  const military = state.players.map((p) => p.force >= RULES.militaryVictory);
  const science = state.players.map((p) => distinctSymbols(p) >= RULES.scienceVictory);
  const reached = [military[0] || science[0], military[1] || science[1]];
  if (!reached[0] && !reached[1]) return false;
  const winner: PlayerIndex = reached[0] && reached[1] ? pointsWinner(state) : reached[0] ? 0 : 1;
  finish(state, winner, military[winner] ? 'military' : 'science');
  return true;
};

const scoreTotal = (state: GameState, p: PlayerIndex) => computeScore(state, state.players[p]).total;

const endTurn = (state: GameState, p: PlayerIndex, report: TurnReport) => {
  const { added, completed } = checkSegments(state, p);
  report.newSegments = added;
  state.lastReport = report;

  if (checkImmediateVictory(state)) return;

  if (state.graceTurnsLeft !== null) {
    state.graceTurnsLeft -= 1;
  } else if (completed) {
    state.graceTurnsLeft = RULES.graceTurnsPerPlayer * 2;
    log(state, `${state.players[p].name} achève la merveille unique ! ${RULES.graceTurnsPerPlayer} tours de grâce chacun`, p);
  }

  state.pick += 1;
  if (state.pick >= state.order.length) {
    resolveAssault(state);
    if (state.age === 3 || state.graceTurnsLeft !== null) {
      finish(state, pointsWinner(state), 'points');
      return;
    }
    // Le joueur en retard aux points ouvre l'Âge suivant.
    const first: PlayerIndex = scoreTotal(state, 0) <= scoreTotal(state, 1) ? 0 : 1;
    dealAge(state, (state.age + 1) as Age, first);
    return;
  }
  if (state.graceTurnsLeft === 0) {
    finish(state, pointsWinner(state), 'points');
    return;
  }
  startTurn(state);
};

/** Joue le tour du joueur courant. */
export const submitAction = (state: GameState, p: PlayerIndex, action: TurnAction): GameState => {
  const error = validateAction(state, p, action);
  if (error) throw new Error(error);
  const next = clone(state);
  const report = applyAction(next, p, action);
  endTurn(next, p, report);
  return next;
};

