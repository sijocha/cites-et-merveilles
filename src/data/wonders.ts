// Gabarit commun : 6 à 9 étapes, 22 PV au total, 3 grandes étapes (sacrifice d'une carte).
// Le Verre n'apparaît qu'à partir de l'Âge II et le Marbre à l'Âge III : la fin d'une merveille se joue en Âge III.
import type { WonderDef } from '../types/game';

export const WONDER_BUDGET = { pv: 22, minSteps: 6, maxSteps: 9, majorSteps: 3 } as const;

export const WONDERS: WonderDef[] = [
  {
    id: 'colosse',
    name: 'Le Colosse de Granit',
    description: 'Peu d’étapes, mais lourdes en Pierre et en Marbre.',
    steps: [
      { name: 'Fondations', recipe: { pierre: 3, bois: 1 }, pv: 2, major: true },
      { name: 'Socle', recipe: { pierre: 2, argile: 2 }, pv: 2 },
      { name: 'Jambes', recipe: { pierre: 3, verre: 1 }, pv: 3 },
      { name: 'Cœur de bronze', recipe: { verre: 2, pierre: 2, bois: 1 }, pv: 4, major: true },
      { name: 'Épaules', recipe: { pierre: 3, marbre: 1 }, pv: 4 },
      { name: 'Couronnement', recipe: { marbre: 3, verre: 2 }, pv: 7, major: true },
    ],
  },
  {
    id: 'jardins',
    name: 'Les Jardins Suspendus',
    description: 'Beaucoup de petites étapes de Bois et d’Argile.',
    steps: [
      { name: 'Fondations', recipe: { bois: 2, argile: 1 }, pv: 1, major: true },
      { name: 'Terrasse basse', recipe: { argile: 2, bois: 1 }, pv: 2 },
      { name: 'Canaux', recipe: { bois: 2, pierre: 1 }, pv: 2 },
      { name: 'Cœur des jardins', recipe: { argile: 2, verre: 1, bois: 1 }, pv: 3, major: true },
      { name: 'Serres', recipe: { verre: 2, argile: 1 }, pv: 2 },
      { name: 'Terrasse haute', recipe: { bois: 2, argile: 2 }, pv: 3 },
      { name: 'Fontaine', recipe: { marbre: 1, verre: 2 }, pv: 3 },
      { name: 'Couronnement', recipe: { marbre: 2, argile: 2, bois: 1 }, pv: 6, major: true },
    ],
  },
  {
    id: 'necropole',
    name: 'La Nécropole Astrale',
    description: 'Avide de Verre et de Pierre, peu de Bois.',
    steps: [
      { name: 'Fondations', recipe: { pierre: 2, argile: 1 }, pv: 2, major: true },
      { name: 'Allée des tombeaux', recipe: { pierre: 2, bois: 1 }, pv: 2 },
      { name: 'Coupole', recipe: { verre: 1, pierre: 2 }, pv: 3 },
      { name: 'Cœur astral', recipe: { verre: 2, pierre: 2 }, pv: 3, major: true },
      { name: 'Observatoire', recipe: { verre: 1, argile: 2 }, pv: 3 },
      { name: 'Obélisque', recipe: { marbre: 2, verre: 1 }, pv: 3 },
      { name: 'Couronnement', recipe: { marbre: 2, pierre: 2, verre: 1 }, pv: 6, major: true },
    ],
  },
  {
    id: 'phare',
    name: 'Le Grand Phare Éternel',
    description: 'Neuf petites étapes, tous les matériaux.',
    steps: [
      { name: 'Fondations', recipe: { bois: 2, pierre: 1 }, pv: 1, major: true },
      { name: 'Quai', recipe: { argile: 1, pierre: 1, bois: 1 }, pv: 2 },
      { name: 'Base', recipe: { pierre: 2, argile: 1 }, pv: 2 },
      { name: 'Escalier', recipe: { argile: 2, bois: 1 }, pv: 2 },
      { name: 'Cœur du phare', recipe: { verre: 1, pierre: 2, bois: 1 }, pv: 3, major: true },
      { name: 'Lanterne', recipe: { verre: 2, argile: 1 }, pv: 3 },
      { name: 'Galerie', recipe: { verre: 1, bois: 2 }, pv: 2 },
      { name: 'Miroir', recipe: { marbre: 1, pierre: 2 }, pv: 3 },
      { name: 'Couronnement', recipe: { marbre: 2, verre: 1, argile: 1, bois: 1 }, pv: 4, major: true },
    ],
  },
];

export const getWonder = (id: string): WonderDef => {
  const w = WONDERS.find((x) => x.id === id);
  if (!w) throw new Error(`Merveille inconnue : ${id}`);
  return w;
};
