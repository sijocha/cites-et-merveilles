// Moteur pur et déterministe de Cités & Merveilles (règles v0.2).
// Aucune dépendance au navigateur : il tourne côté client (solo, IA) comme dans une Edge Function.
import { CARDS, getCard } from '../data/cards';
import { BIOMES } from '../data/biomes';
import { getWonder, wondersForBiome } from '../data/wonders';
import { RULES } from './rules';
import { nextRandom, shuffle } from './random';
import {
  RESOURCES,
  type Age,
  type CardDef,
  type Effect,
  type GameResult,
  type GameState,
  type PlayerIndex,
  type PlayerSetup,
  type PlayerState,
  type Resource,
  type ResourceBag,
  type ScoreBreakdown,
  type TurnAction,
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
const other = (p: PlayerIndex): PlayerIndex => (p === 0 ? 1 : 0);

// ---------- Effets dérivés des permanents

const sumPermanent = (player: PlayerState, kind: Effect['kind'], pick: (e: Effect) => number) =>
  player.permanents.filter((e) => e.kind === kind).reduce((s, e) => s + pick(e), 0);

export const reserveCap = (player: PlayerState) =>
  RULES.reserveCap + sumPermanent(player, 'reserveCap', (e) => (e.kind === 'reserveCap' ? e.amount : 0));

export const recycleCoins = (player: PlayerState) =>
  RULES.recycleCoins + sumPermanent(player, 'recycleBonus', (e) => (e.kind === 'recycleBonus' ? e.amount : 0));

export const conversionRatio = (player: PlayerState): number | null => {
  const ratios = player.permanents.flatMap((e) => (e.kind === 'conversion' ? [e.ratio] : []));
  return ratios.length ? Math.min(...ratios) : null;
};

export const cardCost = (player: PlayerState, card: CardDef) => {
  const discount = sumPermanent(player, 'familyDiscount', (e) =>
    e.kind === 'familyDiscount' && e.family === card.family ? e.amount : 0,
  );
  return { coins: Math.max(card.coinCost > 0 ? 1 : 0, card.coinCost - discount), resources: card.resourceCost };
};

export const canAfford = (player: PlayerState, card: CardDef) => {
  const cost = cardCost(player, card);
  return player.coins >= cost.coins && hasBag(player.reserve, cost.resources);
};

// ---------- Mise en place

const createPlayer = (setup: PlayerSetup): PlayerState => {
  const wonder = wondersForBiome(setup.biome)[0];
  if (!wonder) throw new Error(`Aucune merveille pour le biome ${setup.biome}`);
  return {
    name: setup.name,
    isAI: setup.isAI ?? false,
    biome: setup.biome,
    wonderId: wonder.id,
    coins: RULES.startingCoins,
    reserve: emptyBag(),
    gauge: { total: 0, bloc: 0 },
    segments: 0,
    force: 0,
    symbols: [],
    built: [],
    reserved: null,
    reservedThisAge: false,
    permanents: clone(BIOMES[setup.biome].effects),
    assaultsWon: 0,
    assaultPv: 0,
  };
};

const dealAge = (state: GameState, age: Age) => {
  const ageCards = CARDS.filter((c) => c.age === age).map((c) => c.id);
  const { result, rng } = shuffle(ageCards, state.rng);
  state.rng = rng;
  state.age = age;
  state.turnInAge = 0;
  state.removed.push(...result.slice(0, RULES.removedPerAge));
  const dealt = result.slice(RULES.removedPerAge);
  state.hands = [dealt.slice(0, RULES.handSize), dealt.slice(RULES.handSize, RULES.handSize * 2)];
  for (const p of state.players) p.reservedThisAge = false;
  log(state, `Début de l'Âge ${age}`);
};

const log = (state: GameState, text: string, player?: PlayerIndex) => {
  state.log.push({ turn: state.turn, player, text });
};

export const createGame = (setups: [PlayerSetup, PlayerSetup], seed: number): GameState => {
  if (setups[0].biome === setups[1].biome) throw new Error('Les deux joueurs doivent avoir des biomes différents');
  const state: GameState = {
    seed,
    rng: seed >>> 0,
    age: 1,
    turnInAge: 0,
    turn: 0,
    hands: [[], []],
    removed: [],
    discard: [],
    players: [createPlayer(setups[0]), createPlayer(setups[1])],
    pending: [null, null],
    graceTurnsLeft: null,
    finished: false,
    result: null,
    log: [],
  };
  dealAge(state, 1);
  startTurn(state);
  return state;
};

// ---------- Production

const sealOverflow = (player: PlayerState) => {
  const cap = reserveCap(player);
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
  player.coins += RULES.baseIncome;
  for (const e of player.permanents) {
    if (e.kind === 'income') {
      player.coins += e.coins ?? 0;
      if (e.bag) addBag(player.reserve, e.bag);
    } else if (e.kind === 'blocEveryTurns' && state.turn % e.turns === 0) {
      player.reserve.bloc += 1;
    } else if (e.kind === 'blocIfBlocInfrastructure' && hasBlocInfrastructure(player)) {
      player.reserve.bloc += e.amount;
    }
  }
  sealOverflow(player);
};

const startTurn = (state: GameState) => {
  state.turn += 1;
  state.turnInAge += 1;
  state.pending = [null, null];
  for (const p of state.players) produce(state, p);
};

// ---------- Application des actions

const applyEffects = (player: PlayerState, effects: Effect[]) => {
  for (const e of effects) {
    if (e.kind === 'coins') player.coins += e.amount;
    else if (e.kind === 'force') player.force += e.amount;
    else if (e.kind === 'resources') addBag(player.reserve, e.bag);
    else player.permanents.push(e);
  }
};

const buildCard = (player: PlayerState, card: CardDef) => {
  if (!canAfford(player, card)) throw new Error(`Pas assez de ressources pour ${card.name}`);
  const cost = cardCost(player, card);
  player.coins -= cost.coins;
  addBag(player.reserve, cost.resources, -1);
  player.built.push(card.id);
  applyEffects(player, card.effects);
  if (card.symbol) {
    if (player.symbols.includes(card.symbol)) player.coins += RULES.duplicateSymbolCoins;
    player.symbols.push(card.symbol);
  }
};

/** Applique une action sur un joueur (mutation). Lève une erreur si l'action est illégale. */
const applyAction = (state: GameState, p: PlayerIndex, action: TurnAction) => {
  const player = state.players[p];
  const hand = state.hands[p];
  if (!hand.includes(action.cardId)) throw new Error("Cette carte n'est pas dans ta main");
  const card = getCard(action.cardId);

  switch (action.action) {
    case 'build':
      buildCard(player, card);
      break;
    case 'recycleCoins':
      player.coins += recycleCoins(player);
      state.discard.push(card.id);
      break;
    case 'recycleBloc':
      player.reserve.bloc += RULES.recycleBloc;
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
      buildCard(player, reserved);
      player.reserved = null;
      player.coins += recycleCoins(player);
      state.discard.push(card.id);
      break;
    }
  }
  state.hands[p] = hand.filter((id) => id !== action.cardId);

  if (action.convert && bagTotal(action.convert) > 0) {
    const ratio = conversionRatio(player);
    if (ratio === null) throw new Error("Tu n'as pas de conversion");
    if ((action.convert.bloc ?? 0) > 0) throw new Error('On ne convertit pas des Blocs');
    if (bagTotal(action.convert) !== ratio) throw new Error(`La conversion demande exactement ${ratio} ressources`);
    if (!hasBag(player.reserve, action.convert)) throw new Error('Ressources insuffisantes pour convertir');
    addBag(player.reserve, action.convert, -1);
    player.reserve.bloc += 1;
  }

  if (action.seal && bagTotal(action.seal) > 0) {
    if (!hasBag(player.reserve, action.seal)) throw new Error('Ressources insuffisantes pour sceller');
    addBag(player.reserve, action.seal, -1);
    player.gauge.total += bagTotal(action.seal);
    player.gauge.bloc += action.seal.bloc ?? 0;
  }
};

/** Retourne un message d'erreur si l'action est illégale, sinon null. */
export const validateAction = (state: GameState, p: PlayerIndex, action: TurnAction): string | null => {
  if (state.finished) return 'La partie est terminée';
  try {
    applyAction(clone(state), p, action);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
};

/** Actions de carte légales (sans conversion ni scellement). */
export const legalActions = (state: GameState, p: PlayerIndex): TurnAction[] => {
  const actions: TurnAction[] = [];
  for (const cardId of state.hands[p]) {
    for (const action of ['build', 'recycleCoins', 'recycleBloc', 'reserve', 'playReserved'] as const) {
      const a: TurnAction = { cardId, action };
      if (validateAction(state, p, a) === null) actions.push(a);
    }
  }
  return actions;
};

// ---------- Résolution

const checkSegments = (state: GameState, p: PlayerIndex): boolean => {
  const player = state.players[p];
  const wonder = getWonder(player.wonderId);
  let completedNow = false;
  while (player.segments < wonder.segments.length) {
    const seg = wonder.segments[player.segments];
    if (player.gauge.total < seg.total || player.gauge.bloc < seg.blocs) break;
    player.segments += 1;
    applyEffects(player, seg.effects);
    log(state, `${player.name} achève le segment ${player.segments} de ${wonder.name}`, p);
    if (player.segments === wonder.segments.length) completedNow = true;
  }
  return completedNow;
};

export const distinctSymbols = (player: PlayerState) => new Set(player.symbols).size;

export const computeScore = (player: PlayerState): ScoreBreakdown => {
  const wonder = getWonder(player.wonderId);
  const wonderPv = wonder.segments.slice(0, player.segments).reduce((s, seg) => s + seg.pv, 0);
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
  return { wonder: wonderPv, prestige, military, science, coins, total: wonderPv + prestige + military + science + coins };
};

const pointsWinner = (state: GameState): PlayerIndex => {
  const [a, b] = state.players.map(computeScore);
  const key = (s: ScoreBreakdown, p: PlayerState) => [s.total, s.wonder, p.coins];
  const ka = key(a, state.players[0]);
  const kb = key(b, state.players[1]);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] > kb[i] ? 0 : 1;
  return 0;
};

const finish = (state: GameState, winner: PlayerIndex, kind: GameResult['kind']) => {
  state.finished = true;
  state.result = {
    winner,
    kind,
    scores: [computeScore(state.players[0]), computeScore(state.players[1])],
  };
  const label = { military: 'par suprématie militaire', science: 'par découverte scientifique', points: 'aux points' }[kind];
  log(state, `${state.players[winner].name} gagne ${label}`, winner);
};

const resolveAssault = (state: GameState) => {
  const [a, b] = state.players;
  if (a.force === b.force) {
    log(state, `Fin de l'Âge ${state.age} : forces égales, pas d'Assaut`);
    return;
  }
  const w: PlayerIndex = a.force > b.force ? 0 : 1;
  const winner = state.players[w];
  const loser = state.players[other(w)];
  const idx = state.age - 1;
  winner.assaultPv += RULES.assaultPv[idx];
  winner.assaultsWon += 1;
  let pillaged = 0;
  for (let i = 0; i < RULES.assaultPillage[idx]; i++) {
    const r = largestResource(loser.reserve);
    if (!r) break;
    loser.reserve[r] -= 1;
    winner.reserve[r] += 1;
    pillaged += 1;
  }
  log(state, `Assaut de ${winner.name} : +${RULES.assaultPv[idx]} PV, ${pillaged} ressource(s) pillée(s)`, w);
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

const resolveTurn = (state: GameState) => {
  const actions = state.pending as [TurnAction, TurnAction];
  // Les deux actions sont indépendantes : l'ordre n'a pas d'effet.
  ([0, 1] as const).forEach((p) => applyAction(state, p, actions[p]));
  const completed = ([0, 1] as const).map((p) => checkSegments(state, p));

  if (checkImmediateVictory(state)) return;

  if (state.graceTurnsLeft !== null) {
    state.graceTurnsLeft -= 1;
  } else if (completed.some(Boolean)) {
    state.graceTurnsLeft = RULES.graceTurns;
    log(state, `Merveille achevée : ${RULES.graceTurns} tours de grâce`);
  }

  state.hands = [state.hands[1], state.hands[0]];
  const ageOver = state.hands[0].length === 0;
  if (ageOver) {
    resolveAssault(state);
    if (state.age === 3 || state.graceTurnsLeft !== null) {
      finish(state, pointsWinner(state), 'points');
      return;
    }
    dealAge(state, (state.age + 1) as Age);
  } else if (state.graceTurnsLeft === 0) {
    finish(state, pointsWinner(state), 'points');
    return;
  }
  startTurn(state);
};

/** Enregistre l'action d'un joueur. Quand les deux ont joué, le tour est résolu. */
export const submitAction = (state: GameState, p: PlayerIndex, action: TurnAction): GameState => {
  const error = validateAction(state, p, action);
  if (error) throw new Error(error);
  if (state.pending[p]) throw new Error('Tu as déjà joué ce tour');
  const next = clone(state);
  next.pending[p] = action;
  if (next.pending[0] && next.pending[1]) resolveTurn(next);
  return next;
};

/** Tirage déterministe exposé pour l'IA (ne modifie pas l'état). */
export const peekRandom = (state: GameState) => nextRandom(state.rng).value;
