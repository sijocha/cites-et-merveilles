// Faces et dos peints des cartes. Par famille : une surcouche de lisibilité (coût, nom, médaillon, parchemin)
// et une illustration par défaut. Par thème (matériau produit, Âge, symbole…) : une illustration propre, si elle est peinte.
// Produits par `python3 scripts/cartes.py <dossier cartes/>` depuis le dossier partagé.
import { getCard } from './cards';
import type { CardDef, Family } from '../types/game';

const urls = import.meta.glob<string>('../assets/cartes/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (file: string) => urls[`../assets/cartes/${file}.webp`];

const FILE: Record<Family, string> = {
  INFRASTRUCTURE: 'production',
  MILITARY: 'militaire',
  SCIENTIFIC: 'science',
  PRESTIGE: 'monument',
};

/** Thème d'illustration d'une carte, du plus précis au plus général (le premier peint l'emporte). */
export const cardThemes = (card: CardDef): string[] => {
  const f = FILE[card.family];
  switch (card.family) {
    case 'INFRASTRUCTURE': {
      const income = card.effects.find((e) => e.kind === 'income');
      const bag = income && income.kind === 'income' ? income.bag : undefined;
      if (!bag) return ['commerce', f];
      // Le matériau le plus noble produit donne le thème (Souffleurs de verre = verre, Marbrerie royale = marbre).
      const order = ['marbre', 'verre', 'pierre', 'argile', 'bois'] as const;
      const main = order.find((r) => (bag[r] ?? 0) > 0);
      return main === 'bois' ? [f] : [`production_${main}`, f];
    }
    case 'MILITARY':
      return card.age === 1 ? [f] : [`militaire_${card.age}`, f];
    case 'SCIENTIFIC':
      return card.symbol && card.symbol !== 'astrolabe' ? [`science_${card.symbol}`, f] : [f];
    case 'PRESTIGE': {
      if (card.name.startsWith('Guilde')) return ['monument_guilde', f];
      return card.age === 3 ? ['monument_grand', f] : [f];
    }
  }
};

export interface CardArt {
  illu: string;
  mini: string;
  overlay: string;
  medallion?: string;
}

const build = (family: Family, themes: string[]): CardArt | null => {
  const f = FILE[family];
  const overlay = url(`surcouche_${f}`);
  const theme = themes.find((t) => url(`illu_${t}`));
  if (!overlay || !theme) return null;
  const illu = url(`illu_${theme}`)!;
  return { illu, overlay, mini: url(`illu_${theme}_mini`) ?? illu, medallion: url(`medaillon_${f}`) };
};

/** Art d'une famille (illustration par défaut). */
export const cardArt = (family: Family): CardArt | null => build(family, [FILE[family]]);

/** Art d'une carte précise : l'illustration de son thème si elle existe, sinon celle de sa famille. */
export const cardArtFor = (cardId: string): CardArt | null => {
  const card = getCard(cardId);
  return build(card.family, cardThemes(card));
};

export const CARD_BACK = url('dos');
export const CARD_BACK_MINI = url('dos_mini') ?? CARD_BACK;

/** Cadre commun des faces peintes (1664 × 2480). */
export const CARD_RATIO = 1664 / 2480;
