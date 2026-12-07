import { getCard } from '../data/cards';
import { RESOURCES, type CardAction, type Effect, type Family, type Resource, type ResourceBag, type ScienceSymbol } from '../types/game';

export const RES_LABEL: Record<Resource, string> = { bois: 'Bois', argile: 'Argile', pierre: 'Pierre', verre: 'Verre', marbre: 'Marbre' };
export const RES_ICON: Record<Resource, string> = { bois: '🪵', argile: '🧱', pierre: '🪨', verre: '💠', marbre: '⚪' };
export const COIN = '🪙';
export const FAMILY_LABEL: Record<Family, string> = {
  INFRASTRUCTURE: 'Production',
  MILITARY: 'Militaire',
  SCIENTIFIC: 'Science',
  PRESTIGE: 'Prestige',
};
export const FAMILY_CLASS: Record<Family, string> = { INFRASTRUCTURE: 'infra', MILITARY: 'mil', SCIENTIFIC: 'sci', PRESTIGE: 'pre' };
export const SYMBOL_ICON: Record<ScienceSymbol, string> = { rouage: '⚙️', astrolabe: '🧭', alambic: '⚗️', parchemin: '📜', balance: '⚖️' };
export const SYMBOL_LABEL: Record<ScienceSymbol, string> = { rouage: 'Rouage', astrolabe: 'Astrolabe', alambic: 'Alambic', parchemin: 'Parchemin', balance: 'Balance' };
export const AGE_NAME = ['', "L'Aube des cités", "L'Âge des empires", "L'Âge des merveilles"];
export const ROMAN = ['', 'I', 'II', 'III'];

export const fmtBag = (bag: Partial<ResourceBag>) =>
  RESOURCES.filter((r) => (bag[r] ?? 0) !== 0).map((r) => `${bag[r]! > 0 ? '+' : ''}${bag[r]} ${RES_ICON[r]}`).join(' ');

export const costLabel = (bag: Partial<ResourceBag>) =>
  RESOURCES.filter((r) => (bag[r] ?? 0) > 0).map((r) => `${bag[r]}${RES_ICON[r]}`).join(' ');

export const describeEffect = (e: Effect): string => {
  switch (e.kind) {
    case 'coins': return `+${e.amount} ${COIN}`;
    case 'force': return `+${e.amount} Force ⚔️`;
    case 'resources': return `${fmtBag(e.bag)} tout de suite`;
    case 'raid': return `Raid : détruit ${e.amount} matériaux d'un type chez l'adversaire`;
    case 'income': {
      const what = [e.coins ? `${e.coins > 0 ? '+' : ''}${e.coins} ${COIN}` : '', e.bag ? fmtBag(e.bag) : ''].filter(Boolean).join(' ');
      return `${what} par tour${e.fromAge ? ` (dès l'Âge ${ROMAN[e.fromAge]})` : ''}`;
    }
    case 'stockCap': return `Stock ${e.amount > 0 ? '+' : ''}${e.amount} places`;
    case 'sellBonus': return `Vente +${e.amount} ${COIN}`;
    case 'familyDiscount': return `Cartes ${FAMILY_LABEL[e.family]} −${e.amount} ${COIN}`;
    case 'buyDiscount': return `Achat de matériaux −${e.amount} ${COIN}`;
    case 'buyMalus': return `Achat de ${RES_LABEL[e.resource]} +${e.amount} ${COIN}`;
    case 'assaultPvMultiplier': return `Assaut ×${e.factor} PV`;
    case 'noAggression': return 'Ni raid, ni sabotage, ni Assaut';
  }
};

/** Description courte de l'effet d'une carte. */
export const describeCard = (id: string): string => {
  const card = getCard(id);
  if (card.symbol) return `Symbole ${SYMBOL_ICON[card.symbol]} ${SYMBOL_LABEL[card.symbol]}`;
  // Une carte de production : on n'annonce que la production (le premier matériau est offert).
  const effects = card.effects.filter((e, i) => !(i === 0 && e.kind === 'resources' && card.effects[1]?.kind === 'income'));
  const parts = effects.map(describeEffect);
  const scoring = (card.scoring ?? []).map((s) => {
    switch (s.kind) {
      case 'flat': return `${s.pv} PV`;
      case 'perFamily': return `+${s.pv} PV par carte ${FAMILY_LABEL[s.family]}`;
      case 'perWonderStep': return `+${s.pv} PV par étape de merveille`;
      case 'perAssaultWon': return `+${s.pv} PV par Assaut gagné`;
      case 'coinsRate': return `1 PV pour ${s.coinsPerPv} ${COIN} (au lieu de 3)`;
    }
  });
  return [...parts, ...scoring].filter(Boolean).join(' · ');
};

/** Pictogramme très court pour les petites cartes du marché. */
export const cardGlyph = (id: string): string => {
  const card = getCard(id);
  if (card.symbol) return SYMBOL_ICON[card.symbol];
  const force = card.effects.find((e) => e.kind === 'force');
  if (force && force.kind === 'force') return `⚔️${force.amount}${card.effects.some((e) => e.kind === 'raid') ? '🔥' : ''}`;
  const income = card.effects.find((e) => e.kind === 'income');
  if (income && income.kind === 'income') {
    const bag = income.bag;
    if (bag) return RESOURCES.filter((r) => bag[r]).map((r) => `${(bag[r] ?? 0) > 1 ? bag[r] : ""}${RES_ICON[r]}`).join("");
    return `+${income.coins}${COIN}`;
  }
  if (card.scoring) {
    const flat = card.scoring.find((s) => s.kind === 'flat');
    return flat && flat.kind === 'flat' && card.scoring.length === 1 ? `${flat.pv}PV` : '★PV';
  }
  return '✦';
};

export const actionLabel = (action: CardAction): string =>
  ({
    build: 'construite',
    sell: 'vendue',
    reserve: 'mise en réserve',
    playReserved: 'vendue (réserve jouée)',
    sacrifice: 'sacrifiée sous la merveille',
  })[action];
