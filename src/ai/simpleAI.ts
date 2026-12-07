// IA à heuristiques : sert d'adversaire en solo et de joueur pour le simulateur d'équilibrage.
import { getCard } from '../data/cards';
import { getWonder } from '../data/wonders';
import {
  bagTotal,
  canAfford,
  conversionRatio,
  distinctSymbols,
  legalActions,
  recycleCoins,
} from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { RESOURCES, type GameState, type PlayerIndex, type ResourceBag, type TurnAction } from '../types/game';

export type AIStrategy = 'wonder' | 'military' | 'science' | 'balanced';
export const AI_STRATEGIES: AIStrategy[] = ['wonder', 'military', 'science', 'balanced'];

const WEIGHTS: Record<AIStrategy, { infra: number; bloc: number; military: number; science: number; prestige: number }> = {
  wonder: { infra: 2.5, bloc: 3, military: 0.8, science: 0.8, prestige: 1 },
  military: { infra: 1.2, bloc: 0.5, military: 2.5, science: 0.8, prestige: 1 },
  science: { infra: 1.2, bloc: 0.5, military: 0.8, science: 2, prestige: 1 },
  balanced: { infra: 1.5, bloc: 1.2, military: 1.2, science: 1.2, prestige: 1.2 },
};

const cardValue = (state: GameState, p: PlayerIndex, cardId: string, strategy: AIStrategy): number => {
  const me = state.players[p];
  const opp = state.players[p === 0 ? 1 : 0];
  const card = getCard(cardId);
  const w = WEIGHTS[strategy];
  const turnsLeft = 24 - state.turn;
  let v = 0;
  switch (card.family) {
    case 'INFRASTRUCTURE':
      for (const e of card.effects) {
        if (e.kind === 'income') {
          const bag = e.bag ?? {};
          v += (bagTotal(bag) - (bag.bloc ?? 0)) * w.infra * 0.15 * turnsLeft;
          v += (bag.bloc ?? 0) * w.bloc * 0.25 * turnsLeft;
          v += (e.coins ?? 0) * 0.12 * turnsLeft;
        } else v += 2;
      }
      break;
    case 'MILITARY': {
      const force = card.effects.reduce((s, e) => s + (e.kind === 'force' ? e.amount : 0), 0);
      v += force * w.military * 1.5;
      if (me.force + force >= RULES.militaryVictory) v += 100;
      if (opp.force + force >= RULES.militaryVictory - 3) v += 6; // blocage
      break;
    }
    case 'SCIENTIFIC': {
      const isNew = card.symbol && !me.symbols.includes(card.symbol);
      v += (isNew ? 5 : 1) * w.science;
      if (isNew && distinctSymbols(me) === RULES.scienceVictory - 1) v += 100;
      if (card.symbol && !opp.symbols.includes(card.symbol) && distinctSymbols(opp) >= RULES.scienceVictory - 1) v += 12;
      break;
    }
    case 'PRESTIGE':
      v += (card.scoring ?? []).reduce((s, sc) => s + (sc.kind === 'flat' ? sc.pv : 4), 0) * w.prestige;
      break;
  }
  return v;
};

/** Ressources à garder pour payer les cartes ; le reste est scellé. */
const planSeal = (reserve: ResourceBag, strategy: AIStrategy, wonderDone: boolean): Partial<ResourceBag> => {
  if (wonderDone) return {};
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

/** Simule la réserve après l'action de carte, pour planifier conversion et scellement. */
const reserveAfter = (state: GameState, p: PlayerIndex, action: TurnAction): ResourceBag => {
  const me = state.players[p];
  const reserve = { ...me.reserve };
  const card = getCard(action.action === 'playReserved' && me.reserved ? me.reserved : action.cardId);
  if (action.action === 'build' || action.action === 'playReserved') {
    for (const r of RESOURCES) reserve[r] -= card.resourceCost[r] ?? 0;
  }
  if (action.action === 'recycleBloc') reserve.bloc += RULES.recycleBloc;
  return reserve;
};

export const chooseAction = (state: GameState, p: PlayerIndex, strategy: AIStrategy = 'balanced'): TurnAction => {
  const me = state.players[p];
  const wonder = getWonder(me.wonderId);
  const wonderDone = me.segments >= wonder.segments.length;
  const options = legalActions(state, p);
  if (options.length === 0) throw new Error('Aucune action légale');

  const w = WEIGHTS[strategy];
  const score = (a: TurnAction): number => {
    const v = cardValue(state, p, a.cardId, strategy);
    switch (a.action) {
      case 'build':
        return v;
      case 'playReserved':
        return me.reserved ? cardValue(state, p, me.reserved, strategy) + 1 : -1;
      case 'recycleCoins':
        return recycleCoins(me) * 0.6;
      case 'recycleBloc':
        return wonderDone ? -1 : 2.2 * w.bloc * 0.6;
      case 'reserve': {
        const card = getCard(a.cardId);
        return canAfford(me, card) ? -1 : v * 0.5;
      }
    }
  };

  const best = options.reduce((a, b) => (score(b) > score(a) ? b : a));
  const reserve = reserveAfter(state, p, best);
  const convert = wonderDone ? undefined : planConvert(reserve, conversionRatio(me));
  if (convert) {
    for (const r of RESOURCES) reserve[r] -= convert[r] ?? 0;
    reserve.bloc += 1;
  }
  const seal = planSeal(reserve, strategy, wonderDone);
  return { ...best, convert, seal };
};


