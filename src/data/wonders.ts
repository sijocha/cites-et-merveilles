// Les merveilles se bâtissent comme un plan, pas comme une pile : chaque étape a ses prérequis.
// On peut monter un côté puis l'autre (pied gauche, pied droit, jambe…), et une étape ne s'ouvre
// que lorsque celles qui la portent sont achevées.
// Gabarit : 7 à 9 étapes, 24 PV, 2 ou 3 grandes étapes ✦ (sacrifice d'une carte).
// Le Verre n'existe qu'à partir de l'Âge II et le Marbre à l'Âge III : la fin d'une merveille se joue en Âge III.
// cell = [colonne 0–2, rangée depuis le bas, largeur en colonnes] pour le dessin.
import type { WonderDef } from '../types/game';

export const WONDER_BUDGET = { pv: 24, minSteps: 7, maxSteps: 9, minMajor: 2, maxMajor: 3 } as const;

export const WONDERS: WonderDef[] = [
  {
    id: 'colosse',
    name: 'Le Colosse de Granit',
    story: 'Debout face à la mer, il verra venir les flottes ennemies avant tous les guetteurs de l’empire.',
    description: 'Un géant de granit au-dessus de la rivière : deux fondations, deux jambes, le torse, l’arc et le flambeau, la tête couronnée.',
    steps: [
      { name: 'Fondation gauche', recipe: { pierre: 3, bois: 1 }, pv: 1, requires: [], cell: [0, 0, 1] },
      { name: 'Fondation droite', recipe: { pierre: 3, argile: 1 }, pv: 1, requires: [], cell: [2, 0, 1] },
      { name: 'Jambe gauche', recipe: { pierre: 3, argile: 1 }, pv: 2, requires: [0], cell: [0, 1, 1] },
      { name: 'Jambe droite', recipe: { pierre: 3, bois: 1 }, pv: 2, requires: [1], cell: [2, 1, 1] },
      { name: 'Torse', recipe: { verre: 2, pierre: 3, bois: 2 }, pv: 4, major: true, requires: [2, 3], cell: [0, 2, 3] },
      { name: 'Bras gauche à l’arc', recipe: { pierre: 2, verre: 1, argile: 1 }, pv: 3, requires: [4], cell: [0, 3, 1] },
      { name: 'Bras droit au flambeau', recipe: { pierre: 2, marbre: 1, bois: 1 }, pv: 3, requires: [4], cell: [2, 3, 1] },
      { name: 'Tête couronnée', recipe: { marbre: 3, verre: 2 }, pv: 8, major: true, requires: [5, 6], cell: [1, 4, 1] },
    ],
  },
  {
    id: 'jardins',
    name: 'Les Jardins Suspendus',
    story: 'Une montagne de verdure au milieu du désert, offerte par un roi à la reine qui regrettait ses collines.',
    description: 'Une pyramide de terrasses à arcades, ses escaliers, ses eaux et ses jardins, couronnée d’une rotonde.',
    steps: [
      { name: 'Terrasse basse ouest', recipe: { argile: 3, bois: 1 }, pv: 1, requires: [], cell: [0, 0, 1] },
      { name: 'Terrasse basse est', recipe: { bois: 3, argile: 1 }, pv: 1, requires: [], cell: [2, 0, 1] },
      { name: 'Canaux', recipe: { bois: 2, pierre: 2, argile: 1 }, pv: 3, major: true, requires: [0, 1], cell: [0, 1, 3] },
      { name: 'Terrasse haute ouest', recipe: { argile: 3, verre: 1 }, pv: 2, requires: [2], cell: [0, 2, 1] },
      { name: 'Terrasse haute est', recipe: { bois: 3, verre: 1 }, pv: 2, requires: [2], cell: [2, 2, 1] },
      { name: 'Les eaux', recipe: { verre: 2, argile: 2 }, pv: 3, requires: [3], cell: [0, 3, 1] },
      { name: 'La végétation', recipe: { marbre: 1, verre: 1, bois: 2 }, pv: 3, requires: [4], cell: [2, 3, 1] },
      { name: 'Couronnement', recipe: { marbre: 2, argile: 2, bois: 2 }, pv: 9, major: true, requires: [5, 6], cell: [1, 4, 1] },
    ],
  },
  {
    id: 'necropole',
    name: 'La Nécropole Astrale',
    story: 'Là où dorment les rois, les astronomes lisent le ciel à travers le verre de la grande coupole.',
    description: 'Deux allées de tombeaux mènent au temple astral, gardé par deux obélisques et coiffé du dôme.',
    steps: [
      { name: 'Fondations', recipe: { pierre: 3, argile: 2 }, pv: 2, major: true, requires: [], cell: [0, 0, 3] },
      { name: 'Allée nord', recipe: { pierre: 3, bois: 1 }, pv: 2, requires: [0], cell: [0, 1, 1] },
      { name: 'Allée sud', recipe: { pierre: 2, argile: 2 }, pv: 2, requires: [0], cell: [2, 1, 1] },
      { name: 'Cœur astral', recipe: { verre: 2, pierre: 3 }, pv: 4, requires: [1, 2], cell: [0, 2, 3] },
      { name: 'Obélisque est', recipe: { verre: 1, pierre: 2, marbre: 1 }, pv: 3, requires: [3], cell: [0, 3, 1] },
      { name: 'Obélisque ouest', recipe: { verre: 2, argile: 2 }, pv: 3, requires: [3], cell: [2, 3, 1] },
      { name: 'Couronnement', recipe: { marbre: 2, pierre: 2, verre: 1 }, pv: 8, major: true, requires: [4, 5], cell: [1, 4, 1] },
    ],
  },
  {
    id: 'phare',
    name: 'Le Grand Phare Éternel',
    story: 'Sa flamme guide les navires à des lieues, et son miroir, dit-on, peut enflammer une voile.',
    description: 'Un quai, deux môles, la tour carrée, la tour octogonale, les galeries et la lanterne.',
    steps: [
      { name: 'Quai', recipe: { bois: 3, pierre: 2 }, pv: 2, major: true, requires: [], cell: [0, 0, 3] },
      { name: 'Môle est', recipe: { pierre: 3, argile: 1 }, pv: 2, requires: [0], cell: [0, 1, 1] },
      { name: 'Môle ouest', recipe: { argile: 2, bois: 1 }, pv: 1, requires: [0], cell: [2, 1, 1] },
      { name: 'Escalier', recipe: { bois: 2, argile: 2 }, pv: 2, requires: [0], cell: [1, 1, 1] },
      { name: 'Base de la tour', recipe: { pierre: 2, argile: 2 }, pv: 2, requires: [1, 2], cell: [0, 2, 3] },
      { name: 'Fût de la tour', recipe: { verre: 2, pierre: 2, bois: 1 }, pv: 4, requires: [3, 4], cell: [1, 3, 1] },
      { name: 'Tour octogonale', recipe: { verre: 1, bois: 2 }, pv: 2, requires: [5], cell: [0, 4, 1] },
      { name: 'Galeries', recipe: { marbre: 1, pierre: 1, verre: 1 }, pv: 3, requires: [5], cell: [2, 4, 1] },
      { name: 'Lanterne', recipe: { marbre: 2, verre: 2, argile: 1 }, pv: 6, major: true, requires: [6, 7], cell: [1, 5, 1] },
    ],
  },
];

export const getWonder = (id: string): WonderDef => {
  const w = WONDERS.find((x) => x.id === id);
  if (!w) throw new Error(`Merveille inconnue : ${id}`);
  return w;
};
