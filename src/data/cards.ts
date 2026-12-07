// Catalogue v0.4 des 60 cartes : 20 par Âge, toutes utilisées (valeurs provisoires, réglées par simulation).
// Une carte de production donne 1 matériau tout de suite, puis sa production à chaque tour.
import type { Age, CardDef, Effect, ResourceBag, Scoring, ScienceSymbol } from '../types/game';

const counter: Record<string, number> = {};
const nextId = (prefix: string) => {
  counter[prefix] = (counter[prefix] ?? 0) + 1;
  return `${prefix}_${String(counter[prefix]).padStart(2, '0')}`;
};

const firstOf = (bag: Partial<ResourceBag>): Partial<ResourceBag> => {
  const [r] = Object.keys(bag) as (keyof ResourceBag)[];
  return r ? { [r]: 1 } : {};
};

/** Bâtiment de production : 1 matériau tout de suite, puis la production chaque tour. */
const prod = (name: string, age: Age, coinCost: number, bag: Partial<ResourceBag>, extra: Effect[] = []): CardDef => ({
  id: nextId('inf'), name, family: 'INFRASTRUCTURE', age, coinCost, resourceCost: {},
  effects: [{ kind: 'resources', bag: firstOf(bag) }, { kind: 'income', bag }, ...extra],
});
const infra = (name: string, age: Age, coinCost: number, effects: Effect[]): CardDef => ({
  id: nextId('inf'), name, family: 'INFRASTRUCTURE', age, coinCost, resourceCost: {}, effects,
});
const military = (name: string, age: Age, coinCost: number, force: number, raid = 0): CardDef => ({
  id: nextId('mil'), name, family: 'MILITARY', age, coinCost,
  resourceCost: age > 1 ? { bois: 1 } : {},
  effects: [{ kind: 'force', amount: force }, ...(raid ? [{ kind: 'raid', amount: raid } as Effect] : [])],
});
const science = (name: string, age: Age, coinCost: number, symbol: ScienceSymbol): CardDef => ({
  id: nextId('sci'), name, family: 'SCIENTIFIC', age, coinCost,
  resourceCost: age === 3 ? { verre: 1 } : age === 2 ? { argile: 1 } : {},
  effects: [], symbol,
});
const prestige = (name: string, age: Age, coinCost: number, scoring: Scoring[]): CardDef => ({
  id: nextId('pre'), name, family: 'PRESTIGE', age, coinCost, resourceCost: { pierre: 1 }, effects: [], scoring,
});

export const CARDS: CardDef[] = [
  // ===== Âge I (20) : 11 production, 5 militaires, 4 sciences
  prod('Scierie', 1, 3, { bois: 1 }),
  prod('Coupe forestière', 1, 3, { bois: 1 }),
  prod('Bûcheronnerie', 1, 3, { bois: 1 }),
  prod('Glaisière', 1, 3, { argile: 1 }),
  prod('Fosse d’argile', 1, 3, { argile: 1 }),
  prod('Tuilerie', 1, 3, { argile: 1 }),
  prod('Carrière', 1, 3, { pierre: 1 }),
  prod('Taillerie', 1, 3, { pierre: 1 }),
  prod('Mine de grès', 1, 3, { pierre: 1 }),
  prod('Chantier mixte', 1, 4, { bois: 1, pierre: 1 }),
  infra('Marché couvert', 1, 3, [{ kind: 'income', coins: 1 }]),
  military('Palissade', 1, 2, 1),
  military('Tour de guet', 1, 2, 1),
  military('Milice', 1, 3, 2),
  military('Pillards', 1, 3, 1, 2),
  military('Caserne', 1, 3, 2),
  science("Atelier d'horlogerie", 1, 5, 'rouage'),
  science('Observatoire', 1, 5, 'astrolabe'),
  science('Fonderie savante', 1, 5, 'rouage'),
  science('Scriptorium', 1, 5, 'parchemin'),

  // ===== Âge II (20) : 8 production, 5 militaires, 4 sciences, 3 prestige
  prod('Verrerie', 2, 4, { verre: 1 }),
  prod('Four à verre', 2, 4, { verre: 1 }),
  prod('Souffleurs de verre', 2, 5, { verre: 1, argile: 1 }),
  prod('Grande scierie', 2, 5, { bois: 2 }),
  prod('Briqueterie', 2, 5, { argile: 2 }),
  prod('Grande carrière', 2, 5, { pierre: 2 }),
  infra('Caravansérail', 2, 4, [{ kind: 'income', coins: 1 }, { kind: 'buyDiscount', amount: 1 }]),
  infra('Entrepôts', 2, 4, [{ kind: 'stockCap', amount: 4 }, { kind: 'resources', bag: { bois: 1, argile: 1, pierre: 1 } }]),
  military('Archerie', 2, 3, 2),
  military('Remparts', 2, 3, 2),
  military('Incendiaires', 2, 4, 1, 2),
  military('Arsenal', 2, 4, 3),
  military('Cavalerie lourde', 2, 5, 3),
  science('Planétarium', 2, 5, 'astrolabe'),
  science('Mécanistes', 2, 5, 'rouage'),
  science('Distillerie savante', 2, 5, 'alambic'),
  science('Bibliothèque', 2, 5, 'parchemin'),
  prestige('Statue du fondateur', 2, 4, [{ kind: 'flat', pv: 4 }]),
  prestige('Thermes publics', 2, 5, [{ kind: 'flat', pv: 5 }]),
  prestige('Forum', 2, 4, [{ kind: 'flat', pv: 2 }, { kind: 'perFamily', family: 'INFRASTRUCTURE', pv: 1 }]),

  // ===== Âge III (20) : 5 production, 4 militaires, 4 sciences, 7 prestige
  prod('Marbrière', 3, 5, { marbre: 1 }),
  prod('Carrière de marbre', 3, 5, { marbre: 1 }),
  prod('Marbrerie royale', 3, 6, { marbre: 1, verre: 1 }),
  prod('Ateliers impériaux', 3, 5, { verre: 1, pierre: 1 }),
  infra('Port marchand', 3, 5, [{ kind: 'income', coins: 2 }]),
  military('Fort', 3, 4, 2),
  military('Machines de siège', 3, 5, 2, 3),
  military('Citadelle', 3, 5, 3),
  military('Armée impériale', 3, 6, 4),
  science('Cour de justice', 3, 7, 'balance'),
  science('Grand observatoire', 3, 5, 'astrolabe'),
  science('Laboratoire royal', 3, 5, 'alambic'),
  science('Sénat', 3, 7, 'balance'),
  prestige('Panthéon', 3, 6, [{ kind: 'flat', pv: 8 }]),
  prestige('Guilde des marchands', 3, 5, [{ kind: 'coinsRate', coinsPerPv: 2 }]),
  prestige('Guilde des stratèges', 3, 5, [{ kind: 'perFamily', family: 'MILITARY', pv: 2 }]),
  prestige('Guilde des savants', 3, 5, [{ kind: 'perFamily', family: 'SCIENTIFIC', pv: 3 }]),
  prestige('Guilde des bâtisseurs', 3, 5, [{ kind: 'perWonderStep', pv: 1 }]),
  prestige('Arc de triomphe', 3, 5, [{ kind: 'flat', pv: 3 }, { kind: 'perAssaultWon', pv: 2 }]),
  prestige('Palais', 3, 6, [{ kind: 'flat', pv: 7 }]),
];

export const CARDS_BY_ID: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const getCard = (id: string): CardDef => {
  const card = CARDS_BY_ID[id];
  if (!card) throw new Error(`Carte inconnue : ${id}`);
  return card;
};
