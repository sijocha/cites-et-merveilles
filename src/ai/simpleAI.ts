// IA à heuristiques : adversaire en solo et joueur du simulateur d'équilibrage (règles v0.4).
// Elle ne lit que ce qu'un joueur voit : cartes prenables (toujours face visible) et cités publiques.
import { getCard } from '../data/cards';
import { getWonder } from '../data/wonders';
import {
  autoPlace,
  bagTotal,
  buyPrice,
  canAfford,
  canSabotage,
  cardCost,
  distinctSymbols,

  isUnlocked,
  other,
  remainingNeed,
  sellCoins,
  stockCap,
  takableSlots,
  validateAction,
} from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import {
  RESOURCES,
  type CardDef,
  type GameState,
  type PlayerIndex,
  type PlayerState,
  type Resource,
  type ResourceBag,
  type TurnAction,
} from '../types/game';

export type AIStrategy = 'wonder' | 'military' | 'science' | 'balanced';
export const AI_STRATEGIES: AIStrategy[] = ['wonder', 'military', 'science', 'balanced'];
export const AI_STRATEGY_LABEL: Record<AIStrategy, string> = {
  wonder: 'Bâtisseur',
  military: 'Conquérant',
  science: 'Savant',
  balanced: 'Équilibré',
};

const WEIGHTS: Record<AIStrategy, { infra: number; military: number; science: number; prestige: number }> = {
  wonder: { infra: 2.2, military: 0.8, science: 0.8, prestige: 1 },
  military: { infra: 1.2, military: 2.5, science: 0.8, prestige: 1 },
  science: { infra: 1.2, military: 0.8, science: 2.2, prestige: 1 },
  balanced: { infra: 1.6, military: 1.2, science: 1.2, prestige: 1.2 },
};

const TOTAL_TURNS = 30;

/** Tout ce qu'il reste à poser pour finir la merveille. */
const wonderNeed = (player: PlayerState): ResourceBag => {
  const need = remainingNeed(player);
  const steps = getWonder(player.wonderId).steps;
  for (let i = player.steps + 1; i < steps.length; i++) for (const r of RESOURCES) need[r] += steps[i].recipe[r] ?? 0;
  return need;
};

/** Besoin immédiat : étape en cours et suivante. */
const nearNeed = (player: PlayerState): ResourceBag => {
  const need = remainingNeed(player);
  const next = getWonder(player.wonderId).steps[player.steps + 1];
  if (next) for (const r of RESOURCES) need[r] += next.recipe[r] ?? 0;
  for (const r of RESOURCES) need[r] = Math.max(0, need[r] - player.stock[r]);
  return need;
};

const prestigePv = (player: PlayerState, card: CardDef) => {
  let pv = 0;
  const built = player.built.map(getCard);
  for (const s of card.scoring ?? []) {
    if (s.kind === 'flat') pv += s.pv;
    else if (s.kind === 'perFamily') pv += s.pv * (built.filter((c) => c.family === s.family).length + (card.family === s.family ? 1 : 0));
    else if (s.kind === 'perWonderStep') pv += s.pv * Math.max(player.steps, 4);
    else if (s.kind === 'perAssaultWon') pv += s.pv * Math.max(1, player.assaultsWon);
    else if (s.kind === 'coinsRate') pv += Math.floor(player.coins / s.coinsPerPv) - Math.floor(player.coins / RULES.coinsPerPv) + 2;
  }
  return pv;
};

const cardValue = (state: GameState, p: PlayerIndex, card: CardDef, strategy: AIStrategy): number => {
  const me = state.players[p];
  const opp = state.players[other(p)];
  const w = WEIGHTS[strategy];
  const turnsLeft = Math.max(1, TOTAL_TURNS - me.turnsPlayed);
  const need = wonderNeed(me);
  let v = 0;
  switch (card.family) {
    case 'INFRASTRUCTURE':
      for (const e of card.effects) {
        if (e.kind === 'income') {
          for (const r of RESOURCES) {
            const n = e.bag?.[r] ?? 0;
            if (!n) continue;
            const useful = Math.min(n * turnsLeft, need[r] + 2);
            v += useful * w.infra * 0.5;
          }
          v += (e.coins ?? 0) * 0.12 * turnsLeft;
        } else if (e.kind === 'resources') v += bagTotal(e.bag) * 0.8;
        else v += 2;
      }
      break;
    case 'MILITARY': {
      const force = card.effects.reduce((s, e) => s + (e.kind === 'force' ? e.amount : 0), 0);
      const raid = card.effects.reduce((s, e) => s + (e.kind === 'raid' ? e.amount : 0), 0);
      v += force * w.military * 1.5 + raid * 0.8;
      if (me.force + force >= RULES.militaryVictory) v += 100;
      if (opp.force >= RULES.militaryVictory - 5) v += force * 2;
      break;
    }
    case 'SCIENTIFIC':
      if (card.symbol && !me.symbols.includes(card.symbol)) {
        v += w.science * 3;
        if (distinctSymbols(me) === RULES.scienceVictory - 1) v += 100;
        if (distinctSymbols(me) >= 3) v += w.science * 2;
      } else v += 1.5;
      break;
    case 'PRESTIGE':
      v += prestigePv(me, card) * w.prestige;
      break;
  }
  return v;
};

/** La carte ferait gagner l'adversaire tout de suite : il faut la lui prendre. */
const denialValue = (state: GameState, p: PlayerIndex, card: CardDef) => {
  const opp = state.players[other(p)];
  const force = card.effects.reduce((s, e) => s + (e.kind === 'force' ? e.amount : 0), 0);
  if (force && opp.force + force >= RULES.militaryVictory && canAfford(state, opp, card)) return 60;
  if (card.symbol && !opp.symbols.includes(card.symbol) && distinctSymbols(opp) === RULES.scienceVictory - 1) return 60;
  if (card.symbol && !opp.symbols.includes(card.symbol) && distinctSymbols(opp) === RULES.scienceVictory - 2) return 12;
  if (force && opp.force + force >= RULES.militaryVictory - 3) return 10;
  return 0;
};

const chooseBuy = (state: GameState, me: PlayerState, strategy: AIStrategy): Resource | undefined => {
  const need = nearNeed(me);
  const minCoins = strategy === 'wonder' ? 0 : 3;
  if (bagTotal(me.stock) >= stockCap(state, me)) return undefined;
  let best: Resource | undefined;
  for (const r of RESOURCES) {
    if (!isUnlocked(state, r) || need[r] <= 0) continue;
    if (me.coins - buyPrice(state, me, r) < minCoins) continue;
    if (!best || need[r] > need[best] || (need[r] === need[best] && buyPrice(state, me, r) < buyPrice(state, me, best))) best = r;
  }
  return best;
};

const raidTargetFor = (state: GameState, p: PlayerIndex): Resource => {
  const opp = state.players[other(p)];
  const need = wonderNeed(opp);
  let best: Resource = 'bois';
  let score = -1;
  for (const r of RESOURCES) {
    const s = Math.min(opp.stock[r], 3) * (need[r] > 0 ? 2 : 1);
    if (s > score) {
      score = s;
      best = r;
    }
  }
  return best;
};

/** Stock après l'action de carte (pour calculer la pose). */
const stockAfter = (me: PlayerState, buy: Resource | undefined, card: CardDef | null): ResourceBag => {
  const stock = { ...me.stock };
  if (buy) stock[buy] += 1;
  if (card) {
    for (const r of RESOURCES) stock[r] -= card.resourceCost[r] ?? 0;
    for (const e of card.effects) if (e.kind === 'resources') for (const r of RESOURCES) stock[r] += e.bag[r] ?? 0;
  }
  for (const r of RESOURCES) stock[r] = Math.max(0, stock[r]);
  return stock;
};

export const chooseAction = (state: GameState, p: PlayerIndex, strategy: AIStrategy = 'balanced'): TurnAction => {
  const me = state.players[p];
  const opp = state.players[other(p)];
  const slots = takableSlots(state);
  const buy = chooseBuy(state, me, strategy);
  const coinsAfterBuy = me.coins - (buy ? buyPrice(state, me, buy) : 0);
  const sabotage =
    canSabotage(state, p) === null && bagTotal(opp.site) >= 3 && (strategy === 'military' || opp.steps >= me.steps);
  const raidTarget = raidTargetFor(state, p);

  type Option = { value: number; action: TurnAction; card: CardDef | null };
  const options: Option[] = [];
  const cards = slots.map((s) => ({ slot: s, card: getCard(s.cardId) }));
  const values = cards.map(({ card }) => cardValue(state, p, card, strategy) + denialValue(state, p, card));

  // Grande étape : on sacrifie la carte la moins utile.
  const fakeMe = { ...me, coins: coinsAfterBuy };
  const placeNow = autoPlace(me, stockAfter(me, buy, null));
  if (cards.length) {
    let worst = 0;
    values.forEach((v, i) => {
      if (v < values[worst]) worst = i;
    });
    options.push({ value: 40 - values[worst], action: { slot: cards[worst].slot.id, action: 'sacrifice', place: placeNow }, card: null });
  }

  cards.forEach(({ slot, card }, i) => {
    const v = values[i];
    if (canAfford(state, fakeMe, card) && cardCost(state, fakeMe, card) <= coinsAfterBuy) {
      options.push({ value: v, action: { slot: slot.id, action: 'build', raidTarget }, card });
    }
    options.push({ value: sellCoins(state, me) * 0.6 + denialValue(state, p, card) * 0.9, action: { slot: slot.id, action: 'sell' }, card: null });
    if (!me.reserved && !me.reservedThisAge) {
      options.push({ value: v * 0.45 + denialValue(state, p, card), action: { slot: slot.id, action: 'reserve' }, card: null });
    }
    if (me.reserved) {
      const reserved = getCard(me.reserved);
      options.push({
        value: cardValue(state, p, reserved, strategy) + sellCoins(state, me) * 0.6 + denialValue(state, p, card) * 0.9,
        action: { slot: slot.id, action: 'playReserved', raidTarget },
        card: reserved,
      });
    }
  });

  options.sort((a, b) => b.value - a.value);
  for (const o of options) {
    const base: TurnAction = { ...o.action, buy, sabotage: sabotage || undefined };
    if (o.action.action !== 'sacrifice') {
      const place = autoPlace(me, stockAfter(me, buy, o.card));
      if (bagTotal(place) > 0) base.place = place;
    }
    const tries: TurnAction[] = [base, { ...base, place: undefined }, { ...base, buy: undefined, place: undefined }, { ...base, buy: undefined, place: undefined, sabotage: undefined }];
    if (o.action.action === 'sacrifice') tries.splice(1);
    for (const t of tries) if (validateAction(state, p, t) === null) return t;
  }
  // Repli : vendre la première carte prenable.
  return { slot: slots[0].id, action: 'sell' };
};

