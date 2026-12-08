// Dispositions du marché : une forme originale par Âge, 24 cartes chacune.
// Rangée 0 = la plus éloignée (haut de l'écran) ; la dernière rangée est devant le joueur et prenable d'emblée.
// Cinq rangées au plus, pour tenir en hauteur sur un téléphone en paysage.
// Position x en demi-largeurs de carte : une carte recouvre celles de la rangée précédente qui se chevauchent (|dx| < 2).
import type { Age } from '../types/game';

export interface LayoutDef {
  name: string;
  description: string;
  /** Positions x de chaque rangée, de la plus éloignée à la plus proche. */
  rows: number[][];
}

const row = (...xs: number[]) => xs;

export const LAYOUTS: Record<Age, LayoutDef[]> = {
  1: [
    {
      name: 'Le Rempart',
      description: 'Large et bas : beaucoup de choix dès le départ.',
      rows: [row(1, 3, 5, 7, 9, 11), row(2, 4, 6, 8, 10), row(1, 3, 5, 7, 9, 11), row(0, 2, 4, 6, 8, 10, 12)],
    },
    {
      name: 'Le Rempart crénelé',
      description: 'Large et bas, avec des créneaux.',
      rows: [row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 5, 7, 11)],
    },
  ],
  2: [
    {
      name: "L'Arche",
      description: 'Deux piliers reliés par une voûte : il faut choisir son côté.',
      rows: [row(1, 3, 5, 7, 9, 11), row(0, 2, 10, 12), row(1, 3, 9, 11), row(0, 2, 10, 12), row(1, 3, 5, 7, 9, 11)],
    },
    {
      name: "L'Arche brisée",
      description: 'Une voûte haute sur deux piliers inégaux.',
      rows: [row(2, 4, 6, 8, 10), row(1, 3, 9, 11), row(0, 2, 10, 12), row(1, 3, 9, 11), row(1, 3, 5, 7, 9, 11, 13)],
    },
  ],
  3: [
    {
      name: 'La Tour',
      description: 'Une tour couronnée qui se resserre vers toi : peu de choix, beaucoup de cartes cachées.',
      rows: [row(1, 3, 5, 7, 9, 11), row(2, 4, 6, 8, 10), row(3, 5, 7, 9), row(2, 4, 6, 8, 10), row(3, 5, 7, 9)],
    },
    {
      name: 'La Tour jumelle',
      description: 'Deux tours qui se rejoignent à la base.',
      rows: [row(1, 3, 9, 11), row(0, 2, 4, 8, 10, 12), row(1, 3, 9, 11), row(0, 2, 4, 8, 10, 12), row(3, 5, 7, 9)],
    },
  ],
};

export const layoutSize = (l: LayoutDef) => l.rows.reduce((s, r) => s + r.length, 0);
