// Moteur pur et déterministe de Cités & Merveilles (règles v0.5).
// Aucune dépendance au navigateur : il tourne côté client (solo, IA) comme dans une Edge Function.
import { CARDS, getCard } from '../data/cards';
import { DISCOVERIES, DISCOVERY_OFFER, getDiscovery } from '../data/discoveries';
import { BIOMES, BIOME_IDS } from '../data/biomes';
import { EVENTS, getEvent } from '../data/events';
import { LAYOUTS, layoutSize } from '../data/layouts';
import { ORIGINS, getOrigin } from '../data/origins';
import { WONDERS, getWonder } from '../data/wonders';
import { nextRandom, shuffle } from './random';
import { RULES } from './rules';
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

// ---------- Outils

export const emptyBag = (): ResourceBag => ({ bois: 0, argile: 0, pierre: 0, verre: 0, marbre: 0 });
export const bagTotal = (bag: Partial<ResourceBag>): number =>
  RESOURCES.reduce((s, r) => s + (bag[r] ?? 0), 0);
const addBag = (target: ResourceBag, bag: Partial<ResourceBag>, sign = 1) => {
  for (const r of RESOURCES) target[r] += sign * (bag[r] ?? 0);
};
const hasBag = (source: ResourceBag, bag: Partial<ResourceBag>) => RESOURCES.every((r) => source[r] >= (bag[r] ?? 0));
const largestResource = (bag: ResourceBag): Resource | null => {
  let best: Resource | null = null;
  for (const r of RESOURCES) if (bag[r] > 0 && (best === null || bag[r] > bag[best])) best = r;
  return best;
};
const clone = <T,>(value: T): T => structuredClone(value);
export const other = (p: PlayerIndex): PlayerIndex => (p === 0 ? 1 : 0);

// ---------- Effets actifs

export const activeEffects = (state: GameState, player: PlayerState): Effect[] => [
  ...BIOMES[player.biome].effects,
  ...(state.eventId ? getEvent(state.eventId).effects : []),
  ...player.permanents,
];
const sumEffect = (effects: Effect[], pick: (e: Effect) => number) => effects.reduce((s, e) => s + pick(e), 0);

export const stockCap = (state: GameState, player: PlayerState) =>
  RULES.stockCap + sumEffect(activeEffects(state, player), (e) => (e.kind === 'stockCap' ? e.amount : 0));

export const sellCoins = (state: GameState, player: PlayerState) =>
  RULES.sellCoins + sumEffect(activeEffects(state, player), (e) => (e.kind === 'sellBonus' ? e.amount : 0));

export const aggressionAllowed = (state: GameState) =>
  !getEvent(state.eventId).effects.some((e) => e.kind === 'noAggression');

export const isUnlocked = (state: GameState, r: Resource) => RULES.unlockAge[r] <= state.age;

export const buyPrice = (state: GameState, player: PlayerState, r: Resource) => {
  const effects = activeEffects(state, player);
  const discount = sumEffect(effects, (e) => (e.kind === 'buyDiscount' ? e.amount : 0));
  const malus = sumEffect(effects, (e) => (e.kind === 'buyMalus' && e.resource === r ? e.amount : 0));
  return Math.max(1, RULES.buyPrice + RULES.rareSurcharge[r] - discount + malus);
};

/** Chaînage : la carte est gratuite si son constructeur a déjà bâti celle qui l'annonce. */
export const isChained = (player: PlayerState, card: CardDef) =>
  !!card.chainFrom && player.built.some((id) => getCard(id).name === card.chainFrom);

/** Matériaux à dépenser pour bâtir la carte (aucun si elle est chaînée). */
export const cardResourceCost = (player: PlayerState, card: CardDef): Partial<ResourceBag> => (isChained(player, card) ? {} : card.resourceCost);

export const cardCost = (state: GameState, player: PlayerState, card: CardDef) => {
  if (isChained(player, card)) return 0;
  const discount = sumEffect(activeEffects(state, player), (e) =>
    e.kind === 'familyDiscount' && e.family === card.family ? e.amount : 0,
  );
  return Math.max(0, card.coinCost - discount);
};

export const canAfford = (state: GameState, player: PlayerState, card: CardDef) =>
  player.coins >= cardCost(state, player, card) && hasBag(player.stock, cardResourceCost(player, card));

// ---------- Merveille et chantier

export const stepsDone = (player: PlayerState) => player.doneSteps.length;

/** Étapes ouvertes : pas encore achevées, et toutes celles qui les portent le sont. */
export const availableSteps = (player: PlayerState): number[] => {
  if (!player.wonderId) return [];
  return getWonder(player.wonderId)
    .steps.map((st, i) => ({ st, i }))
    .filter(({ st, i }) => !player.doneSteps.includes(i) && st.requires.every((r) => player.doneSteps.includes(r)))
    .map(({ i }) => i);
};

/** Matériaux qu'il manque sur une étape. */
export const remainingNeed = (player: PlayerState, step: number): ResourceBag => {
  const need = emptyBag();
  const def = getWonder(player.wonderId).steps[step];
  if (!def || player.doneSteps.includes(step)) return need;
  for (const r of RESOURCES) need[r] = Math.max(0, (def.recipe[r] ?? 0) - player.sites[step][r]);
  return need;
};

export const stepFilled = (player: PlayerState, step: number) =>
  !player.doneSteps.includes(step) && bagTotal(remainingNeed(player, step)) === 0;

const needsSacrifice = (state: GameState, player: PlayerState, step: number) =>
  !!getWonder(player.wonderId).steps[step].major && !activeEffects(state, player).some((e) => e.kind === 'noSacrifice');

/** Une grande étape remplie n'attend plus que le sacrifice d'une carte. */
export const awaitingSacrifice = (state: GameState, player: PlayerState): number | null =>
  availableSteps(player).find((i) => stepFilled(player, i) && needsSacrifice(state, player, i)) ?? null;

/** Ce que le joueur peut poser tout de suite sur une étape depuis son stock. */
export const autoPlace = (player: PlayerState, step: number, stock: ResourceBag = player.stock): Partial<ResourceBag> => {
  const need = remainingNeed(player, step);
  const out: Partial<ResourceBag> = {};
  for (const r of RESOURCES) {
    const n = Math.min(need[r], stock[r]);
    if (n > 0) out[r] = n;
  }
  return out;
};

/** Étape conseillée : celle qui attend un sacrifice, sinon la plus avancée, sinon la moins chère. */
export const suggestedStep = (state: GameState, player: PlayerState, stock: ResourceBag = player.stock): number | null => {
  const open = availableSteps(player);
  if (open.length === 0) return null;
  const waiting = awaitingSacrifice(state, player);
  if (waiting !== null) return waiting;
  const score = (i: number) => bagTotal(remainingNeed(player, i)) - bagTotal(autoPlace(player, i, stock)) * 1.5;
  return [...open].sort((a, b) => score(a) - score(b))[0];
};

// ---------- Marché

const covers = (front: MarketSlot, back: MarketSlot) => front.row === back.row + 1 && Math.abs(front.x - back.x) < 2;

export const isTakable = (market: MarketSlot[], slot: MarketSlot) =>
  !slot.taken && !market.some((s) => !s.taken && covers(s, slot));

export const takableSlots = (state: GameState) => state.market.filter((s) => isTakable(state.market, s));

export const getSlot = (state: GameState, id: number) => state.market.find((s) => s.id === id);

const buildMarket = (rows: number[][], cards: string[], faces?: string[]): MarketSlot[] => {
  const market: MarketSlot[] = [];
  let i = 0;
  rows.forEach((xs, row) => {
    // Motif propre à la forme ; sinon rangée la plus proche visible, puis alternance cachée / visible vers le fond.
    const alternate = (rows.length - 1 - row) % 2 === 0;
    for (const [k, x] of xs.entries()) {
      const faceUp = faces ? faces[row][k] === 'o' : alternate;
      market.push({ id: i, row, x, cardId: cards[i], faceUp, taken: false });
      i += 1;
    }
  });
  for (const slot of market) if (isTakable(market, slot)) slot.faceUp = true;
  return market;
};

// ---------- Mise en place

const random = (state: GameState) => {
  const r = nextRandom(state.rng);
  state.rng = r.state;
  return r.value;
};
const pickOne = <T,>(state: GameState, items: T[]): T => items[Math.floor(random(state) * items.length)];

const log = (state: GameState, text: string, player?: PlayerIndex) => {
  state.log.push({ turn: state.turn, player, text });
};

/** Ordre des prises : avec 1 carte par tour, A B A B… ; avec 2, serpent A B B A… */
const pickOrder = (first: PlayerIndex, picks: number): PlayerIndex[] => {
  const n: number = RULES.picksPerTurn;
  // Le premier joueur ne prend qu'une carte, puis chacun en prend n d'affilée (n = 1 : simple alternance).
  return Array.from({ length: picks }, (_, i) => (Math.floor((i + n - 1) / n) % 2 === 0 ? first : other(first)));
};

const dealAge = (state: GameState, age: Age, first: PlayerIndex) => {
  state.age = age;
  const layout = pickOne(state, LAYOUTS[age]);
  const ageCards = CARDS.filter((c) => c.age === age).map((c) => c.id);
  if (layoutSize(layout) !== ageCards.length) throw new Error(`Disposition ${layout.name} : ${layoutSize(layout)} places pour ${ageCards.length} cartes`);
  const { result, rng } = shuffle(ageCards, state.rng);
  state.rng = rng;
  state.market = buildMarket(layout.rows, result, layout.faces);
  state.layoutName = layout.name;
  state.order = pickOrder(first, ageCards.length);
  state.pick = 0;
  state.current = first;
  const available = EVENTS.filter((e) => !state.usedEvents.includes(e.id));
  const event = pickOne(state, available);
  state.eventId = event.id;
  state.usedEvents.push(event.id);
  for (const p of state.players) {
    p.reservedThisAge = false;
    p.sabotagedThisAge = false;
  }
  state.phase = 'ageIntro';
  log(state, `Âge ${age} : ${layout.name}, événement « ${event.name} »`);
};

const createPlayer = (setup: PlayerSetup, biome: BiomeId): PlayerState => ({
  name: setup.name,
  isAI: !!setup.isAI,
  biome,
  wonderId: '',
  originId: '',
  coins: RULES.startingCoins,
  stock: emptyBag(),
  doneSteps: [],
  sites: [],
  force: 0,
  symbols: [],
  built: [],
  sacrificed: [],
  reserved: null,
  reservedThisAge: false,
  sabotagedThisAge: false,
  turnsPlayed: 0,
  wonderDone: false,
  firstWonder: false,
  permanents: [],
  discoveries: [],
  militaryLoot: [],
  assaultsWon: 0,
  assaultPv: 0,
});

/** Crée une partie : biomes distincts tirés au hasard, puis prologue (merveille parmi 2, origine parmi 2). */
export const createGame = (setups: [PlayerSetup, PlayerSetup], seed: number): GameState => {
  const state = {
    seed,
    rng: seed >>> 0,
    phase: 'prologue',
    age: 1,
    layoutName: '',
    eventId: '',
    usedEvents: [],
    order: [],
    pick: 0,
    current: 0,
    turn: 1,
    market: [],
    discard: [],
    graceTurnsLeft: null,
    incomeThisTurn: { coins: 0, resources: {} },
    lastReport: null,
    result: null,
    log: [],
  } as unknown as GameState;

  const biomes = shuffle(BIOME_IDS, state.rng);
  state.rng = biomes.rng;
  const b0 = setups[0].biome ?? biomes.result[0];
  const b1 = setups[1].biome ?? biomes.result.find((b) => b !== b0)!;
  state.players = [createPlayer(setups[0], b0), createPlayer(setups[1], b1)];

  const disc = shuffle(DISCOVERIES.map((d) => d.id), state.rng);
  state.rng = disc.rng;
  state.discoveryOffer = disc.result.slice(0, DISCOVERY_OFFER);
  state.discoveryDeck = disc.result.slice(DISCOVERY_OFFER);

  const wonders = shuffle(WONDERS.map((w) => w.id), state.rng);
  state.rng = wonders.rng;
  const originsFor = () => {
    const o = shuffle(ORIGINS.map((x) => x.id), state.rng);
    state.rng = o.rng;
    return [o.result[0], o.result[1]] as [string, string];
  };
  state.prologue = [
    { wonders: [wonders.result[0], wonders.result[1]], origins: originsFor(), chosen: false },
    { wonders: [wonders.result[2], wonders.result[3]], origins: originsFor(), chosen: false },
  ];
  log(state, `${state.players[0].name} : biome ${BIOMES[b0].name} · ${state.players[1].name} : biome ${BIOMES[b1].name}`);
  return state;
};

const capStock = (state: GameState, player: PlayerState) => {
  const cap = stockCap(state, player);
  while (bagTotal(player.stock) > cap) {
    const r = largestResource(player.stock)!;
    player.stock[r] -= 1;
  }
};

/** Effets immédiats ou permanents d'une carte ou d'une origine. */
const applyEffects = (state: GameState, p: PlayerIndex, effects: Effect[], raidTarget?: Resource, report?: TurnReport) => {
  const player = state.players[p];
  for (const e of effects) {
    switch (e.kind) {
      case 'coins':
        player.coins += e.amount;
        break;
      case 'force':
        player.force += e.amount;
        break;
      case 'resources':
        addBag(player.stock, e.bag);
        break;
      case 'raid': {
        if (!aggressionAllowed(state)) break;
        const opp = state.players[other(p)];
        const target = raidTarget ?? largestResource(opp.stock) ?? 'bois';
        const destroyed = Math.min(e.amount, opp.stock[target]);
        opp.stock[target] -= destroyed;
        if (report) report.raid = { target, destroyed };
        log(state, `${player.name} lance un raid : ${destroyed} ${target} détruit(s) chez ${opp.name}`, p);
        break;
      }
      default:
        player.permanents.push(e);
    }
  }
  capStock(state, player);
};

/** Choix du prologue : la merveille et l'origine de l'architecte. */
export const choosePrologue = (state: GameState, p: PlayerIndex, wonderId: string, originId: string): GameState => {
  if (state.phase !== 'prologue') throw new Error('Le prologue est terminé');
  const choice = state.prologue[p];
  if (choice.chosen) throw new Error('Choix déjà fait');
  if (!choice.wonders.includes(wonderId)) throw new Error('Merveille non proposée');
  if (!choice.origins.includes(originId)) throw new Error('Origine non proposée');
  const next = clone(state);
  const player = next.players[p];
  player.wonderId = wonderId;
  player.originId = originId;
  player.sites = getWonder(wonderId).steps.map(() => emptyBag());
  next.prologue[p].chosen = true;
  applyEffects(next, p, getOrigin(originId).effects);
  log(next, `${player.name} bâtira ${getWonder(wonderId).name} (${getOrigin(originId).name})`, p);
  if (next.prologue[0].chosen && next.prologue[1].chosen) {
    dealAge(next, 1, random(next) < 0.5 ? 0 : 1);
  }
  return next;
};

const produce = (state: GameState, player: PlayerState) => {
  const coinsBefore = player.coins;
  const before = { ...player.stock };
  player.coins += RULES.salary;
  for (const e of activeEffects(state, player)) {
    if (e.kind !== 'income') continue;
    if (e.fromAge && e.fromAge > state.age) continue;
    player.coins += e.coins ?? 0;
    for (const r of RESOURCES) if (isUnlocked(state, r)) player.stock[r] += e.bag?.[r] ?? 0;
  }
  player.coins = Math.max(0, player.coins);
  capStock(state, player);
  const resources: Partial<ResourceBag> = {};
  for (const r of RESOURCES) if (player.stock[r] !== before[r]) resources[r] = player.stock[r] - before[r];
  state.incomeThisTurn = { coins: player.coins - coinsBefore, resources };
};

const startTurn = (state: GameState) => {
  state.current = state.order[state.pick];
  produce(state, state.players[state.current]);
};

/** Valide le passage d'Âge (écran de transition) et lance le premier tour. */
export const beginAge = (state: GameState): GameState => {
  if (state.phase !== 'ageIntro') return state;
  const next = clone(state);
  next.phase = 'play';
  startTurn(next);
  return next;
};

// ---------- Actions

export const canSabotage = (state: GameState, p: PlayerIndex): string | null => {
  const player = state.players[p];
  const opp = state.players[other(p)];
  if (!aggressionAllowed(state)) return 'Trêve sacrée : pas de sabotage';
  if (player.sabotagedThisAge) return 'Un seul sabotage par Âge';
  if (player.force < RULES.sabotageForceCost) return `Il faut ${RULES.sabotageForceCost} de Force`;
  if (opp.sites.every((b) => bagTotal(b) === 0)) return 'Le chantier adverse est vide';
  return null;
};

/** La carte doublerait un symbole : son constructeur choisira une découverte. */
export const grantsDiscovery = (state: GameState, player: PlayerState, card: CardDef) =>
  !!card.symbol && player.symbols.includes(card.symbol) && state.discoveryOffer.length > 0;

const buildCard = (state: GameState, p: PlayerIndex, card: CardDef, action: TurnAction, report: TurnReport) => {
  const player = state.players[p];
  if (!canAfford(state, player, card)) throw new Error(`Tu ne peux pas payer ${card.name}`);
  const chained = isChained(player, card);
  player.coins -= cardCost(state, player, card);
  addBag(player.stock, cardResourceCost(player, card), -1);
  if (chained) log(state, `${player.name} bâtit ${card.name} gratuitement grâce à ${card.chainFrom}`, p);
  player.built.push(card.id);
  const discovery = grantsDiscovery(state, player, card);
  if (card.symbol) player.symbols.push(card.symbol);
  applyEffects(state, p, card.effects, action.raidTarget, report);
  if (discovery) {
    const id = action.discovery;
    if (!id || !state.discoveryOffer.includes(id)) throw new Error('Choisis une découverte');
    state.discoveryOffer = state.discoveryOffer.filter((d) => d !== id);
    const refill = state.discoveryDeck.shift();
    if (refill) state.discoveryOffer.push(refill);
    player.discoveries.push(id);
    applyEffects(state, p, getDiscovery(id).effects);
    report.discovery = id;
    log(state, `${player.name} fait une découverte : ${getDiscovery(id).name}`, p);
  }
};

/** Piste militaire : chaque palier d'avance franchi coûte des pièces à l'adversaire, une seule fois. */
const checkMilitaryLoot = (state: GameState, p: PlayerIndex, report?: TurnReport) => {
  const player = state.players[p];
  const opp = state.players[other(p)];
  const lead = player.force - opp.force;
  RULES.militaryLoot.forEach((step, i) => {
    if (lead < step.at || player.militaryLoot.includes(i)) return;
    player.militaryLoot.push(i);
    const lost = Math.min(step.coins, opp.coins);
    opp.coins -= lost;
    if (report) report.loot = (report.loot ?? 0) + lost;
    log(state, `L'armée de ${player.name} prend ${step.at} cases d'avance : ${opp.name} perd ${lost} pièce(s)`, p);
  });
};

const completeStep = (state: GameState, p: PlayerIndex, step: number) => {
  const player = state.players[p];
  const wonder = getWonder(player.wonderId);
  log(state, `${player.name} achève « ${wonder.steps[step].name} »`, p);
  player.doneSteps.push(step);
  player.sites[step] = emptyBag();
  if (player.doneSteps.length === wonder.steps.length) {
    player.wonderDone = true;
    if (!state.players[other(p)].wonderDone) player.firstWonder = true;
  }
};

/** Pose des matériaux sur une étape ouverte ; une grande étape remplie attend un sacrifice. */
const placeOnSite = (state: GameState, p: PlayerIndex, step: number, bag: Partial<ResourceBag>, sacrifice: string | null): number => {
  const player = state.players[p];
  if (!availableSteps(player).includes(step)) throw new Error("Cette étape n'est pas encore ouverte");
  if (!hasBag(player.stock, bag)) throw new Error('Pas assez de matériaux à poser');
  const need = remainingNeed(player, step);
  if (RESOURCES.some((r) => (bag[r] ?? 0) > need[r])) throw new Error("Ces matériaux ne servent pas à cette étape");
  addBag(player.stock, bag, -1);
  addBag(player.sites[step], bag);
  if (!stepFilled(player, step)) {
    if (sacrifice) throw new Error("Aucune grande étape n'attend de sacrifice");
    return 0;
  }
  if (needsSacrifice(state, player, step)) {
    if (!sacrifice) return 0;
    player.sacrificed.push(sacrifice);
  } else if (sacrifice) throw new Error("Aucune grande étape n'attend de sacrifice");
  completeStep(state, p, step);
  return 1;
};

const applyAction = (state: GameState, p: PlayerIndex, action: TurnAction): TurnReport => {
  if (state.phase !== 'play') throw new Error("La partie n'est pas en cours");
  if (state.current !== p) throw new Error("Ce n'est pas ton tour");
  const slot = getSlot(state, action.slot);
  if (!slot || !isTakable(state.market, slot)) throw new Error("Cette carte n'est pas prenable");
  const player = state.players[p];
  const card = getCard(slot.cardId);
  const report: TurnReport = {
    player: p,
    cardId: card.id,
    action: action.action,
    soldReserved: false,
    income: state.incomeThisTurn,
    placed: 0,
    newSteps: 0,
    sabotage: false,
  };

  if (action.sellReserved) {
    if (!player.reserved) throw new Error('Ta réserve est vide');
    if (action.action === 'playReserved') throw new Error('Tu ne peux pas vendre et jouer ta réserve');
    state.discard.push(player.reserved);
    player.reserved = null;
    player.coins += RULES.sellReservedCoins;
    report.soldReserved = true;
  }

  if (action.buy) {
    if (!isUnlocked(state, action.buy)) throw new Error("Ce matériau n'existe pas encore à cet Âge");
    const price = buyPrice(state, player, action.buy);
    if (player.coins < price) throw new Error('Pas assez de pièces pour acheter');
    // 20/12 : l'achat n'est plus bloqué par un stock plein (on restait coincé sans pouvoir acheter le Marbre) ;
    // la limite ne s'applique qu'à la production, dont le surplus est perdu.
    player.coins -= price;
    player.stock[action.buy] += 1;
    report.bought = action.buy;
  }

  switch (action.action) {
    case 'build':
      buildCard(state, p, card, action, report);
      break;
    case 'sell':
      player.coins += sellCoins(state, player);
      state.discard.push(card.id);
      break;
    case 'reserve':
      if (player.reserved) throw new Error('Ta réserve est déjà occupée');
      if (player.reservedThisAge) throw new Error('Une seule réservation par Âge');
      player.reserved = card.id;
      player.reservedThisAge = true;
      break;
    case 'playReserved': {
      if (!player.reserved) throw new Error('Ta réserve est vide');
      const reserved = getCard(player.reserved);
      player.reserved = null;
      buildCard(state, p, reserved, action, report);
      report.playedReservedId = reserved.id;
      player.coins += sellCoins(state, player);
      state.discard.push(card.id);
      break;
    }
    case 'sacrifice':
      break;
  }

  const place = action.place ?? {};
  if (bagTotal(place) > 0 || action.action === 'sacrifice') {
    const step = action.placeStep ?? suggestedStep(state, player);
    if (step === null) throw new Error('Ta merveille est achevée');
    report.placed = bagTotal(place);
    report.newSteps = placeOnSite(state, p, step, place, action.action === 'sacrifice' ? card.id : null);
  }

  if (action.sabotage) {
    const why = canSabotage(state, p);
    if (why) throw new Error(why);
    const opp = state.players[other(p)];
    player.force -= RULES.sabotageForceCost;
    let destroyed = 0;
    // Le chantier le plus avancé est visé ; les matériaux les plus rares partent en premier.
    const target = opp.sites.reduce((best, b, i) => (bagTotal(b) > bagTotal(opp.sites[best]) ? i : best), 0);
    const site = opp.sites[target];
    for (const r of [...RESOURCES].reverse()) {
      while (site[r] > 0 && destroyed < RULES.sabotageDamage) {
        site[r] -= 1;
        destroyed += 1;
      }
    }
    player.sabotagedThisAge = true;
    report.sabotage = true;
    log(state, `${player.name} sabote le chantier de ${opp.name} (${destroyed} matériau(x) détruit(s))`, p);
  }

  checkMilitaryLoot(state, p, report);
  slot.taken = true;
  for (const s of state.market) if (!s.faceUp && isTakable(state.market, s)) s.faceUp = true;
  player.turnsPlayed += 1;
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

/** Actions de carte légales (sans achat, pose, ni sabotage ; le sacrifice inclut la pose automatique). */
export const legalActions = (state: GameState, p: PlayerIndex): TurnAction[] => {
  const actions: TurnAction[] = [];
  const player = state.players[p];
  for (const slot of takableSlots(state)) {
    for (const action of ['build', 'sell', 'reserve', 'playReserved'] as const) {
      const a: TurnAction = { slot: slot.id, action };
      if (validateAction(state, p, a) === null) actions.push(a);
    }
    const step = suggestedStep(state, player);
    if (step !== null) {
      const sac: TurnAction = { slot: slot.id, action: 'sacrifice', placeStep: step, place: autoPlace(player, step) };
      if (validateAction(state, p, sac) === null) actions.push(sac);
    }
  }
  return actions;
};

// ---------- Score et fin

export const distinctSymbols = (player: PlayerState) => new Set(player.symbols).size;

export const computeScore = (player: PlayerState): ScoreBreakdown => {
  const wonder = player.wonderId ? getWonder(player.wonderId) : null;
  const wonderPv = wonder ? player.doneSteps.reduce((s, i) => s + wonder.steps[i].pv, 0) : 0;
  const first = player.firstWonder ? RULES.firstWonderPv : 0;
  let prestige = 0;
  let coinsPerPv: number = RULES.coinsPerPv;
  const builtCards = player.built.map(getCard);
  for (const card of builtCards) {
    for (const s of card.scoring ?? []) {
      if (s.kind === 'flat') prestige += s.pv;
      else if (s.kind === 'perFamily') prestige += s.pv * builtCards.filter((c) => c.family === s.family).length;
      else if (s.kind === 'perWonderStep') prestige += s.pv * player.doneSteps.length;
      else if (s.kind === 'perAssaultWon') prestige += s.pv * player.assaultsWon;
      else if (s.kind === 'coinsRate') coinsPerPv = Math.min(coinsPerPv, s.coinsPerPv);
    }
  }
  const science = RULES.pvPerSymbol * distinctSymbols(player);
  // Trésor : les matériaux restants comptent comme des pièces (JONATHAN, 20/12).
  const coins = Math.floor((player.coins + bagTotal(player.stock)) / coinsPerPv);
  const military = player.assaultPv;
  return { wonder: wonderPv, first, prestige, military, science, coins, total: wonderPv + first + prestige + military + science + coins };
};

const pointsWinner = (state: GameState): PlayerIndex => {
  const scores = state.players.map(computeScore);
  const key = (i: 0 | 1) => [scores[i].total, scores[i].wonder, state.players[i].coins];
  const ka = key(0);
  const kb = key(1);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] > kb[i] ? 0 : 1;
  return 0;
};

const finish = (state: GameState, winner: PlayerIndex, kind: GameResult['kind']) => {
  state.phase = 'finished';
  state.result = { winner, kind, scores: [computeScore(state.players[0]), computeScore(state.players[1])] };
  const inaugurated = state.players.filter((p) => p.wonderDone);
  if (kind === 'points') for (const p of inaugurated) log(state, `Inauguration : la merveille « ${getWonder(p.wonderId).name} » s'illumine devant le peuple de ${p.name}`);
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
    const r = largestResource(loser.stock);
    if (!r) break;
    loser.stock[r] -= 1;
    winner.stock[r] += 1;
    pillaged += 1;
  }
  capStock(state, winner);
  log(state, `Assaut : l'armée de ${winner.name} attaque la cité de ${loser.name} (+${pv} PV, ${pillaged} matériau(x) pillé(s))`, w);
};

const checkImmediateVictory = (state: GameState): boolean => {
  const [a, b] = state.players;
  const military = [a.force - b.force >= RULES.militaryVictory, b.force - a.force >= RULES.militaryVictory];
  const science = state.players.map((p) => distinctSymbols(p) >= RULES.scienceVictory);
  const reached = [military[0] || science[0], military[1] || science[1]];
  if (!reached[0] && !reached[1]) return false;
  const winner: PlayerIndex = reached[0] && reached[1] ? pointsWinner(state) : reached[0] ? 0 : 1;
  finish(state, winner, military[winner] ? 'military' : 'science');
  return true;
};

const endTurn = (state: GameState, p: PlayerIndex, report: TurnReport) => {
  state.lastReport = report;
  state.turn += 1;
  if (checkImmediateVictory(state)) return;

  if (state.graceTurnsLeft !== null) {
    state.graceTurnsLeft -= 1;
  } else if (state.players[p].firstWonder) {
    state.graceTurnsLeft = RULES.graceTurnsPerPlayer * 2;
    log(state, `${state.players[p].name} pose la dernière pierre en premier ! Préparatifs de l'inauguration : ${RULES.graceTurnsPerPlayer} derniers tours chacun`, p);
  }
  if (state.graceTurnsLeft === 0 || (state.players[0].wonderDone && state.players[1].wonderDone)) {
    finish(state, pointsWinner(state), 'points');
    return;
  }

  state.pick += 1;
  if (state.pick >= state.order.length) {
    resolveAssault(state);
    if (state.age === 3) {
      finish(state, pointsWinner(state), 'points');
      return;
    }
    // Le joueur en retard aux points ouvre l'Âge suivant.
    const first: PlayerIndex = computeScore(state.players[0]).total <= computeScore(state.players[1]).total ? 0 : 1;
    dealAge(state, (state.age + 1) as Age, first);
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
