import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/cards';
import { LAYOUTS, layoutSize } from '../data/layouts';
import { WONDER_BUDGET, WONDERS, getWonder } from '../data/wonders';
import { AI_STRATEGIES } from '../ai/simpleAI';
import {
  autoPlace,
  availableSteps,
  awaitingSacrifice,
  bagTotal,
  beginAge,
  buyPrice,
  canAfford,
  cardCost,
  isChained,
  stockCap,
  choosePrologue,
  computeScore,
  createGame,
  emptyBag,
  isTakable,
  submitAction,
  takableSlots,
  validateAction,
} from './gameEngine';
import { playAIGame } from './simulation';
import { RULES } from './rules';
import type { GameState, PlayerIndex, TurnAction } from '../types/game';

/** Partie prête à jouer : prologue fait, Âge I lancé, événement neutre. */
const newGame = (seed = 1): GameState => {
  let s = createGame([{ name: 'A', biome: 'montagneux' }, { name: 'B', biome: 'fluvial' }], seed);
  for (const p of [0, 1] as PlayerIndex[]) s = choosePrologue(s, p, s.prologue[p].wonders[0], s.prologue[p].origins[0]);
  s.eventId = 'renaissance';
  return beginAge(s);
};
const firstTakable = (s: GameState) => takableSlots(s)[0].id;
const sell = (s: GameState): TurnAction => ({ slot: firstTakable(s), action: 'sell' });
const putCard = (s: GameState, cardId: string) => {
  const slot = s.market.find((x) => x.id === firstTakable(s))!;
  slot.cardId = cardId;
  return slot.id;
};

describe('catalogue', () => {
  it('contient 72 cartes, 24 par Âge', () => {
    expect(CARDS).toHaveLength(72);
    for (const age of [1, 2, 3]) expect(CARDS.filter((c) => c.age === age)).toHaveLength(24);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(72);
  });
  it('chaque disposition du marché a 24 places', () => {
    for (const age of [1, 2, 3] as const) for (const l of LAYOUTS[age]) expect(layoutSize(l)).toBe(24);
  });
  it('chaque disposition tient en paysage : 6 rangées au plus', () => {
    for (const age of [1, 2, 3] as const) for (const l of LAYOUTS[age]) expect(l.rows.length).toBeLessThanOrEqual(6);
  });
  it("5 rangées à l'Âge I, 6 aux Âges II et III, et chaque motif de faces couvre chaque carte", () => {
    for (const age of [1, 2, 3] as const)
      for (const l of LAYOUTS[age]) {
        expect(l.rows.length).toBe(age === 1 ? 5 : 6);
        if (!l.faces) continue;
        expect(l.faces).toHaveLength(l.rows.length);
        l.faces.forEach((f, r) => expect(f).toMatch(new RegExp(`^[ox]{${l.rows[r].length}}$`)));
      }
  });
  it("peu de cartes prenables au départ : 3 à l'Âge I, 2 ensuite, toutes dans la rangée de devant", () => {
    for (const age of [1, 2, 3] as const)
      for (const l of LAYOUTS[age]) {
        const last = l.rows.length - 1;
        expect(l.rows[last]).toHaveLength(age === 1 ? 3 : 2);
        // Chaque carte d'une autre rangée est recouverte par la rangée suivante.
        l.rows.slice(0, last).forEach((xs, r) => xs.forEach((x) => expect(l.rows[r + 1].some((y) => Math.abs(y - x) < 2)).toBe(true)));
        // Deux cartes d'une même rangée ne se superposent pas.
        l.rows.forEach((xs) => xs.slice(1).forEach((x, k) => expect(x - xs[k]).toBeGreaterThanOrEqual(2)));
      }
  });
  it('chaque merveille respecte le gabarit et son plan est cohérent', () => {
    for (const w of WONDERS) {
      expect(w.steps.length).toBeGreaterThanOrEqual(WONDER_BUDGET.minSteps);
      expect(w.steps.length).toBeLessThanOrEqual(WONDER_BUDGET.maxSteps);
      expect(w.steps.reduce((s, x) => s + x.pv, 0)).toBe(WONDER_BUDGET.pv);
      const majors = w.steps.filter((x) => x.major).length;
      expect(majors).toBeGreaterThanOrEqual(WONDER_BUDGET.minMajor);
      expect(majors).toBeLessThanOrEqual(WONDER_BUDGET.maxMajor);
      // Les prérequis pointent vers des étapes antérieures, et la dernière étape demande du Marbre.
      w.steps.forEach((st, i) => st.requires.forEach((r) => expect(r).toBeLessThan(i)));
      expect(w.steps[w.steps.length - 1].recipe.marbre).toBeGreaterThan(0);
    }
  });
});

describe('mise en place et prologue', () => {
  it('donne un biome distinct à chaque joueur et 2 merveilles différentes chacun', () => {
    const s = createGame([{ name: 'A' }, { name: 'B' }], 7);
    expect(s.players[0].biome).not.toBe(s.players[1].biome);
    expect(new Set([...s.prologue[0].wonders, ...s.prologue[1].wonders]).size).toBe(4);
    expect(s.phase).toBe('prologue');
    expect(s.players[0].coins).toBe(0);
  });
  it("applique l'origine et passe à l'écran d'Âge quand les deux ont choisi", () => {
    let s = createGame([{ name: 'A' }, { name: 'B' }], 3);
    s.prologue[0].origins = ['marchand', 'stratege'];
    s = choosePrologue(s, 0, s.prologue[0].wonders[1], 'marchand');
    expect(s.players[0].coins).toBe(6);
    expect(s.phase).toBe('prologue');
    s = choosePrologue(s, 1, s.prologue[1].wonders[0], s.prologue[1].origins[0]);
    expect(s.phase).toBe('ageIntro');
    expect(s.market).toHaveLength(24);
    expect(() => choosePrologue(s, 0, s.prologue[0].wonders[0], 'marchand')).toThrow();
  });
  it('verse le salaire au début du tour', () => {
    const s = newGame();
    expect(s.incomeThisTurn.coins).toBeGreaterThanOrEqual(RULES.salary);
  });
});

describe('marché', () => {
  it("seule la rangée de devant est prenable au départ, et la carte cachée se retourne quand on la libère", () => {
    let s = newGame(5);
    const last = Math.max(...s.market.map((x) => x.row));
    expect(s.market.filter((x) => x.row === last).every((x) => x.faceUp && isTakable(s.market, x))).toBe(true);
    expect(s.market.filter((x) => x.row === 0).every((x) => !isTakable(s.market, x))).toBe(true);
    for (let i = 0; i < 8; i++) s = submitAction(s, s.current, sell(s));
    for (const slot of s.market) if (isTakable(s.market, slot)) expect(slot.faceUp).toBe(true);
  });
  it('refuse une carte recouverte', () => {
    const s = newGame();
    const covered = s.market.find((x) => !isTakable(s.market, x))!;
    expect(validateAction(s, s.current, { slot: covered.id, action: 'sell' })).toMatch(/prenable/);
  });
  it("alterne une carte chacun : A B A B", () => {
    const s = newGame();
    const a = s.order[0];
    const b = a === 0 ? 1 : 0;
    expect(s.order.slice(0, 4)).toEqual([a, b, a, b]);
  });
});

describe('matériaux et chantier', () => {
  it("n'autorise l'achat que des matériaux débloqués, malus du biome compris", () => {
    const s = newGame();
    const p = s.current;
    s.players[p].coins = 10;
    expect(validateAction(s, p, { ...sell(s), buy: 'verre' })).toMatch(/Âge/);
    expect(validateAction(s, p, { ...sell(s), buy: 'bois' })).toBeNull();
    expect(buyPrice(s, s.players[0], 'bois')).toBe(RULES.buyPrice + 1); // Montagneux
  });
  it("ne pose que sur une étape ouverte, et une grande étape remplie attend un sacrifice", () => {
    let s = newGame();
    const p = s.current;
    s.players[p].wonderId = 'colosse';
    s.players[p].sites = getWonder('colosse').steps.map(() => emptyBag());
    const me = s.players[p];
    expect(availableSteps(me)).toEqual([0, 1]); // les deux pieds
    me.stock = { ...emptyBag(), pierre: 6, bois: 1, argile: 1 };
    expect(validateAction(s, p, { ...sell(s), place: { pierre: 3 }, placeStep: 2 })).toMatch(/ouverte/);
    s = submitAction(s, p, { ...sell(s), place: autoPlace(me, 1), placeStep: 1 });
    expect(s.players[p].doneSteps).toEqual([1]);
    expect(availableSteps(s.players[p])).toEqual([0, 3]); // la jambe droite s'ouvre
  });
  it('la grande étape se termine par un sacrifice, ou sans grâce à Architecture', () => {
    let s = newGame();
    const p = s.current;
    const me = s.players[p];
    me.wonderId = 'colosse';
    me.sites = getWonder('colosse').steps.map(() => emptyBag());
    me.doneSteps = [0, 1, 2, 3];
    me.stock = { ...emptyBag(), verre: 2, pierre: 4, bois: 2 };
    s = submitAction(s, p, { ...sell(s), place: autoPlace(me, 4), placeStep: 4 });
    expect(awaitingSacrifice(s, s.players[p])).toBe(4);
    while (s.current !== p) s = submitAction(s, s.current, sell(s));
    const slot = firstTakable(s);
    const cardId = s.market.find((x) => x.id === slot)!.cardId;
    s = submitAction(s, p, { slot, action: 'sacrifice', placeStep: 4 });
    expect(s.players[p].doneSteps).toContain(4);
    expect(s.players[p].sacrificed).toEqual([cardId]);

    const t = newGame();
    const q = t.current;
    const pl = t.players[q];
    pl.wonderId = 'colosse';
    pl.sites = getWonder('colosse').steps.map(() => emptyBag());
    pl.doneSteps = [0, 1, 2, 3];
    pl.permanents.push({ kind: 'noSacrifice' });
    pl.stock = { ...emptyBag(), verre: 2, pierre: 4, bois: 2 };
    expect(submitAction(t, q, { ...sell(t), place: autoPlace(pl, 4), placeStep: 4 }).players[q].doneSteps).toContain(4);
  });
  it('refuse des matériaux inutiles et un sacrifice sans grande étape remplie', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].stock.bois = 9;
    const step = availableSteps(s.players[p])[0];
    expect(validateAction(s, p, { ...sell(s), place: { bois: 9 }, placeStep: step })).toMatch(/servent pas/);
    expect(validateAction(s, p, { slot: firstTakable(s), action: 'sacrifice', placeStep: step })).toMatch(/sacrifice/);
  });
});

describe('science', () => {
  it('un symbole en double fait choisir une découverte parmi celles exposées', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].symbols = ['rouage'];
    s.players[p].coins = 10;
    const slot = putCard(s, CARDS.find((c) => c.symbol === 'rouage' && c.age === 1)!.id);
    expect(validateAction(s, p, { slot, action: 'build' })).toMatch(/découverte/);
    s.discoveryOffer = ['monnaie', ...s.discoveryOffer.filter((d) => d !== 'monnaie')].slice(0, 4);
    const n = submitAction(s, p, { slot, action: 'build', discovery: 'monnaie' });
    expect(n.players[p].discoveries).toEqual(['monnaie']);
    expect(n.discoveryOffer).not.toContain('monnaie');
    expect(n.discoveryOffer).toHaveLength(4);
  });
});

describe('agression', () => {
  it('un raid détruit le matériau choisi chez l’adversaire, jamais sur son chantier', () => {
    const s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    const slot = putCard(s, CARDS.find((c) => c.name === 'Pillards')!.id);
    s.players[p].coins = 10;
    s.players[o].stock.argile = 3;
    s.players[o].sites[0].argile = 1;
    const n = submitAction(s, p, { slot, action: 'build', raidTarget: 'argile' });
    expect(n.lastReport?.raid).toEqual({ target: 'argile', destroyed: 2 });
    expect(n.players[o].sites[0].argile).toBe(1);
  });
  it('le sabotage coûte de la Force et vide le chantier adverse, une fois par Âge', () => {
    const s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    s.players[p].force = 5;
    s.players[o].sites[0] = { ...emptyBag(), bois: 1, pierre: 2 };
    const n = submitAction(s, p, { ...sell(s), sabotage: true });
    expect(n.players[p].force).toBe(5 - RULES.sabotageForceCost);
    expect(bagTotal(n.players[o].sites[0])).toBe(0);
  });
  it('la Trêve interdit le sabotage', () => {
    const s = newGame();
    s.eventId = 'treve';
    s.players[s.current].force = 9;
    s.players[s.current === 0 ? 1 : 0].sites[0].bois = 2;
    expect(validateAction(s, s.current, { ...sell(s), sabotage: true })).toMatch(/Trêve/);
  });
});

describe('réserve', () => {
  it('se joue ou se vend plus tard', () => {
    let s = newGame();
    const p = s.current;
    s = submitAction(s, p, { slot: firstTakable(s), action: 'reserve' });
    expect(s.players[p].reserved).not.toBeNull();
    while (s.current !== p) s = submitAction(s, s.current, sell(s));
    const coins = s.players[p].coins;
    s = submitAction(s, p, { ...sell(s), sellReserved: true });
    expect(s.players[p].reserved).toBeNull();
    const salary = s.current === p ? s.incomeThisTurn.coins : 0;
    expect(s.players[p].coins - salary).toBe(coins + RULES.sellCoins + RULES.sellReservedCoins);
  });
});

describe('victoires', () => {
  it("la piste militaire fait perdre des pièces à chaque palier d'avance, une seule fois", () => {
    const s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    s.players[p].force = 3;
    s.players[o].coins = 20;
    s.players[p].coins = 10;
    const slot = putCard(s, CARDS.find((c) => c.name === 'Palissade')!.id);
    const n = submitAction(s, p, { slot, action: 'build' });
    expect(n.players[o].coins).toBe(20 - RULES.militaryLoot[0].coins + (n.current === o ? n.incomeThisTurn.coins : 0));
    expect(n.players[p].militaryLoot).toEqual([0]);
  });
  it("10 de Force d'avance gagnent immédiatement, pas 10 de Force tout court", () => {
    const s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    s.players[o].force = 5;
    s.players[p].force = RULES.militaryVictory;
    s.players[p].coins = 10;
    const slot0 = putCard(s, CARDS.find((c) => c.name === 'Palissade')!.id);
    expect(submitAction(s, p, { slot: slot0, action: 'build' }).result).toBeNull();
    s.players[p].force = RULES.militaryVictory + 4;
    const slot = putCard(s, CARDS.find((c) => c.name === 'Palissade')!.id);
    s.players[p].coins = 10;
    const n = submitAction(s, p, { slot, action: 'build' });
    expect(n.result).toMatchObject({ winner: p, kind: 'military' });
  });
  it('5 symboles distincts gagnent immédiatement', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].symbols = ['astrolabe', 'alambic', 'parchemin', 'balance'];
    s.players[p].coins = 10;
    const slot = putCard(s, CARDS.find((c) => c.symbol === 'rouage' && c.age === 1)!.id);
    expect(submitAction(s, p, { slot, action: 'build' }).result).toMatchObject({ winner: p, kind: 'science' });
  });
  it('compte la merveille et le bonus de la première achevée', () => {
    const s = newGame();
    const me = s.players[0];
    me.doneSteps = getWonder(me.wonderId).steps.map((_, i) => i);
    me.firstWonder = true;
    expect(computeScore(me).wonder).toBe(WONDER_BUDGET.pv);
    expect(computeScore(me).first).toBe(RULES.firstWonderPv);
  });
});

describe('simulation', () => {
  it('toutes les parties IA se terminent, de façon déterministe', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const strategies = [AI_STRATEGIES[seed % 4], AI_STRATEGIES[(seed >> 2) % 4]] as const;
      const a = playAIGame({ strategies: [...strategies], seed });
      expect(a.phase).toBe('finished');
      expect(a.result).not.toBeNull();
      if (seed <= 3) expect(playAIGame({ strategies: [...strategies], seed }).log).toEqual(a.log);
    }
  });
  it('une merveille ne peut pas être achevée avant l’Âge III', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = playAIGame({ strategies: ['wonder', 'wonder'], seed });
      const done = g.log.find((l) => l.text.includes('en premier'));
      if (done) expect(g.log.filter((l) => l.turn <= done.turn && l.text.startsWith('Âge 3')).length).toBe(1);
    }
  });
});

describe('chaînages et trésor (20/12)', () => {
  it('chaque chaînage pointe vers une carte d\'un Âge précédent', () => {
    for (const c of CARDS.filter((x) => x.chainFrom)) {
      const from = CARDS.find((x) => x.name === c.chainFrom);
      expect(from, `${c.name} → ${c.chainFrom}`).toBeDefined();
      expect(from!.age).toBeLessThan(c.age);
    }
  });
  it('une carte chaînée se bâtit sans pièces ni matériaux', () => {
    const s = newGame();
    const me = s.players[s.current];
    const card = CARDS.find((c) => c.name === 'Bibliothèque')!;
    expect(isChained(me, card)).toBe(false);
    me.built.push(CARDS.find((c) => c.name === 'Scriptorium')!.id);
    me.coins = 0;
    me.stock = emptyBag();
    expect(isChained(me, card)).toBe(true);
    expect(cardCost(s, me, card)).toBe(0);
    expect(canAfford(s, me, card)).toBe(true);
  });
  it('les matériaux restants comptent dans le trésor comme des pièces', () => {
    const s = newGame();
    const me = s.players[0];
    me.coins = 4;
    me.stock = { ...emptyBag(), bois: 2 };
    expect(computeScore(me).coins).toBe(Math.floor(6 / RULES.coinsPerPv));
  });
  it("l'achat reste possible avec un stock plein", () => {
    const s = newGame();
    const me = s.players[s.current];
    me.coins = 10;
    me.stock = { ...emptyBag(), pierre: stockCap(s, me) };
    const slot = s.market.find((x) => isTakable(s.market, x))!;
    expect(validateAction(s, s.current, { slot: slot.id, action: 'sell', buy: 'bois' })).toBeNull();
  });
});
