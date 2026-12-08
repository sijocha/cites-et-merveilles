// Prologue : le parcours de l'architecte. Chaque joueur choisit 1 origine parmi 2.
import type { OriginDef } from '../types/game';

export const ORIGINS: OriginDef[] = [
  {
    id: 'marchand',
    name: 'Fils de marchand',
    story: 'Tu as grandi entre les étals et les caravanes.',
    description: '+6 pièces pour commencer.',
    effects: [{ kind: 'coins', amount: 6 }],
  },
  {
    id: 'maitre_oeuvre',
    name: "Maître d'œuvre",
    story: 'Tu as appris sur les chantiers, les mains dans la pierre.',
    description: '1 Bois, 1 Argile, 1 Pierre et 1 pièce pour commencer, puis +1 Bois par tour.',
    effects: [
      { kind: 'coins', amount: 1 },
      { kind: 'resources', bag: { bois: 1, argile: 1, pierre: 1 } },
      { kind: 'income', bag: { bois: 1 } },
    ],
  },
  {
    id: 'stratege',
    name: 'Ancien stratège',
    story: 'Avant de bâtir, tu as commandé des armées.',
    description: '+2 de Force et +1 pièce.',
    effects: [
      { kind: 'force', amount: 2 },
      { kind: 'coins', amount: 1 },
    ],
  },
];

export const getOrigin = (id: string): OriginDef => {
  const o = ORIGINS.find((x) => x.id === id);
  if (!o) throw new Error(`Origine inconnue : ${id}`);
  return o;
};
