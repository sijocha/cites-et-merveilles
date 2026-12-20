// Fichier généré par scripts/bundle-engine.mjs : ne pas modifier à la main.

// src/data/cards.ts
var counter = {};
var nextId = (prefix) => {
  counter[prefix] = (counter[prefix] ?? 0) + 1;
  return `${prefix}_${String(counter[prefix]).padStart(2, "0")}`;
};
var prod = (name, age, coinCost, bag, extra = []) => ({
  id: nextId("inf"),
  name,
  family: "INFRASTRUCTURE",
  age,
  coinCost,
  resourceCost: {},
  effects: [{ kind: "income", bag }, ...extra]
});
var infra = (name, age, coinCost, effects) => ({
  id: nextId("inf"),
  name,
  family: "INFRASTRUCTURE",
  age,
  coinCost,
  resourceCost: {},
  effects
});
var military = (name, age, coinCost, force, raid = 0) => ({
  id: nextId("mil"),
  name,
  family: "MILITARY",
  age,
  coinCost,
  resourceCost: age > 1 ? { bois: 1 } : {},
  effects: [{ kind: "force", amount: force }, ...raid ? [{ kind: "raid", amount: raid }] : []]
});
var science = (name, age, coinCost, symbol) => ({
  id: nextId("sci"),
  name,
  family: "SCIENTIFIC",
  age,
  coinCost,
  resourceCost: age === 3 ? { verre: 1 } : age === 2 ? { argile: 1 } : {},
  effects: [],
  symbol
});
var prestige = (name, age, coinCost, scoring) => ({
  id: nextId("pre"),
  name,
  family: "PRESTIGE",
  age,
  coinCost,
  resourceCost: { pierre: 1 },
  effects: [],
  scoring
});
var chain = (card, from) => ({ ...card, chainFrom: from });
var CARDS = [
  // ===== Âge I (24) : 11 production, 6 militaires, 3 sciences (20/12 : chaque symbole sur 2 cartes d'Âges différents :
  // rouage et parchemin en I et II, alambic et astrolabe en II et III, balance en I et III)
  prod("Scierie", 1, 3, { bois: 1 }),
  prod("Coupe foresti\xE8re", 1, 3, { bois: 1 }),
  prod("B\xFBcheronnerie", 1, 3, { bois: 1 }),
  prod("Glaisi\xE8re", 1, 3, { argile: 1 }),
  prod("Fosse d\u2019argile", 1, 3, { argile: 1 }),
  prod("Tuilerie", 1, 3, { argile: 1 }),
  prod("Carri\xE8re", 1, 3, { pierre: 1 }),
  prod("Taillerie", 1, 3, { pierre: 1 }),
  prod("Mine de gr\xE8s", 1, 3, { pierre: 1 }),
  prod("Chantier mixte", 1, 4, { bois: 1, pierre: 1 }),
  infra("March\xE9 couvert", 1, 3, [{ kind: "income", coins: 1 }]),
  military("Palissade", 1, 2, 1),
  military("Tour de guet", 1, 2, 1),
  military("Milice", 1, 3, 2),
  military("Pillards", 1, 3, 1, 2),
  military("Caserne", 1, 3, 2),
  science("Atelier d'horlogerie", 1, 5, "rouage"),
  science("Scriptorium", 1, 5, "parchemin"),
  science("Tribunal", 1, 5, "balance"),
  infra("Grenier", 1, 3, [{ kind: "stockCap", amount: 3 }]),
  prestige("Autel des b\xE2tisseurs", 1, 3, [{ kind: "flat", pv: 2 }]),
  military("\xC9claireurs", 1, 2, 1),
  infra("Comptoir", 1, 3, [{ kind: "income", coins: 1 }]),
  prestige("St\xE8le des anc\xEAtres", 1, 3, [{ kind: "flat", pv: 2 }]),
  // ===== Âge II (24) : 8 production, 5 militaires, 4 sciences, 3 prestige
  prod("Verrerie", 2, 4, { verre: 1 }),
  prod("Four \xE0 verre", 2, 4, { verre: 1 }),
  prod("Souffleurs de verre", 2, 5, { verre: 1, argile: 1 }),
  chain(prod("Grande scierie", 2, 5, { bois: 2 }), "Scierie"),
  chain(prod("Briqueterie", 2, 5, { argile: 2 }), "Glaisi\xE8re"),
  chain(prod("Grande carri\xE8re", 2, 5, { pierre: 2 }), "Carri\xE8re"),
  chain(infra("Caravans\xE9rail", 2, 4, [{ kind: "income", coins: 1 }, { kind: "buyDiscount", amount: 1 }]), "March\xE9 couvert"),
  infra("Entrep\xF4ts", 2, 4, [{ kind: "stockCap", amount: 4 }, { kind: "resources", bag: { bois: 1, argile: 1, pierre: 1 } }]),
  military("Archerie", 2, 3, 2),
  chain(military("Remparts", 2, 3, 2), "Palissade"),
  military("Incendiaires", 2, 4, 1, 2),
  chain(military("Arsenal", 2, 4, 2), "Caserne"),
  chain(military("Cavalerie lourde", 2, 4, 2), "\xC9claireurs"),
  science("Plan\xE9tarium", 2, 5, "astrolabe"),
  chain(science("M\xE9canistes", 2, 5, "rouage"), "Atelier d'horlogerie"),
  science("Distillerie savante", 2, 5, "alambic"),
  chain(science("Biblioth\xE8que", 2, 5, "parchemin"), "Scriptorium"),
  infra("Halle aux grains", 2, 4, [{ kind: "income", coins: 1 }]),
  military("Tour de si\xE8ge", 2, 4, 2),
  prod("Atelier de vitrail", 2, 4, { verre: 1 }),
  chain(prestige("Aqueduc", 2, 4, [{ kind: "flat", pv: 3 }]), "Autel des b\xE2tisseurs"),
  chain(prestige("Statue du fondateur", 2, 4, [{ kind: "flat", pv: 4 }]), "St\xE8le des anc\xEAtres"),
  prestige("Thermes publics", 2, 5, [{ kind: "flat", pv: 5 }]),
  prestige("Forum", 2, 4, [{ kind: "flat", pv: 2 }, { kind: "perFamily", family: "INFRASTRUCTURE", pv: 1 }]),
  // ===== Âge III (24) : 5 production, 4 militaires, 4 sciences, 7 prestige
  prod("Marbri\xE8re", 3, 5, { marbre: 1 }),
  chain(prod("Carri\xE8re de marbre", 3, 5, { marbre: 1 }), "Grande carri\xE8re"),
  chain(prod("Marbrerie royale", 3, 6, { marbre: 1, verre: 1 }), "Souffleurs de verre"),
  prod("Ateliers imp\xE9riaux", 3, 5, { verre: 1, pierre: 1 }),
  chain(infra("Port marchand", 3, 5, [{ kind: "income", coins: 2 }]), "Caravans\xE9rail"),
  chain(military("Fort", 3, 4, 2), "Remparts"),
  military("Machines de si\xE8ge", 3, 5, 2, 3),
  chain(military("Citadelle", 3, 5, 3), "Arsenal"),
  military("Arm\xE9e imp\xE9riale", 3, 6, 4),
  chain(science("Cour de justice", 3, 7, "balance"), "Tribunal"),
  chain(science("Grand observatoire", 3, 5, "astrolabe"), "Plan\xE9tarium"),
  chain(science("Laboratoire royal", 3, 5, "alambic"), "Distillerie savante"),
  chain(prestige("Basilique", 3, 6, [{ kind: "flat", pv: 6 }]), "Thermes publics"),
  chain(prestige("Panth\xE9on", 3, 6, [{ kind: "flat", pv: 8 }]), "Statue du fondateur"),
  prestige("Guilde des marchands", 3, 5, [{ kind: "coinsRate", coinsPerPv: 2 }]),
  prestige("Guilde des strat\xE8ges", 3, 5, [{ kind: "perFamily", family: "MILITARY", pv: 2 }]),
  prestige("Guilde des savants", 3, 5, [{ kind: "perFamily", family: "SCIENTIFIC", pv: 3 }]),
  prestige("Guilde des b\xE2tisseurs", 3, 5, [{ kind: "perWonderStep", pv: 1 }]),
  prestige("Arc de triomphe", 3, 5, [{ kind: "flat", pv: 3 }, { kind: "perAssaultWon", pv: 2 }]),
  chain(prestige("Palais", 3, 6, [{ kind: "flat", pv: 7 }]), "Forum"),
  chain(prestige("Jardins royaux", 3, 5, [{ kind: "flat", pv: 5 }]), "Aqueduc"),
  military("Garde pr\xE9torienne", 3, 5, 2),
  military("L\xE9gion", 3, 5, 2),
  prod("Carri\xE8re imp\xE9riale", 3, 5, { marbre: 1 })
];
var CARDS_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
var getCard = (id) => {
  const card = CARDS_BY_ID[id];
  if (!card) throw new Error(`Carte inconnue : ${id}`);
  return card;
};

// src/data/discoveries.ts
var DISCOVERIES = [
  { id: "architecture", name: "Architecture", icon: "\u{1F4D0}", description: "Tes grandes \xE9tapes \u2726 s\u2019ach\xE8vent sans sacrifier de carte.", effects: [{ kind: "noSacrifice" }] },
  { id: "commerce", name: "Routes commerciales", icon: "\u{1F42A}", description: "Acheter un mat\xE9riau co\xFBte 1 pi\xE8ce de moins.", effects: [{ kind: "buyDiscount", amount: 1 }] },
  { id: "verrerie", name: "Secret du verre", icon: "\u{1F4A0}", description: "+1 Verre par tour d\xE8s l\u2019\xC2ge II.", effects: [{ kind: "income", bag: { verre: 1 }, fromAge: 2 }] },
  { id: "marbrerie", name: "Taille du marbre", icon: "\u26AA", description: "+1 Marbre par tour \xE0 l\u2019\xC2ge III.", effects: [{ kind: "income", bag: { marbre: 1 }, fromAge: 3 }] },
  { id: "monnaie", name: "Frappe de la monnaie", icon: "\u{1FA99}", description: "+1 pi\xE8ce par tour.", effects: [{ kind: "income", coins: 1 }] },
  { id: "entrepots", name: "Greniers vo\xFBt\xE9s", icon: "\u{1F3DA}\uFE0F", description: "Ton stock contient 5 mat\xE9riaux de plus. +2 Pierre tout de suite.", effects: [{ kind: "stockCap", amount: 5 }, { kind: "resources", bag: { pierre: 2 } }] },
  { id: "tactique", name: "Tactique", icon: "\u{1F6E1}\uFE0F", description: "+3 Force tout de suite.", effects: [{ kind: "force", amount: 3 }] },
  { id: "urbanisme", name: "Urbanisme", icon: "\u{1F3D8}\uFE0F", description: "Les cartes de production co\xFBtent 1 pi\xE8ce de moins.", effects: [{ kind: "familyDiscount", family: "INFRASTRUCTURE", amount: 1 }] }
];
var DISCOVERY_OFFER = 4;
var getDiscovery = (id) => {
  const d = DISCOVERIES.find((x) => x.id === id);
  if (!d) throw new Error(`D\xE9couverte inconnue : ${id}`);
  return d;
};

// src/data/biomes.ts
var BIOMES = {
  montagneux: {
    id: "montagneux",
    name: "Montagneux",
    description: "+1 Pierre par tour. Acheter du Bois co\xFBte 1 pi\xE8ce de plus.",
    effects: [
      { kind: "income", bag: { pierre: 1 } },
      { kind: "buyMalus", resource: "bois", amount: 1 }
    ]
  },
  fluvial: {
    id: "fluvial",
    name: "Fluvial",
    description: "+1 Argile par tour. Acheter de la Pierre co\xFBte 1 pi\xE8ce de plus.",
    effects: [
      { kind: "income", bag: { argile: 1 } },
      { kind: "buyMalus", resource: "pierre", amount: 1 }
    ]
  },
  desertique: {
    id: "desertique",
    name: "D\xE9sertique",
    description: "+1 Verre par tour d\xE8s l'\xC2ge II, les cartes Scientifiques co\xFBtent 1 pi\xE8ce de moins. Acheter de l'Argile co\xFBte 1 pi\xE8ce de plus.",
    effects: [
      { kind: "income", bag: { verre: 1 }, fromAge: 2 },
      { kind: "familyDiscount", family: "SCIENTIFIC", amount: 1 },
      { kind: "buyMalus", resource: "argile", amount: 1 }
    ]
  },
  littoral: {
    id: "littoral",
    name: "Littoral",
    description: "Vendre une carte rapporte 1 pi\xE8ce de plus. Acheter du Verre co\xFBte 1 pi\xE8ce de plus.",
    effects: [
      { kind: "sellBonus", amount: 1 },
      { kind: "buyMalus", resource: "verre", amount: 1 }
    ]
  }
};
var BIOME_IDS = Object.keys(BIOMES);

// src/data/events.ts
var EVENTS = [
  {
    id: "age_d_or",
    name: "\xC2ge d'or",
    story: "Les r\xE9coltes d\xE9bordent des greniers, les marchands affluent.",
    description: "Le revenu rapporte 1 pi\xE8ce de plus par tour.",
    effects: [{ kind: "income", coins: 1 }]
  },
  {
    id: "disette",
    name: "Disette",
    story: "Une saison s\xE8che vide les coffres des cit\xE9s.",
    description: "Le revenu rapporte 1 pi\xE8ce de moins par tour.",
    effects: [{ kind: "income", coins: -1 }]
  },
  {
    id: "grands_travaux",
    name: "Grands travaux",
    story: "Les b\xE2tisseurs r\xE9clament chaque pierre disponible.",
    description: "Acheter un mat\xE9riau co\xFBte 1 pi\xE8ce de moins.",
    effects: [{ kind: "buyDiscount", amount: 1 }]
  },
  {
    id: "tambours",
    name: "Tambours de guerre",
    story: "Aux fronti\xE8res, les arm\xE9es se massent.",
    description: "Les cartes Militaires co\xFBtent 1 pi\xE8ce de moins. L'Assaut de fin d'\xC2ge rapporte deux fois plus de PV.",
    effects: [
      { kind: "familyDiscount", family: "MILITARY", amount: 1 },
      { kind: "assaultPvMultiplier", factor: 2 }
    ]
  },
  {
    id: "renaissance",
    name: "Renaissance",
    story: "Les acad\xE9mies rivalisent de d\xE9couvertes.",
    description: "Les cartes Scientifiques co\xFBtent 1 pi\xE8ce de moins.",
    effects: [{ kind: "familyDiscount", family: "SCIENTIFIC", amount: 1 }]
  },
  {
    id: "peste",
    name: "\xC9pid\xE9mie",
    story: "La maladie vide les entrep\xF4ts et ralentit les chantiers.",
    description: "Le stock de mat\xE9riaux contient 3 places de moins.",
    effects: [{ kind: "stockCap", amount: -3 }]
  },
  {
    id: "treve",
    name: "Tr\xEAve sacr\xE9e",
    story: "Les pr\xEAtres imposent la paix entre les empires.",
    description: "Ni sabotage, ni raid, ni Assaut pendant cet \xC2ge.",
    effects: [{ kind: "noAggression" }]
  },
  {
    id: "marches",
    name: "Foires marchandes",
    story: "Les caravanes ach\xE8tent tout ce qui se vend.",
    description: "Vendre une carte rapporte 2 pi\xE8ces de plus.",
    effects: [{ kind: "sellBonus", amount: 2 }]
  }
];
var getEvent = (id) => {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`\xC9v\xE9nement inconnu : ${id}`);
  return e;
};

// src/data/layouts.ts
var row = (...xs) => xs;
var LAYOUTS = {
  1: [
    {
      name: "Le Rempart",
      description: "Trois tours devant toi ; derri\xE8re, le mur s'\xE9largit \xE0 chaque carte prise.",
      rows: [row(4, 8), row(1, 3, 5, 7, 9, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(2, 6, 10)],
      faces: ["oo", "xxxxxx", "ooooooo", "xoxxox", "ooo"]
    },
    {
      name: "Le Rempart cr\xE9nel\xE9",
      description: "Trois cr\xE9neaux \xE9cart\xE9s qui ouvrent chacun deux cartes.",
      rows: [row(2, 10), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(0, 2, 5, 7, 10, 12), row(1, 6, 11)],
      faces: ["xx", "ooooooo", "xoxxox", "xxxxxx", "ooo"]
    }
  ],
  2: [
    {
      name: "L'Arche",
      description: "Deux piliers \xE9troits portent une large vo\xFBte, ferm\xE9e par sa cl\xE9.",
      rows: [row(6), row(1, 5, 7, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(2, 4, 8, 10), row(3, 9)],
      faces: ["o", "xxxx", "ooxxxoo", "xoxxox", "oxxo", "oo"]
    },
    {
      name: "L'Arche bris\xE9e",
      description: "Une vo\xFBte sur deux piliers d\xE9cal\xE9s : un c\xF4t\xE9 s'ouvre plus vite que l'autre.",
      rows: [row(6), row(1, 3, 5, 7, 10, 12), row(0, 2, 4, 6, 9, 11), row(1, 3, 5, 8, 10), row(2, 4, 7, 9), row(3, 8)],
      faces: ["x", "oxoxox", "xxooxx", "oxxxo", "xoox", "oo"]
    }
  ],
  3: [
    {
      name: "La Tour",
      description: "Une tour haute qui part de deux cartes et s'\xE9vase jusqu'\xE0 sa couronne.",
      rows: [row(0, 3, 6, 9, 12), row(1, 3, 5, 7, 9, 11), row(2, 4, 6, 8, 10), row(3, 5, 7, 9), row(4, 8), row(5, 7)],
      faces: ["ooooo", "xxxxxx", "oxoxo", "xxxx", "oo", "oo"]
    },
    {
      name: "La Tour jumelle",
      description: "Deux piles \xE9cart\xE9es, les tours, qui se rejoignent au fond sous trois fl\xE8ches.",
      rows: [row(1, 6, 11), row(0, 2, 4, 6, 8, 10, 12), row(1, 3, 5, 7, 9, 11), row(2, 4, 8, 10), row(3, 9), row(3, 9)],
      faces: ["xox", "oxxoxxo", "xoxxox", "oxxo", "xx", "oo"]
    }
  ]
};
var layoutSize = (l) => l.rows.reduce((s, r) => s + r.length, 0);

// src/data/origins.ts
var ORIGINS = [
  {
    id: "marchand",
    name: "Fils de marchand",
    story: "Tu as grandi entre les \xE9tals et les caravanes.",
    description: "+6 pi\xE8ces pour commencer.",
    effects: [{ kind: "coins", amount: 6 }]
  },
  {
    id: "maitre_oeuvre",
    name: "Ma\xEEtre d'\u0153uvre",
    story: "Tu as appris sur les chantiers, les mains dans la pierre.",
    description: "1 Bois, 1 Argile, 1 Pierre et 1 pi\xE8ce pour commencer, puis +1 Bois par tour.",
    effects: [
      { kind: "coins", amount: 1 },
      { kind: "resources", bag: { bois: 1, argile: 1, pierre: 1 } },
      { kind: "income", bag: { bois: 1 } }
    ]
  },
  {
    id: "stratege",
    name: "Ancien strat\xE8ge",
    story: "Avant de b\xE2tir, tu as command\xE9 des arm\xE9es.",
    description: "+2 de Force et +1 pi\xE8ce.",
    effects: [
      { kind: "force", amount: 2 },
      { kind: "coins", amount: 1 }
    ]
  }
];
var getOrigin = (id) => {
  const o = ORIGINS.find((x) => x.id === id);
  if (!o) throw new Error(`Origine inconnue : ${id}`);
  return o;
};

// src/data/wonders.ts
var WONDERS = [
  {
    id: "colosse",
    name: "Le Colosse de Granit",
    story: "Debout face \xE0 la mer, il verra venir les flottes ennemies avant tous les guetteurs de l\u2019empire.",
    description: "Un g\xE9ant de granit au-dessus de la rivi\xE8re : deux fondations, deux jambes, le torse, l\u2019arc et le flambeau, la t\xEAte couronn\xE9e.",
    steps: [
      { name: "Fondation gauche", recipe: { pierre: 3, bois: 1 }, pv: 1, requires: [], cell: [0, 0, 1] },
      { name: "Fondation droite", recipe: { pierre: 3, argile: 1 }, pv: 1, requires: [], cell: [2, 0, 1] },
      { name: "Jambe gauche", recipe: { pierre: 3, argile: 1 }, pv: 2, requires: [0], cell: [0, 1, 1] },
      { name: "Jambe droite", recipe: { pierre: 3, bois: 1 }, pv: 2, requires: [1], cell: [2, 1, 1] },
      { name: "Torse", recipe: { verre: 2, pierre: 4, bois: 2 }, pv: 4, major: true, requires: [2, 3], cell: [0, 2, 3] },
      { name: "Bras gauche \xE0 l\u2019arc", recipe: { pierre: 2, verre: 1, argile: 1 }, pv: 3, requires: [4], cell: [0, 3, 1] },
      { name: "Bras droit au flambeau", recipe: { pierre: 2, marbre: 1, bois: 1 }, pv: 3, requires: [4], cell: [2, 3, 1] },
      { name: "T\xEAte couronn\xE9e", recipe: { marbre: 4, verre: 2, pierre: 1 }, pv: 8, major: true, requires: [5, 6], cell: [1, 4, 1] }
    ]
  },
  {
    id: "jardins",
    name: "Les Jardins Suspendus",
    story: "Une montagne de verdure au milieu du d\xE9sert, offerte par un roi \xE0 la reine qui regrettait ses collines.",
    description: "Une pyramide de terrasses \xE0 arcades, ses escaliers, ses eaux et ses jardins, couronn\xE9e d\u2019une rotonde.",
    steps: [
      { name: "Terrasse basse ouest", recipe: { argile: 3, bois: 1 }, pv: 1, requires: [], cell: [0, 0, 1] },
      { name: "Terrasse basse est", recipe: { bois: 3, argile: 1 }, pv: 1, requires: [], cell: [2, 0, 1] },
      { name: "Canaux", recipe: { bois: 2, pierre: 2, argile: 1 }, pv: 3, major: true, requires: [0, 1], cell: [0, 1, 3] },
      { name: "Terrasse haute ouest", recipe: { argile: 3, verre: 1 }, pv: 2, requires: [2], cell: [0, 2, 1] },
      { name: "Terrasse haute est", recipe: { bois: 3, verre: 1 }, pv: 2, requires: [2], cell: [2, 2, 1] },
      { name: "Les eaux", recipe: { verre: 2, argile: 2 }, pv: 3, requires: [3], cell: [0, 3, 1] },
      { name: "La v\xE9g\xE9tation", recipe: { marbre: 1, verre: 1, bois: 2 }, pv: 3, requires: [4], cell: [2, 3, 1] },
      { name: "Couronnement", recipe: { marbre: 4, argile: 2, bois: 1 }, pv: 9, major: true, requires: [5, 6], cell: [1, 4, 1] }
    ]
  },
  {
    id: "necropole",
    name: "La N\xE9cropole Astrale",
    story: "L\xE0 o\xF9 dorment les rois, les astronomes lisent le ciel \xE0 travers le verre de la grande coupole.",
    description: "Deux all\xE9es de tombeaux m\xE8nent au temple astral, gard\xE9 par deux ob\xE9lisques et coiff\xE9 du d\xF4me.",
    steps: [
      { name: "Fondations", recipe: { pierre: 3, argile: 2 }, pv: 2, requires: [], cell: [0, 0, 3] },
      { name: "All\xE9e nord", recipe: { pierre: 3, bois: 1 }, pv: 2, requires: [0], cell: [0, 1, 1] },
      { name: "All\xE9e sud", recipe: { pierre: 2, argile: 2 }, pv: 2, requires: [0], cell: [2, 1, 1] },
      { name: "C\u0153ur astral", recipe: { verre: 2, pierre: 3 }, pv: 4, major: true, requires: [1, 2], cell: [0, 2, 3] },
      { name: "Ob\xE9lisque est", recipe: { verre: 1, pierre: 2, marbre: 1 }, pv: 3, requires: [3], cell: [0, 3, 1] },
      { name: "Ob\xE9lisque ouest", recipe: { verre: 2, argile: 2 }, pv: 3, requires: [3], cell: [2, 3, 1] },
      { name: "Couronnement", recipe: { marbre: 4, pierre: 1, verre: 1 }, pv: 8, major: true, requires: [4, 5], cell: [1, 4, 1] }
    ]
  },
  {
    id: "phare",
    name: "Le Grand Phare \xC9ternel",
    story: "Sa flamme guide les navires \xE0 des lieues, et son miroir, dit-on, peut enflammer une voile.",
    description: "Un quai, deux m\xF4les, la tour carr\xE9e, la tour octogonale, les galeries et la lanterne.",
    steps: [
      { name: "Quai", recipe: { bois: 3, pierre: 2 }, pv: 2, requires: [], cell: [0, 0, 3] },
      { name: "M\xF4le est", recipe: { pierre: 2, argile: 1 }, pv: 2, requires: [0], cell: [0, 1, 1] },
      { name: "M\xF4le ouest", recipe: { argile: 2, bois: 1 }, pv: 1, requires: [0], cell: [2, 1, 1] },
      { name: "Escalier", recipe: { bois: 1, argile: 2 }, pv: 2, requires: [0], cell: [1, 1, 1] },
      { name: "Base de la tour", recipe: { pierre: 2, argile: 2 }, pv: 2, major: true, requires: [1, 2], cell: [0, 2, 3] },
      { name: "F\xFBt de la tour", recipe: { verre: 1, pierre: 2, bois: 1 }, pv: 4, requires: [3, 4], cell: [1, 3, 1] },
      { name: "Tour octogonale", recipe: { verre: 1, bois: 2 }, pv: 2, requires: [5], cell: [0, 4, 1] },
      { name: "Galeries", recipe: { pierre: 2, verre: 1 }, pv: 3, requires: [5], cell: [2, 4, 1] },
      { name: "Lanterne", recipe: { marbre: 4, verre: 1, argile: 1 }, pv: 6, major: true, requires: [6, 7], cell: [1, 5, 1] }
    ]
  }
];
var getWonder = (id) => {
  const w = WONDERS.find((x) => x.id === id);
  if (!w) throw new Error(`Merveille inconnue : ${id}`);
  return w;
};

// src/engine/random.ts
var nextRandom = (state) => {
  const s = state + 1831565813 >>> 0;
  let t = s;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return { value: ((t ^ t >>> 14) >>> 0) / 4294967296, state: s };
};
var shuffle = (items, rng) => {
  const result = [...items];
  let state = rng;
  for (let i = result.length - 1; i > 0; i--) {
    const r = nextRandom(state);
    state = r.state;
    const j = Math.floor(r.value * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return { result, rng: state };
};

// src/engine/rules.ts
var RULES = {
  startingCoins: 0,
  /** Cartes prises d'affilée par un joueur avant que la main passe (1 = A B A B, 2 = serpent A B B A). */
  picksPerTurn: 1,
  /** Salaire versé par le souverain à l'architecte, chaque tour. */
  salary: 2,
  stockCap: 10,
  sellCoins: 2,
  sellReservedCoins: 2,
  buyPrice: 2,
  /** Surcoût d'achat des matériaux rares. */
  rareSurcharge: { bois: 0, argile: 0, pierre: 0, verre: 0, marbre: 1 },
  /** Âge à partir duquel chaque matériau existe (production et achat). */
  unlockAge: { bois: 1, argile: 1, pierre: 1, verre: 2, marbre: 3 },
  /** Piste militaire en tir à la corde : victoire quand on a 10 de Force de plus que l'adversaire. */
  militaryVictory: 10,
  /** Paliers d'avance militaire : l'adversaire perd des pièces, une fois par palier. */
  militaryLoot: [
    { at: 4, coins: 3 },
    { at: 7, coins: 5 }
  ],
  scienceVictory: 5,
  assaultPv: [2, 4, 6],
  assaultPillage: [1, 2, 3],
  sabotageForceCost: 4,
  /** Matériaux détruits au maximum sur le chantier adverse par un sabotage. */
  sabotageDamage: 3,
  graceTurnsPerPlayer: 2,
  firstWonderPv: 3,
  coinsPerPv: 3,
  pvPerSymbol: 2
};

// src/types/game.ts
var RESOURCES = ["bois", "argile", "pierre", "verre", "marbre"];

// src/engine/gameEngine.ts
var emptyBag = () => ({ bois: 0, argile: 0, pierre: 0, verre: 0, marbre: 0 });
var bagTotal = (bag) => RESOURCES.reduce((s, r) => s + (bag[r] ?? 0), 0);
var addBag = (target, bag, sign = 1) => {
  for (const r of RESOURCES) target[r] += sign * (bag[r] ?? 0);
};
var hasBag = (source, bag) => RESOURCES.every((r) => source[r] >= (bag[r] ?? 0));
var largestResource = (bag) => {
  let best = null;
  for (const r of RESOURCES) if (bag[r] > 0 && (best === null || bag[r] > bag[best])) best = r;
  return best;
};
var clone = (value) => structuredClone(value);
var other = (p) => p === 0 ? 1 : 0;
var activeEffects = (state, player) => [
  ...BIOMES[player.biome].effects,
  ...state.eventId ? getEvent(state.eventId).effects : [],
  ...player.permanents
];
var sumEffect = (effects, pick) => effects.reduce((s, e) => s + pick(e), 0);
var stockCap = (state, player) => RULES.stockCap + sumEffect(activeEffects(state, player), (e) => e.kind === "stockCap" ? e.amount : 0);
var sellCoins = (state, player) => RULES.sellCoins + sumEffect(activeEffects(state, player), (e) => e.kind === "sellBonus" ? e.amount : 0);
var aggressionAllowed = (state) => !getEvent(state.eventId).effects.some((e) => e.kind === "noAggression");
var isUnlocked = (state, r) => RULES.unlockAge[r] <= state.age;
var buyPrice = (state, player, r) => {
  const effects = activeEffects(state, player);
  const discount = sumEffect(effects, (e) => e.kind === "buyDiscount" ? e.amount : 0);
  const malus = sumEffect(effects, (e) => e.kind === "buyMalus" && e.resource === r ? e.amount : 0);
  return Math.max(1, RULES.buyPrice + RULES.rareSurcharge[r] - discount + malus);
};
var isChained = (player, card) => !!card.chainFrom && player.built.some((id) => getCard(id).name === card.chainFrom);
var cardResourceCost = (player, card) => isChained(player, card) ? {} : card.resourceCost;
var cardCost = (state, player, card) => {
  if (isChained(player, card)) return 0;
  const discount = sumEffect(
    activeEffects(state, player),
    (e) => e.kind === "familyDiscount" && e.family === card.family ? e.amount : 0
  );
  return Math.max(0, card.coinCost - discount);
};
var canAfford = (state, player, card) => player.coins >= cardCost(state, player, card) && hasBag(player.stock, cardResourceCost(player, card));
var availableSteps = (player) => {
  if (!player.wonderId) return [];
  return getWonder(player.wonderId).steps.map((st, i) => ({ st, i })).filter(({ st, i }) => !player.doneSteps.includes(i) && st.requires.every((r) => player.doneSteps.includes(r))).map(({ i }) => i);
};
var remainingNeed = (player, step) => {
  const need = emptyBag();
  const def = getWonder(player.wonderId).steps[step];
  if (!def || player.doneSteps.includes(step)) return need;
  for (const r of RESOURCES) need[r] = Math.max(0, (def.recipe[r] ?? 0) - player.sites[step][r]);
  return need;
};
var stepFilled = (player, step) => !player.doneSteps.includes(step) && bagTotal(remainingNeed(player, step)) === 0;
var needsSacrifice = (state, player, step) => !!getWonder(player.wonderId).steps[step].major && !activeEffects(state, player).some((e) => e.kind === "noSacrifice");
var awaitingSacrifice = (state, player) => availableSteps(player).find((i) => stepFilled(player, i) && needsSacrifice(state, player, i)) ?? null;
var autoPlace = (player, step, stock = player.stock) => {
  const need = remainingNeed(player, step);
  const out = {};
  for (const r of RESOURCES) {
    const n = Math.min(need[r], stock[r]);
    if (n > 0) out[r] = n;
  }
  return out;
};
var suggestedStep = (state, player, stock = player.stock) => {
  const open = availableSteps(player);
  if (open.length === 0) return null;
  const waiting = awaitingSacrifice(state, player);
  if (waiting !== null) return waiting;
  const score = (i) => bagTotal(remainingNeed(player, i)) - bagTotal(autoPlace(player, i, stock)) * 1.5;
  return [...open].sort((a, b) => score(a) - score(b))[0];
};
var covers = (front, back) => front.row === back.row + 1 && Math.abs(front.x - back.x) < 2;
var isTakable = (market, slot) => !slot.taken && !market.some((s) => !s.taken && covers(s, slot));
var getSlot = (state, id) => state.market.find((s) => s.id === id);
var buildMarket = (rows, cards, faces) => {
  const market = [];
  let i = 0;
  rows.forEach((xs, row2) => {
    const alternate = (rows.length - 1 - row2) % 2 === 0;
    for (const [k, x] of xs.entries()) {
      const faceUp = faces ? faces[row2][k] === "o" : alternate;
      market.push({ id: i, row: row2, x, cardId: cards[i], faceUp, taken: false });
      i += 1;
    }
  });
  for (const slot of market) if (isTakable(market, slot)) slot.faceUp = true;
  return market;
};
var random = (state) => {
  const r = nextRandom(state.rng);
  state.rng = r.state;
  return r.value;
};
var pickOne = (state, items) => items[Math.floor(random(state) * items.length)];
var log = (state, text, player) => {
  state.log.push({ turn: state.turn, player, text });
};
var pickOrder = (first, picks) => {
  const n = RULES.picksPerTurn;
  return Array.from({ length: picks }, (_, i) => Math.floor((i + n - 1) / n) % 2 === 0 ? first : other(first));
};
var dealAge = (state, age, first) => {
  state.age = age;
  const layout = pickOne(state, LAYOUTS[age]);
  const ageCards = CARDS.filter((c) => c.age === age).map((c) => c.id);
  if (layoutSize(layout) !== ageCards.length) throw new Error(`Disposition ${layout.name} : ${layoutSize(layout)} places pour ${ageCards.length} cartes`);
  const { result, rng } = shuffle(ageCards, state.rng);
  state.rng = rng;
  state.market = buildMarket(layout.rows, result, layout.faces);
  state.layoutName = layout.name;
  state.order = pickOrder(first, ageCards.length);
  state.pick = 0;
  state.current = first;
  const available = EVENTS.filter((e) => !state.usedEvents.includes(e.id));
  const event = pickOne(state, available);
  state.eventId = event.id;
  state.usedEvents.push(event.id);
  for (const p of state.players) {
    p.reservedThisAge = false;
    p.sabotagedThisAge = false;
  }
  state.phase = "ageIntro";
  log(state, `\xC2ge ${age} : ${layout.name}, \xE9v\xE9nement \xAB ${event.name} \xBB`);
};
var createPlayer = (setup, biome) => ({
  name: setup.name,
  isAI: !!setup.isAI,
  biome,
  wonderId: "",
  originId: "",
  coins: RULES.startingCoins,
  stock: emptyBag(),
  doneSteps: [],
  sites: [],
  force: 0,
  symbols: [],
  built: [],
  sacrificed: [],
  reserved: null,
  reservedThisAge: false,
  sabotagedThisAge: false,
  turnsPlayed: 0,
  wonderDone: false,
  firstWonder: false,
  permanents: [],
  discoveries: [],
  militaryLoot: [],
  assaultsWon: 0,
  assaultPv: 0
});
var createGame = (setups, seed) => {
  const state = {
    seed,
    rng: seed >>> 0,
    phase: "prologue",
    age: 1,
    layoutName: "",
    eventId: "",
    usedEvents: [],
    order: [],
    pick: 0,
    current: 0,
    turn: 1,
    market: [],
    discard: [],
    graceTurnsLeft: null,
    incomeThisTurn: { coins: 0, resources: {} },
    lastReport: null,
    result: null,
    log: []
  };
  const biomes = shuffle(BIOME_IDS, state.rng);
  state.rng = biomes.rng;
  const b0 = setups[0].biome ?? biomes.result[0];
  const b1 = setups[1].biome ?? biomes.result.find((b) => b !== b0);
  state.players = [createPlayer(setups[0], b0), createPlayer(setups[1], b1)];
  const disc = shuffle(DISCOVERIES.map((d) => d.id), state.rng);
  state.rng = disc.rng;
  state.discoveryOffer = disc.result.slice(0, DISCOVERY_OFFER);
  state.discoveryDeck = disc.result.slice(DISCOVERY_OFFER);
  const wonders = shuffle(WONDERS.map((w) => w.id), state.rng);
  state.rng = wonders.rng;
  const originsFor = () => {
    const o = shuffle(ORIGINS.map((x) => x.id), state.rng);
    state.rng = o.rng;
    return [o.result[0], o.result[1]];
  };
  state.prologue = [
    { wonders: [wonders.result[0], wonders.result[1]], origins: originsFor(), chosen: false },
    { wonders: [wonders.result[2], wonders.result[3]], origins: originsFor(), chosen: false }
  ];
  log(state, `${state.players[0].name} : biome ${BIOMES[b0].name} \xB7 ${state.players[1].name} : biome ${BIOMES[b1].name}`);
  return state;
};
var capStock = (state, player) => {
  const cap = stockCap(state, player);
  while (bagTotal(player.stock) > cap) {
    const r = largestResource(player.stock);
    player.stock[r] -= 1;
  }
};
var applyEffects = (state, p, effects, raidTarget, report) => {
  const player = state.players[p];
  for (const e of effects) {
    switch (e.kind) {
      case "coins":
        player.coins += e.amount;
        break;
      case "force":
        player.force += e.amount;
        break;
      case "resources":
        addBag(player.stock, e.bag);
        break;
      case "raid": {
        if (!aggressionAllowed(state)) break;
        const opp = state.players[other(p)];
        const target = raidTarget ?? largestResource(opp.stock) ?? "bois";
        const destroyed = Math.min(e.amount, opp.stock[target]);
        opp.stock[target] -= destroyed;
        if (report) report.raid = { target, destroyed };
        log(state, `${player.name} lance un raid : ${destroyed} ${target} d\xE9truit(s) chez ${opp.name}`, p);
        break;
      }
      default:
        player.permanents.push(e);
    }
  }
  capStock(state, player);
};
var choosePrologue = (state, p, wonderId, originId) => {
  if (state.phase !== "prologue") throw new Error("Le prologue est termin\xE9");
  const choice = state.prologue[p];
  if (choice.chosen) throw new Error("Choix d\xE9j\xE0 fait");
  if (!choice.wonders.includes(wonderId)) throw new Error("Merveille non propos\xE9e");
  if (!choice.origins.includes(originId)) throw new Error("Origine non propos\xE9e");
  const next = clone(state);
  const player = next.players[p];
  player.wonderId = wonderId;
  player.originId = originId;
  player.sites = getWonder(wonderId).steps.map(() => emptyBag());
  next.prologue[p].chosen = true;
  applyEffects(next, p, getOrigin(originId).effects);
  log(next, `${player.name} b\xE2tira ${getWonder(wonderId).name} (${getOrigin(originId).name})`, p);
  if (next.prologue[0].chosen && next.prologue[1].chosen) {
    dealAge(next, 1, random(next) < 0.5 ? 0 : 1);
  }
  return next;
};
var produce = (state, player) => {
  const coinsBefore = player.coins;
  const before = { ...player.stock };
  player.coins += RULES.salary;
  for (const e of activeEffects(state, player)) {
    if (e.kind !== "income") continue;
    if (e.fromAge && e.fromAge > state.age) continue;
    player.coins += e.coins ?? 0;
    for (const r of RESOURCES) if (isUnlocked(state, r)) player.stock[r] += e.bag?.[r] ?? 0;
  }
  player.coins = Math.max(0, player.coins);
  capStock(state, player);
  const resources = {};
  for (const r of RESOURCES) if (player.stock[r] !== before[r]) resources[r] = player.stock[r] - before[r];
  state.incomeThisTurn = { coins: player.coins - coinsBefore, resources };
};
var startTurn = (state) => {
  state.current = state.order[state.pick];
  produce(state, state.players[state.current]);
};
var beginAge = (state) => {
  if (state.phase !== "ageIntro") return state;
  const next = clone(state);
  next.phase = "play";
  startTurn(next);
  return next;
};
var canSabotage = (state, p) => {
  const player = state.players[p];
  const opp = state.players[other(p)];
  if (!aggressionAllowed(state)) return "Tr\xEAve sacr\xE9e : pas de sabotage";
  if (player.sabotagedThisAge) return "Un seul sabotage par \xC2ge";
  if (player.force < RULES.sabotageForceCost) return `Il faut ${RULES.sabotageForceCost} de Force`;
  if (opp.sites.every((b) => bagTotal(b) === 0)) return "Le chantier adverse est vide";
  return null;
};
var grantsDiscovery = (state, player, card) => !!card.symbol && player.symbols.includes(card.symbol) && state.discoveryOffer.length > 0;
var buildCard = (state, p, card, action, report) => {
  const player = state.players[p];
  if (!canAfford(state, player, card)) throw new Error(`Tu ne peux pas payer ${card.name}`);
  const chained = isChained(player, card);
  player.coins -= cardCost(state, player, card);
  addBag(player.stock, cardResourceCost(player, card), -1);
  if (chained) log(state, `${player.name} b\xE2tit ${card.name} gratuitement gr\xE2ce \xE0 ${card.chainFrom}`, p);
  player.built.push(card.id);
  const discovery = grantsDiscovery(state, player, card);
  if (card.symbol) player.symbols.push(card.symbol);
  applyEffects(state, p, card.effects, action.raidTarget, report);
  if (discovery) {
    const id = action.discovery;
    if (!id || !state.discoveryOffer.includes(id)) throw new Error("Choisis une d\xE9couverte");
    state.discoveryOffer = state.discoveryOffer.filter((d) => d !== id);
    const refill = state.discoveryDeck.shift();
    if (refill) state.discoveryOffer.push(refill);
    player.discoveries.push(id);
    applyEffects(state, p, getDiscovery(id).effects);
    report.discovery = id;
    log(state, `${player.name} fait une d\xE9couverte : ${getDiscovery(id).name}`, p);
  }
};
var checkMilitaryLoot = (state, p, report) => {
  const player = state.players[p];
  const opp = state.players[other(p)];
  const lead = player.force - opp.force;
  RULES.militaryLoot.forEach((step, i) => {
    if (lead < step.at || player.militaryLoot.includes(i)) return;
    player.militaryLoot.push(i);
    const lost = Math.min(step.coins, opp.coins);
    opp.coins -= lost;
    if (report) report.loot = (report.loot ?? 0) + lost;
    log(state, `L'arm\xE9e de ${player.name} prend ${step.at} cases d'avance : ${opp.name} perd ${lost} pi\xE8ce(s)`, p);
  });
};
var completeStep = (state, p, step) => {
  const player = state.players[p];
  const wonder = getWonder(player.wonderId);
  log(state, `${player.name} ach\xE8ve \xAB ${wonder.steps[step].name} \xBB`, p);
  player.doneSteps.push(step);
  player.sites[step] = emptyBag();
  if (player.doneSteps.length === wonder.steps.length) {
    player.wonderDone = true;
    if (!state.players[other(p)].wonderDone) player.firstWonder = true;
  }
};
var placeOnSite = (state, p, step, bag, sacrifice) => {
  const player = state.players[p];
  if (!availableSteps(player).includes(step)) throw new Error("Cette \xE9tape n'est pas encore ouverte");
  if (!hasBag(player.stock, bag)) throw new Error("Pas assez de mat\xE9riaux \xE0 poser");
  const need = remainingNeed(player, step);
  if (RESOURCES.some((r) => (bag[r] ?? 0) > need[r])) throw new Error("Ces mat\xE9riaux ne servent pas \xE0 cette \xE9tape");
  addBag(player.stock, bag, -1);
  addBag(player.sites[step], bag);
  if (!stepFilled(player, step)) {
    if (sacrifice) throw new Error("Aucune grande \xE9tape n'attend de sacrifice");
    return 0;
  }
  if (needsSacrifice(state, player, step)) {
    if (!sacrifice) return 0;
    player.sacrificed.push(sacrifice);
  } else if (sacrifice) throw new Error("Aucune grande \xE9tape n'attend de sacrifice");
  completeStep(state, p, step);
  return 1;
};
var applyAction = (state, p, action) => {
  if (state.phase !== "play") throw new Error("La partie n'est pas en cours");
  if (state.current !== p) throw new Error("Ce n'est pas ton tour");
  const slot = getSlot(state, action.slot);
  if (!slot || !isTakable(state.market, slot)) throw new Error("Cette carte n'est pas prenable");
  const player = state.players[p];
  const card = getCard(slot.cardId);
  const report = {
    player: p,
    cardId: card.id,
    action: action.action,
    soldReserved: false,
    income: state.incomeThisTurn,
    placed: 0,
    newSteps: 0,
    sabotage: false
  };
  if (action.sellReserved) {
    if (!player.reserved) throw new Error("Ta r\xE9serve est vide");
    if (action.action === "playReserved") throw new Error("Tu ne peux pas vendre et jouer ta r\xE9serve");
    state.discard.push(player.reserved);
    player.reserved = null;
    player.coins += RULES.sellReservedCoins;
    report.soldReserved = true;
  }
  if (action.buy) {
    if (!isUnlocked(state, action.buy)) throw new Error("Ce mat\xE9riau n'existe pas encore \xE0 cet \xC2ge");
    const price = buyPrice(state, player, action.buy);
    if (player.coins < price) throw new Error("Pas assez de pi\xE8ces pour acheter");
    player.coins -= price;
    player.stock[action.buy] += 1;
    report.bought = action.buy;
  }
  switch (action.action) {
    case "build":
      buildCard(state, p, card, action, report);
      break;
    case "sell":
      player.coins += sellCoins(state, player);
      state.discard.push(card.id);
      break;
    case "reserve":
      if (player.reserved) throw new Error("Ta r\xE9serve est d\xE9j\xE0 occup\xE9e");
      if (player.reservedThisAge) throw new Error("Une seule r\xE9servation par \xC2ge");
      player.reserved = card.id;
      player.reservedThisAge = true;
      break;
    case "playReserved": {
      if (!player.reserved) throw new Error("Ta r\xE9serve est vide");
      const reserved = getCard(player.reserved);
      player.reserved = null;
      buildCard(state, p, reserved, action, report);
      report.playedReservedId = reserved.id;
      player.coins += sellCoins(state, player);
      state.discard.push(card.id);
      break;
    }
    case "sacrifice":
      break;
  }
  const place = action.place ?? {};
  if (bagTotal(place) > 0 || action.action === "sacrifice") {
    const step = action.placeStep ?? suggestedStep(state, player);
    if (step === null) throw new Error("Ta merveille est achev\xE9e");
    report.placed = bagTotal(place);
    report.newSteps = placeOnSite(state, p, step, place, action.action === "sacrifice" ? card.id : null);
  }
  if (action.sabotage) {
    const why = canSabotage(state, p);
    if (why) throw new Error(why);
    const opp = state.players[other(p)];
    player.force -= RULES.sabotageForceCost;
    let destroyed = 0;
    const target = opp.sites.reduce((best, b, i) => bagTotal(b) > bagTotal(opp.sites[best]) ? i : best, 0);
    const site = opp.sites[target];
    for (const r of [...RESOURCES].reverse()) {
      while (site[r] > 0 && destroyed < RULES.sabotageDamage) {
        site[r] -= 1;
        destroyed += 1;
      }
    }
    player.sabotagedThisAge = true;
    report.sabotage = true;
    log(state, `${player.name} sabote le chantier de ${opp.name} (${destroyed} mat\xE9riau(x) d\xE9truit(s))`, p);
  }
  checkMilitaryLoot(state, p, report);
  slot.taken = true;
  for (const s of state.market) if (!s.faceUp && isTakable(state.market, s)) s.faceUp = true;
  player.turnsPlayed += 1;
  return report;
};
var validateAction = (state, p, action) => {
  try {
    applyAction(clone(state), p, action);
    return null;
  } catch (e) {
    return e.message;
  }
};
var distinctSymbols = (player) => new Set(player.symbols).size;
var computeScore = (player) => {
  const wonder = player.wonderId ? getWonder(player.wonderId) : null;
  const wonderPv = wonder ? player.doneSteps.reduce((s, i) => s + wonder.steps[i].pv, 0) : 0;
  const first = player.firstWonder ? RULES.firstWonderPv : 0;
  let prestige2 = 0;
  let coinsPerPv = RULES.coinsPerPv;
  const builtCards = player.built.map(getCard);
  for (const card of builtCards) {
    for (const s of card.scoring ?? []) {
      if (s.kind === "flat") prestige2 += s.pv;
      else if (s.kind === "perFamily") prestige2 += s.pv * builtCards.filter((c) => c.family === s.family).length;
      else if (s.kind === "perWonderStep") prestige2 += s.pv * player.doneSteps.length;
      else if (s.kind === "perAssaultWon") prestige2 += s.pv * player.assaultsWon;
      else if (s.kind === "coinsRate") coinsPerPv = Math.min(coinsPerPv, s.coinsPerPv);
    }
  }
  const science2 = RULES.pvPerSymbol * distinctSymbols(player);
  const coins = Math.floor((player.coins + bagTotal(player.stock)) / coinsPerPv);
  const military2 = player.assaultPv;
  return { wonder: wonderPv, first, prestige: prestige2, military: military2, science: science2, coins, total: wonderPv + first + prestige2 + military2 + science2 + coins };
};
var pointsWinner = (state) => {
  const scores = state.players.map(computeScore);
  const key = (i) => [scores[i].total, scores[i].wonder, state.players[i].coins];
  const ka = key(0);
  const kb = key(1);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] > kb[i] ? 0 : 1;
  return 0;
};
var finish = (state, winner, kind) => {
  state.phase = "finished";
  state.result = { winner, kind, scores: [computeScore(state.players[0]), computeScore(state.players[1])] };
  const inaugurated = state.players.filter((p) => p.wonderDone);
  if (kind === "points") for (const p of inaugurated) log(state, `Inauguration : la merveille \xAB ${getWonder(p.wonderId).name} \xBB s'illumine devant le peuple de ${p.name}`);
  const label = { military: "par supr\xE9matie militaire", science: "par d\xE9couverte scientifique", points: "aux points" }[kind];
  log(state, `${state.players[winner].name} gagne ${label}`, winner);
};
var resolveAssault = (state) => {
  if (!aggressionAllowed(state)) {
    log(state, `Fin de l'\xC2ge ${state.age} : Tr\xEAve sacr\xE9e, pas d'Assaut`);
    return;
  }
  const [a, b] = state.players;
  if (a.force === b.force) {
    log(state, `Fin de l'\xC2ge ${state.age} : forces \xE9gales, pas d'Assaut`);
    return;
  }
  const w = a.force > b.force ? 0 : 1;
  const winner = state.players[w];
  const loser = state.players[other(w)];
  const idx = state.age - 1;
  const factor = getEvent(state.eventId).effects.reduce((f, e) => e.kind === "assaultPvMultiplier" ? f * e.factor : f, 1);
  const pv = RULES.assaultPv[idx] * factor;
  winner.assaultPv += pv;
  winner.assaultsWon += 1;
  let pillaged = 0;
  for (let i = 0; i < RULES.assaultPillage[idx]; i++) {
    const r = largestResource(loser.stock);
    if (!r) break;
    loser.stock[r] -= 1;
    winner.stock[r] += 1;
    pillaged += 1;
  }
  capStock(state, winner);
  log(state, `Assaut : l'arm\xE9e de ${winner.name} attaque la cit\xE9 de ${loser.name} (+${pv} PV, ${pillaged} mat\xE9riau(x) pill\xE9(s))`, w);
};
var checkImmediateVictory = (state) => {
  const [a, b] = state.players;
  const military2 = [a.force - b.force >= RULES.militaryVictory, b.force - a.force >= RULES.militaryVictory];
  const science2 = state.players.map((p) => distinctSymbols(p) >= RULES.scienceVictory);
  const reached = [military2[0] || science2[0], military2[1] || science2[1]];
  if (!reached[0] && !reached[1]) return false;
  const winner = reached[0] && reached[1] ? pointsWinner(state) : reached[0] ? 0 : 1;
  finish(state, winner, military2[winner] ? "military" : "science");
  return true;
};
var endTurn = (state, p, report) => {
  state.lastReport = report;
  state.turn += 1;
  if (checkImmediateVictory(state)) return;
  if (state.graceTurnsLeft !== null) {
    state.graceTurnsLeft -= 1;
  } else if (state.players[p].firstWonder) {
    state.graceTurnsLeft = RULES.graceTurnsPerPlayer * 2;
    log(state, `${state.players[p].name} pose la derni\xE8re pierre en premier ! Pr\xE9paratifs de l'inauguration : ${RULES.graceTurnsPerPlayer} derniers tours chacun`, p);
  }
  if (state.graceTurnsLeft === 0 || state.players[0].wonderDone && state.players[1].wonderDone) {
    finish(state, pointsWinner(state), "points");
    return;
  }
  state.pick += 1;
  if (state.pick >= state.order.length) {
    resolveAssault(state);
    if (state.age === 3) {
      finish(state, pointsWinner(state), "points");
      return;
    }
    const first = computeScore(state.players[0]).total <= computeScore(state.players[1]).total ? 0 : 1;
    dealAge(state, state.age + 1, first);
    return;
  }
  startTurn(state);
};
var submitAction = (state, p, action) => {
  const error = validateAction(state, p, action);
  if (error) throw new Error(error);
  const next = clone(state);
  const report = applyAction(next, p, action);
  endTurn(next, p, report);
  return next;
};

// src/engine/online.ts
var HIDDEN_CARD = CARDS[0].id;
var redact = (state, seat) => {
  const s = structuredClone(state);
  s.seed = 0;
  s.rng = 0;
  s.discoveryDeck = [];
  for (const slot of s.market) if (!slot.faceUp && !slot.taken) slot.cardId = HIDDEN_CARD;
  s.players.forEach((p, i) => {
    if (i !== seat && p.reserved) p.reserved = HIDDEN_CARD;
  });
  if (s.lastReport && s.lastReport.player !== seat && s.lastReport.action === "reserve") s.lastReport.cardId = HIDDEN_CARD;
  s.prologue.forEach((c, i) => {
    if (i !== seat && !c.chosen) c.wonders = ["", ""];
  });
  return s;
};
var CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export {
  BIOME_IDS,
  CODE_ALPHABET,
  beginAge,
  choosePrologue,
  createGame,
  redact,
  submitAction,
  validateAction
};
