// IA à heuristiques : adversaire en solo et joueur du simulateur d'équilibrage.
// Elle ne lit que ce qu'un joueur voit : cartes accessibles et cartes face visible.
import { getCard } from '../data/cards';
import { getWonder } from '../data/wonders';
import {
  accessibleCard,
  bagTotal,
  canAfford,
  canSabotage,
  conversionRatio,
  distinctSymbols,
  legalActions,
  other,
  recycleBlocs,
  recycleCoins,
} from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { RESOURCES, type GameState, type PlayerIndex, type ResourceBag, type TurnAction } from '../types/game';

export type AIStrategy = 'wonder' | 'military' | 'science' | 'balanced';
export const AI_STRATEGIES: AIStrategy[] = ['wonder', 'military', 'science', 'balanced'];
export const AI_STRATEGY_LABEL: Record<AIStrategy, string> = {
  wonder: 'Bâtisseur',
  military: 'Conquérant',
  science: 'Savant',
  balanced: 'Équilibré',
};

const WEIGHTS: Record<AIStrategy, { infra: number; bloc: number; military: number; science: number; prestige: number }> = {
  wonder: { infra: 2.5, bloc: 3, military: 0.8, science: 0.8, prestige: 1 },
  military: { infra: 1.2, bloc: 0.6, military: 2.5, science: 0.8, prestige: 1 },
  science: { infra: 1.2, bloc: 0.6, military: 0.8, science: 2, prestige: 1 },
  balanced: { infra: 1.5, bloc: 1.2, military: 1.2, science: 1.2, prestige: 1.2 },
};

const TOTAL_TURNS = 24;

const cardValue = (state: GameState, p: PlayerIndex, cardId: string, strategy: AIStrategy): number => {
  const me = state.players[p];
  const opp = state.players[other(p)];
  const card = getCard(cardId);
  const w = WEIGHTS[strategy];
  const turnsLeft = Math.max(1, TOTAL_TURNS - me.turnsPlayed);
  let v = 0;
  switch (card.family) {
    case 'INFRASTRUCTURE':
      for (const e of card.effects) {
        if (e.kind === 'income') {
          const bag = e.bag ?? {};
          v += (bagTotal(bag) - (bag.bloc ?? 0)) * w.infra * 0.15 * turnsLeft;
          v += (bag.bloc ?? 0) * w.bloc * 0.25 * turnsLeft;
          v += (e.coins ?? 0) * 0.15 * turnsLeft;
        } else v += 2;
      }
      break;
    case 'MILITARY': {
      const force = card.effects.reduce((s, e) => s + (e.kind === 'force' ? e.amount : 0), 0);
      v += force * w.military * 1.5;
      if (me.force + force >= RULES.militaryVictory) v += 100;
      if (opp.force >= RULES.militaryVictory - 5) v += force * 2; // course aux armements
      break;
    }
    case 'SCIENTIFIC': {
      const isNew = card.symbol && !me.symbols.includes(card.symbol);
      v += (isNew ? 5 : 1) * w.science;
      if (isNew && distinctSymbols(me) === RULES.scienceVictory - 1) v += 100;
      break;
    }
    case 'PRESTIGE':
      v += (card.scoring ?? []).reduce((s, sc) => s + (sc.kind === 'flat' ? sc.pv : 4), 0) * w.prestige;
      break;
  }
  return v;
};

/** Prendre une carte, c'est aussi la refuser à l'adversaire. */
const denialValue = (state: GameState, p: PlayerIndex, cardId: string): number => {
  const opp = state.players[other(p)];
  const card = getCard(cardId);
  if (card.family === 'MILITARY') {
    const force = card.effects.reduce((s, e) => s + (e.kind === 'force' ? e.amount : 0), 0);
    if (opp.force + force >= RULES.militaryVictory) return 60;
  }
  if (card.family === 'SCIENTIFIC' && card.symbol && !opp.symbols.includes(card.symbol) && distinctSymbols(opp) === RULES.scienceVictory - 1) {
    return 60;
  }
  return 0;
};

/** Pénalité si prendre cette carte rend accessible une carte décisive pour l'adversaire. */
const revealRisk = (state: GameState, p: PlayerIndex, column: number): number => {
  const next = state.market[column][1];
  if (!next || !next.faceUp) return 0;
  return denialValue(state, p, next.cardId) * 0.5;
};

/** Ressources à garder pour payer les cartes ; le reste est scellé. */
const planSeal = (reserve: ResourceBag, strategy: AIStrategy, wonderLocked: boolean): Partial<ResourceBag> => {
  if (wonderLocked) return {};
  const keep: ResourceBag = strategy === 'wonder' ? { bois: 0, metal: 1, pierre: 1, bloc: 0 } : { bois: 0, metal: 2, pierre: 2, bloc: 0 };
  const seal: Partial<ResourceBag> = {};
  for (const r of RESOURCES) {
    const n = Math.max(0, reserve[r] - keep[r]);
    if (n > 0) seal[r] = n;
  }
  return seal;
};

const planConvert = (reserve: ResourceBag, ratio: number | null): Partial<ResourceBag> | undefined => {
  if (ratio === null) return undefined;
  const pool = { ...reserve, bloc: 0 };
  if (bagTotal(pool) < ratio) return undefined;
  const convert: Partial<ResourceBag> = {};
  for (let i = 0; i < ratio; i++) {
    const r = (['bois', 'metal', 'pierre'] as const).reduce((a, b) => (pool[a] >= pool[b] ? a : b));
    pool[r] -= 1;
    convert[r] = (convert[r] ?? 0) + 1;
  }
  return convert;
};

const reserveAfter = (state: GameState, p: PlayerIndex, action: TurnAction): ResourceBag => {
  const me = state.players[p];
  const reserve = { ...me.reserve };
  const takenId = accessibleCard(state, action.column)!;
  const built = action.action === 'playReserved' && me.reserved ? me.reserved : takenId;
  if (action.action === 'build' || action.action === 'playReserved') {
    const card = getCard(built);
    for (const r of RESOURCES) reserve[r] -= card.resourceCost[r] ?? 0;
  }
  if (action.action === 'recycleBloc') reserve.bloc += recycleBlocs(state, me);
  return reserve;
};

export const chooseAction = (state: GameState, p: PlayerIndex, strategy: AIStrategy = 'balanced'): TurnAction => {
  const me = state.players[p];
  const opp = state.players[other(p)];
  const wonder = getWonder(state.wonderId);
  const wonderLocked = me.uniqueWonder || (opp.uniqueWonder && me.segments >= wonder.segments.length - 1);
  const options = legalActions(state, p);
  if (options.length === 0) throw new Error('Aucune action légale');
  const w = WEIGHTS[strategy];

  const score = (a: TurnAction): number => {
    const cardId = accessibleCard(state, a.column)!;
    const v = cardValue(state, p, cardId, strategy);
    const deny = denialValue(state, p, cardId) - revealRisk(state, p, a.column);
    switch (a.action) {
      case 'build':
        return v + deny;
      case 'playReserved':
        return (me.reserved ? cardValue(state, p, me.reserved, strategy) + 1 : -1) + deny;
      case 'recycleCoins':
        return recycleCoins(state, me) * 0.6 + deny;
      case 'recycleBloc':
        return (wonderLocked ? -1 : recycleBlocs(state, me) * 2.2 * w.bloc * 0.6) + deny;
      case 'reserve':
        return (canAfford(state, me, getCard(cardId)) ? -1 : v * 0.5) + deny;
    }
  };

  const best = options.reduce((a, b) => (score(b) > score(a) ? b : a));
  const reserve = reserveAfter(state, p, best);
  const convert = wonderLocked ? undefined : planConvert(reserve, conversionRatio(state, me));
  if (convert) {
    for (const r of RESOURCES) reserve[r] -= convert[r] ?? 0;
    reserve.bloc += 1;
  }
  const seal = planSeal(reserve, strategy, wonderLocked);

  // Sabotage : quand l'adversaire approche de l'achèvement et que l'armée peut se le permettre.
  const lastTotal = wonder.segments[wonder.segments.length - 1].total;
  const nearEnd = opp.gauge.total >= lastTotal * 0.6;
  const affordable = me.force - RULES.sabotageForceCost >= opp.force;
  const sabotage = nearEnd && affordable && canSabotage(state, p) === null;

  return { ...best, convert, seal, sabotage };
};
