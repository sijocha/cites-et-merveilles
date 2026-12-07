// Catalogue v0.3 des 60 cartes (valeurs provisoires, à régler par simulation)
// On démarre à 0 pièce : en Âge I, une Infrastructure coûte un tour de revenu ou plus.
import type { Age, CardDef, Effect, ResourceBag, Scoring, ScienceSymbol } from '../types/game';

let counter: Record<string, number> = {};
const nextId = (prefix: string) => {
  counter[prefix] = (counter[prefix] ?? 0) + 1;
  return `${prefix}_${String(counter[prefix]).padStart(2, '0')}`;
};

const infra = (name: string, age: Age, coinCost: number, effects: Effect[]): CardDef => ({
  id: nextId('inf'), name, family: 'INFRASTRUCTURE', age, coinCost, resourceCost: {}, effects,
});
const produce = (bag: Partial<ResourceBag>): Effect => ({ kind: 'income', bag });

const military = (name: string, age: Age, coinCost: number, force: number): CardDef => ({
  id: nextId('mil'), name, family: 'MILITARY', age, coinCost,
  resourceCost: age > 1 ? { metal: 1 } : {},
  effects: [{ kind: 'force', amount: force }],
});

const science = (name: string, age: Age, coinCost: number, symbol: ScienceSymbol): CardDef => ({
  id: nextId('sci'), name, family: 'SCIENTIFIC', age, coinCost,
  resourceCost: age > 1 ? { pierre: 1 } : {},
  effects: [], symbol,
});

const prestige = (name: string, age: Age, coinCost: number, scoring: Scoring[]): CardDef => ({
  id: nextId('pre'), name, family: 'PRESTIGE', age, coinCost, resourceCost: { pierre: 1 }, effects: [], scoring,
});

export const CARDS: CardDef[] = [
  // ---- Infrastructures (24)
  infra('Scierie', 1, 3, [produce({ bois: 1 })]),
  infra('Coupe forestière', 1, 3, [produce({ bois: 1 })]),
  infra('Bûcheronnerie', 1, 3, [produce({ bois: 1 })]),
  infra('Mine de fer', 1, 3, [produce({ metal: 1 })]),
  infra('Fonderie', 1, 3, [produce({ metal: 1 })]),
  infra('Puits de minerai', 1, 3, [produce({ metal: 1 })]),
  infra('Taillerie', 1, 3, [produce({ pierre: 1 })]),
  infra('Atelier de sculpteurs', 1, 3, [produce({ pierre: 1 })]),
  infra('Marché couvert', 1, 3, [{ kind: 'income', coins: 1 }]),
  infra('Comptoir', 1, 3, [{ kind: 'income', coins: 1 }]),
  infra('Carrière monumentale', 1, 4, [produce({ bloc: 1 })]),
  infra('Grande scierie', 2, 5, [produce({ bois: 2 })]),
  infra('Haut fourneau', 2, 5, [produce({ metal: 2 })]),
  infra('Forge et bois', 2, 5, [produce({ bois: 1, metal: 1 })]),
  infra('Académie des tailleurs', 2, 5, [produce({ pierre: 2 })]),
  infra('Chantier de blocs', 2, 5, [produce({ bloc: 1 })]),
  infra('Carrière de marbre', 2, 5, [produce({ bloc: 1 })]),
  infra('Atelier des bâtisseurs', 2, 5, [produce({ bloc: 1 })]),
  infra('Guilde des architectes', 2, 5, [{ kind: 'conversion', ratio: 3 }]),
  infra('Grand chantier royal', 3, 6, [produce({ bloc: 2 })]),
  infra('Carrière impériale', 3, 6, [produce({ bloc: 2 })]),
  infra('Chantier naval', 3, 5, [produce({ bloc: 1 })]),
  infra('Entrepôts du port', 3, 5, [produce({ bois: 1, pierre: 1 }), { kind: 'reserveCap', amount: 5 }]),
  infra("Greniers d'État", 3, 5, [produce({ bois: 1, pierre: 1 }), { kind: 'reserveCap', amount: 5 }]),

  // ---- Militaires (14), Force totale 38
  military('Palissade', 1, 2, 1),
  military('Tour de guet', 1, 2, 1),
  military('Milice', 1, 2, 1),
  military('Caserne', 1, 3, 2),
  military('Écuries', 1, 3, 2),
  military('Archerie', 2, 3, 3),
  military('Remparts', 2, 3, 3),
  military('Légion', 2, 3, 3),
  military('Arsenal', 2, 4, 4),
  military('Cavalerie lourde', 2, 4, 4),
  military('Fort', 3, 4, 3),
  military('Machines de siège', 3, 4, 3),
  military('Citadelle', 3, 5, 4),
  military('Armée impériale', 3, 5, 4),

  // ---- Scientifiques (12) : rouage 3, balance 3, astrolabe 2, alambic 2, parchemin 2
  science("Atelier d'horlogerie", 1, 4, 'rouage'),
  science('Observatoire', 1, 4, 'astrolabe'),
  science('Laboratoire', 1, 4, 'alambic'),
  science('Scriptorium', 1, 4, 'parchemin'),
  science('Tribunal', 2, 4, 'balance'),
  science('Mécanistes', 2, 4, 'rouage'),
  science('Distillerie savante', 2, 4, 'alambic'),
  science('Bibliothèque', 2, 4, 'parchemin'),
  science('Cour de justice', 3, 5, 'balance'),
  science('Grand observatoire', 3, 5, 'astrolabe'),
  science('Académie des engrenages', 3, 5, 'rouage'),
  science('Sénat', 3, 6, 'balance'),

  // ---- Prestige (10)
  prestige('Statue du fondateur', 2, 4, [{ kind: 'flat', pv: 4 }]),
  prestige('Thermes publics', 2, 5, [{ kind: 'flat', pv: 5 }]),
  prestige('Forum', 2, 4, [{ kind: 'flat', pv: 2 }, { kind: 'perFamily', family: 'INFRASTRUCTURE', pv: 1 }]),
  prestige('Panthéon', 3, 6, [{ kind: 'flat', pv: 8 }]),
  prestige('Guilde des marchands', 3, 5, [{ kind: 'coinsRate', coinsPerPv: 2 }]),
  prestige('Guilde des stratèges', 3, 5, [{ kind: 'perFamily', family: 'MILITARY', pv: 2 }]),
  prestige('Guilde des savants', 3, 5, [{ kind: 'perFamily', family: 'SCIENTIFIC', pv: 3 }]),
  prestige('Guilde des bâtisseurs', 3, 5, [{ kind: 'perWonderSegment', pv: 3 }]),
  prestige('Arc de triomphe', 3, 5, [{ kind: 'flat', pv: 3 }, { kind: 'perAssaultWon', pv: 2 }]),
  prestige('Palais', 3, 6, [{ kind: 'flat', pv: 7 }]),
];
counter = {};

export const CARDS_BY_ID: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const getCard = (id: string): CardDef => {
  const card = CARDS_BY_ID[id];
  if (!card) throw new Error(`Carte inconnue : ${id}`);
  return card;
};
