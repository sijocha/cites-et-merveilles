import { getCard } from '../data/cards';
import { RESOURCES, type CardAction, type Family, type ResourceBag, type ScienceSymbol } from '../types/game';

export const RES_LABEL: Record<string, string> = { bois: 'Bois', metal: 'Métal', pierre: 'Pierre', bloc: 'Bloc' };
export const RES_ICON: Record<string, string> = { bois: '🪵', metal: '⛓️', pierre: '🪨', bloc: '🧱' };
export const COIN = '🪙';
export const FAMILY_LABEL: Record<Family, string> = {
  INFRASTRUCTURE: 'Infrastructure',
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
  RESOURCES.filter((r) => (bag[r] ?? 0) > 0).map((r) => `${bag[r]} ${RES_ICON[r]}`).join(' ');

/** Description courte de l'effet d'une carte. */
export const describeCard = (id: string): string => {
  const card = getCard(id);
  if (card.symbol) return `Symbole ${SYMBOL_ICON[card.symbol]} ${SYMBOL_LABEL[card.symbol]}`;
  const parts = card.effects.map((e) => {
    switch (e.kind) {
      case 'force': return `+${e.amount} Force ⚔️`;
      case 'income': return `${[e.coins ? `+${e.coins} ${COIN}` : '', e.bag ? fmtBag(e.bag) : ''].filter(Boolean).join(' ')} / tour`;
      case 'conversion': return `Convertir ${e.ratio} ressources → 1 🧱 (1×/tour)`;
      case 'reserveCap': return `Réserve +${e.amount}`;
      default: return '';
    }
  });
  const scoring = (card.scoring ?? []).map((s) => {
    switch (s.kind) {
      case 'flat': return `${s.pv} PV`;
      case 'perFamily': return `+${s.pv} PV par carte ${FAMILY_LABEL[s.family]}`;
      case 'perWonderSegment': return `+${s.pv} PV par segment de merveille`;
      case 'perAssaultWon': return `+${s.pv} PV par Assaut gagné`;
      case 'coinsRate': return `1 PV pour ${s.coinsPerPv} ${COIN} (au lieu de 3)`;
    }
  });
  return [...parts, ...scoring].filter(Boolean).join(' · ');
};

export const actionLabel = (action: CardAction): string =>
  ({
    build: 'construite',
    recycleCoins: 'recyclée contre des pièces',
    recycleBloc: 'recyclée contre des Blocs',
    reserve: 'mise en réserve secrète',
    playReserved: 'recyclée (réserve secrète jouée)',
  })[action];
