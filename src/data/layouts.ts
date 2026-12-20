// Dispositions du marché : une forme originale par Âge, 24 cartes chacune.
// Rangée 0 = la plus éloignée (haut de l'écran) ; la dernière rangée est devant le joueur et prenable d'emblée.
// Principe (20/12, JONATHAN) : peu de cartes prenables au départ (3 à l'Âge I, 2 aux Âges II et III), puis le choix
// s'élargit à mesure que les cartes de devant partent, avant de se resserrer en fin d'Âge. 5 rangées à l'Âge I, 6 ensuite.
// Position x en demi-largeurs de carte : une carte recouvre celles de la rangée précédente qui se chevauchent (|dx| < 2).
// Deux rangées voisines à la même position forment une pile : la carte du dessous ne se libère qu'avec celle du dessus.
import type { Age } from '../types/game';

export interface LayoutDef {
  name: string;
  description: string;
  /** Positions x de chaque rangée, de la plus éloignée à la plus proche. */
  rows: number[][];
  /**
   * Motif de cartes visibles (o) et cachées (x), une chaîne par rangée, une lettre par carte.
   * Sans motif : rangées alternées. La rangée de devant est toujours visible (cartes prenables).
   */
  faces?: string[];
}

const row = (...xs: number[]) => xs;

export const LAYOUTS: Record<Age, LayoutDef[]> = {
  1: [
    {
      name: 'Le Rempart',
      description: 'Trois tours devant toi ; derrière, le mur s\'élargit à chaque carte prise.',
      rows: [row(4, 8), row(1, 3, 5, 7, 9, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(2, 6, 10)],
      faces: ['oo', 'xxxxxx', 'ooooooo', 'xoxxox', 'ooo'],
    },
    {
      name: 'Le Rempart crénelé',
      description: 'Trois créneaux écartés qui ouvrent chacun deux cartes.',
      rows: [row(2, 10), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(0, 2, 5, 7, 10, 12), row(1, 6, 11)],
      faces: ['xx', 'ooooooo', 'xoxxox', 'xxxxxx', 'ooo'],
    },
  ],
  2: [
    {
      name: "L'Arche",
      description: 'Deux piliers étroits portent une large voûte, fermée par sa clé.',
      rows: [row(6), row(1, 5, 7, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(2, 4, 8, 10), row(3, 9)],
      faces: ['o', 'xxxx', 'ooxxxoo', 'xoxxox', 'oxxo', 'oo'],
    },
    {
      name: "L'Arche brisée",
      description: 'Une voûte sur deux piliers décalés : un côté s\'ouvre plus vite que l\'autre.',
      rows: [row(6), row(1, 3, 5, 7, 10, 12), row(0, 2, 4, 6, 9, 11), row(1, 3, 5, 8, 10), row(2, 4, 7, 9), row(3, 8)],
      faces: ['x', 'oxoxox', 'xxooxx', 'oxxxo', 'xoox', 'oo'],
    },
  ],
  3: [
    {
      name: 'La Tour',
      description: 'Une tour haute qui part de deux cartes et s\'évase jusqu\'à sa couronne.',
      rows: [row(0, 3, 6, 9, 12), row(1, 3, 5, 7, 9, 11), row(2, 4, 6, 8, 10), row(3, 5, 7, 9), row(4, 8), row(5, 7)],
      faces: ['ooooo', 'xxxxxx', 'oxoxo', 'xxxx', 'oo', 'oo'],
    },
    {
      name: 'La Tour jumelle',
      description: 'Deux piles écartées, les tours, qui se rejoignent au fond sous trois flèches.',
      rows: [row(1, 6, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(2, 4, 8, 10), row(3, 9), row(3, 9)],
      faces: ['xox', 'oxxoxxo', 'xoxxox', 'oxxo', 'xx', 'oo'],
    },
  ],
};

export const layoutSize = (l: LayoutDef) => l.rows.reduce((s, r) => s + r.length, 0);
