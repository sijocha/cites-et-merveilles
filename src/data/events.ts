// Un événement est tiré au début de chaque Âge et s'applique aux deux empires pendant cet Âge.
import type { EventDef } from '../types/game';

export const EVENTS: EventDef[] = [
  {
    id: 'age_d_or',
    name: "Âge d'or",
    story: 'Les récoltes débordent des greniers, les marchands affluent.',
    description: 'Le revenu rapporte 1 pièce de plus par tour.',
    effects: [{ kind: 'income', coins: 1 }],
  },
  {
    id: 'disette',
    name: 'Disette',
    story: 'Une saison sèche vide les coffres des cités.',
    description: 'Le revenu rapporte 1 pièce de moins par tour.',
    effects: [{ kind: 'income', coins: -1 }],
  },
  {
    id: 'grands_travaux',
    name: 'Grands travaux',
    story: 'Les bâtisseurs réclament chaque pierre disponible.',
    description: 'Acheter un matériau coûte 1 pièce de moins.',
    effects: [{ kind: 'buyDiscount', amount: 1 }],
  },
  {
    id: 'tambours',
    name: 'Tambours de guerre',
    story: 'Aux frontières, les armées se massent.',
    description: "Les cartes Militaires coûtent 1 pièce de moins. L'Assaut de fin d'Âge rapporte deux fois plus de PV.",
    effects: [
      { kind: 'familyDiscount', family: 'MILITARY', amount: 1 },
      { kind: 'assaultPvMultiplier', factor: 2 },
    ],
  },
  {
    id: 'renaissance',
    name: 'Renaissance',
    story: 'Les académies rivalisent de découvertes.',
    description: 'Les cartes Scientifiques coûtent 1 pièce de moins.',
    effects: [{ kind: 'familyDiscount', family: 'SCIENTIFIC', amount: 1 }],
  },
  {
    id: 'peste',
    name: 'Épidémie',
    story: "La maladie vide les entrepôts et ralentit les chantiers.",
    description: 'Le stock de matériaux contient 3 places de moins.',
    effects: [{ kind: 'stockCap', amount: -3 }],
  },
  {
    id: 'treve',
    name: 'Trêve sacrée',
    story: 'Les prêtres imposent la paix entre les empires.',
    description: "Ni sabotage, ni raid, ni Assaut pendant cet Âge.",
    effects: [{ kind: 'noAggression' }],
  },
  {
    id: 'marches',
    name: 'Foires marchandes',
    story: 'Les caravanes achètent tout ce qui se vend.',
    description: 'Vendre une carte rapporte 2 pièces de plus.',
    effects: [{ kind: 'sellBonus', amount: 2 }],
  },
];

export const getEvent = (id: string): EventDef => {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`Événement inconnu : ${id}`);
  return e;
};
