// Catalogue v0.5 des 72 cartes : 24 par Âge, toutes utilisées (valeurs provisoires, réglées par simulation).
// Une carte de production rapporte à partir du tour suivant.
import type { Age, CardDef, Effect, ResourceBag, Scoring, ScienceSymbol } from '../types/game';

const counter: Record<string, number> = {};
const nextId = (prefix: string) => {
  counter[prefix] = (counter[prefix] ?? 0) + 1;
  return `${prefix}_${String(counter[prefix]).padStart(2, '0')}`;
};

/** Bâtiment de production : sa production arrive à chaque tour, à partir du tour suivant. */
const prod = (name: string, age: Age, coinCost: number, bag: Partial<ResourceBag>, extra: Effect[] = []): CardDef => ({
  id: nextId('inf'), name, family: 'INFRASTRUCTURE', age, coinCost, resourceCost: {},
  effects: [{ kind: 'income', bag }, ...extra],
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

/** Chaînage (comme dans 7 Wonders) : la carte devient gratuite pour qui a bâti la carte nommée à un Âge précédent. */
const chain = (card: CardDef, from: string): CardDef => ({ ...card, chainFrom: from });

export const CARDS: CardDef[] = [
  // ===== Âge I (24) : 11 production, 6 militaires, 3 sciences (20/12 : chaque symbole sur 2 cartes d'Âges différents :
  // rouage et parchemin en I et II, alambic et astrolabe en II et III, balance en I et III)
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
  science('Scriptorium', 1, 5, 'parchemin'),
  science('Tribunal', 1, 5, 'balance'),
  infra('Grenier', 1, 3, [{ kind: 'stockCap', amount: 3 }]),
  prestige('Autel des bâtisseurs', 1, 3, [{ kind: 'flat', pv: 2 }]),
  military('Éclaireurs', 1, 2, 1),
  infra('Comptoir', 1, 3, [{ kind: 'income', coins: 1 }]),
  prestige('Stèle des ancêtres', 1, 3, [{ kind: 'flat', pv: 2 }]),

  // ===== Âge II (24) : 8 production, 5 militaires, 4 sciences, 3 prestige
  prod('Verrerie', 2, 4, { verre: 1 }),
  prod('Four à verre', 2, 4, { verre: 1 }),
  prod('Souffleurs de verre', 2, 5, { verre: 1, argile: 1 }),
  chain(prod('Grande scierie', 2, 5, { bois: 2 }), 'Scierie'),
  chain(prod('Briqueterie', 2, 5, { argile: 2 }), 'Glaisière'),
  chain(prod('Grande carrière', 2, 5, { pierre: 2 }), 'Carrière'),
  chain(infra('Caravansérail', 2, 4, [{ kind: 'income', coins: 1 }, { kind: 'buyDiscount', amount: 1 }]), 'Marché couvert'),
  infra('Entrepôts', 2, 4, [{ kind: 'stockCap', amount: 4 }, { kind: 'resources', bag: { bois: 1, argile: 1, pierre: 1 } }]),
  military('Archerie', 2, 3, 2),
  chain(military('Remparts', 2, 3, 2), 'Palissade'),
  military('Incendiaires', 2, 4, 1, 2),
  chain(military('Arsenal', 2, 4, 2), 'Caserne'),
  chain(military('Cavalerie lourde', 2, 4, 2), 'Éclaireurs'),
  science('Planétarium', 2, 5, 'astrolabe'),
  chain(science('Mécanistes', 2, 5, 'rouage'), "Atelier d'horlogerie"),
  science('Distillerie savante', 2, 5, 'alambic'),
  chain(science('Bibliothèque', 2, 5, 'parchemin'), 'Scriptorium'),
  infra('Halle aux grains', 2, 4, [{ kind: 'income', coins: 1 }]),
  military('Tour de siège', 2, 4, 2),
  prod('Atelier de vitrail', 2, 4, { verre: 1 }),
  chain(prestige('Aqueduc', 2, 4, [{ kind: 'flat', pv: 3 }]), 'Autel des bâtisseurs'),
  chain(prestige('Statue du fondateur', 2, 4, [{ kind: 'flat', pv: 4 }]), 'Stèle des ancêtres'),
  prestige('Thermes publics', 2, 5, [{ kind: 'flat', pv: 5 }]),
  prestige('Forum', 2, 4, [{ kind: 'flat', pv: 2 }, { kind: 'perFamily', family: 'INFRASTRUCTURE', pv: 1 }]),

  // ===== Âge III (24) : 5 production, 4 militaires, 4 sciences, 7 prestige
  prod('Marbrière', 3, 5, { marbre: 1 }),
  chain(prod('Carrière de marbre', 3, 5, { marbre: 1 }), 'Grande carrière'),
  chain(prod('Marbrerie royale', 3, 6, { marbre: 1, verre: 1 }), 'Souffleurs de verre'),
  prod('Ateliers impériaux', 3, 5, { verre: 1, pierre: 1 }),
  chain(infra('Port marchand', 3, 5, [{ kind: 'income', coins: 2 }]), 'Caravansérail'),
  chain(military('Fort', 3, 4, 2), 'Remparts'),
  military('Machines de siège', 3, 5, 2, 3),
  chain(military('Citadelle', 3, 5, 3), 'Arsenal'),
  military('Armée impériale', 3, 6, 4),
  chain(science('Cour de justice', 3, 7, 'balance'), 'Tribunal'),
  chain(science('Grand observatoire', 3, 5, 'astrolabe'), 'Planétarium'),
  chain(science('Laboratoire royal', 3, 5, 'alambic'), 'Distillerie savante'),
  chain(prestige('Basilique', 3, 6, [{ kind: 'flat', pv: 6 }]), 'Thermes publics'),
  chain(prestige('Panthéon', 3, 6, [{ kind: 'flat', pv: 8 }]), 'Statue du fondateur'),
  prestige('Guilde des marchands', 3, 5, [{ kind: 'coinsRate', coinsPerPv: 2 }]),
  prestige('Guilde des stratèges', 3, 5, [{ kind: 'perFamily', family: 'MILITARY', pv: 2 }]),
  prestige('Guilde des savants', 3, 5, [{ kind: 'perFamily', family: 'SCIENTIFIC', pv: 3 }]),
  prestige('Guilde des bâtisseurs', 3, 5, [{ kind: 'perWonderStep', pv: 1 }]),
  prestige('Arc de triomphe', 3, 5, [{ kind: 'flat', pv: 3 }, { kind: 'perAssaultWon', pv: 2 }]),
  chain(prestige('Palais', 3, 6, [{ kind: 'flat', pv: 7 }]), 'Forum'),
  chain(prestige('Jardins royaux', 3, 5, [{ kind: 'flat', pv: 5 }]), 'Aqueduc'),
  military('Garde prétorienne', 3, 5, 2),
  military('Légion', 3, 5, 2),
  prod('Carrière impériale', 3, 5, { marbre: 1 }),
];

export const CARDS_BY_ID: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const getCard = (id: string): CardDef => {
  const card = CARDS_BY_ID[id];
  if (!card) throw new Error(`Carte inconnue : ${id}`);
  return card;
};
