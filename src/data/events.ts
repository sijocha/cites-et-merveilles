// Un événement est tiré au début de chaque Âge et s'applique aux deux empires pendant cet Âge.
import type { EventDef } from '../types/game';

export const EVENTS: EventDef[] = [
  {
    id: 'age_d_or',
    name: "Âge d'or",
    story: 'Les récoltes débordent des greniers, les marchands affluent.',
    description: 'Revenu +1 pièce par tour.',
    effects: [{ kind: 'income', coins: 1 }],
  },
  {
    id: 'disette',
    name: 'Disette',
    story: 'Une saison sèche vide les coffres des cités.',
    description: 'Revenu −1 pièce par tour.',
    effects: [{ kind: 'income', coins: -1 }],
  },
  {
    id: 'grands_travaux',
    name: 'Grands travaux',
    story: 'Les bâtisseurs réclament chaque pierre disponible.',
    description: 'Recycler une carte contre des Blocs donne 2 Blocs au lieu de 1.',
    effects: [{ kind: 'recycleBlocBonus', amount: 1 }],
  },
  {
    id: 'tambours',
    name: 'Tambours de guerre',
    story: 'Aux frontières, les armées se massent.',
    description: "Cartes Militaires −1 pièce. L'Assaut de fin d'Âge rapporte deux fois plus de PV.",
    effects: [
      { kind: 'familyDiscount', family: 'MILITARY', amount: 1 },
      { kind: 'assaultPvMultiplier', factor: 2 },
    ],
  },
  {
    id: 'renaissance',
    name: 'Renaissance',
    story: 'Les académies rivalisent de découvertes.',
    description: 'Cartes Scientifiques −1 pièce.',
    effects: [{ kind: 'familyDiscount', family: 'SCIENTIFIC', amount: 1 }],
  },
  {
    id: 'peste',
    name: 'Épidémie',
    story: "La maladie vide les entrepôts et ralentit les chantiers.",
    description: 'Plafond de la réserve courante −3.',
    effects: [{ kind: 'reserveCap', amount: -3 }],
  },
  {
    id: 'treve',
    name: 'Trêve sacrée',
    story: 'Les prêtres imposent la paix entre les empires.',
    description: "Pas de sabotage ni d'Assaut pendant cet Âge.",
    effects: [{ kind: 'noAggression' }],
  },
  {
    id: 'marches',
    name: 'Foires marchandes',
    story: 'Les caravanes achètent tout ce qui se vend.',
    description: 'Recycler une carte contre des pièces rapporte +2 pièces.',
    effects: [{ kind: 'recycleBonus', amount: 2 }],
  },
];

export const getEvent = (id: string): EventDef => {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`Événement inconnu : ${id}`);
  return e;
};
