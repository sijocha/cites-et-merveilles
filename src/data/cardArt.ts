// Faces et dos peints des cartes : une illustration pleine carte et une surcouche de lisibilité par famille.
// Produits par `python3 scripts/cartes.py <dossier cartes/>` depuis le dossier partagé.
import type { Family } from '../types/game';

const urls = import.meta.glob<string>('../assets/cartes/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (file: string) => urls[`../assets/cartes/${file}.webp`];

const FILE: Record<Family, string> = {
  INFRASTRUCTURE: 'production',
  MILITARY: 'militaire',
  SCIENTIFIC: 'science',
  PRESTIGE: 'monument',
};

export interface CardArt {
  illu: string;
  mini: string;
  overlay: string;
}

export const cardArt = (family: Family): CardArt | null => {
  const f = FILE[family];
  const illu = url(`illu_${f}`);
  const overlay = url(`surcouche_${f}`);
  if (!illu || !overlay) return null;
  return { illu, overlay, mini: url(`illu_${f}_mini`) ?? illu };
};

export const CARD_BACK = url('dos');
export const CARD_BACK_MINI = url('dos_mini') ?? CARD_BACK;

/** Cadre commun des faces peintes (1664 × 2480). */
export const CARD_RATIO = 1664 / 2480;
