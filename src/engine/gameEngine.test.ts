import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/cards';
import { LAYOUTS, layoutSize } from '../data/layouts';
import { WONDER_BUDGET, WONDERS, getWonder } from '../data/wonders';
import { AI_STRATEGIES } from '../ai/simpleAI';
import {
  autoPlace,
  awaitingSacrifice,
  bagTotal,
  beginAge,
  buyPrice,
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
  it('contient 60 cartes, 20 par Âge', () => {
    expect(CARDS).toHaveLength(60);
    for (const age of [1, 2, 3]) expect(CARDS.filter((c) => c.age === age)).toHaveLength(20);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(60);
  });
  it('chaque disposition du marché a 20 places', () => {
    for (const age of [1, 2, 3] as const) for (const l of LAYOUTS[age]) expect(layoutSize(l)).toBe(20);
  });
  it('chaque merveille respecte le gabarit (6 à 9 étapes, 22 PV, 3 grandes étapes)', () => {
    for (const w of WONDERS) {
      expect(w.steps.length).toBeGreaterThanOrEqual(WONDER_BUDGET.minSteps);
      expect(w.steps.length).toBeLessThanOrEqual(WONDER_BUDGET.maxSteps);
      expect(w.steps.reduce((s, x) => s + x.pv, 0)).toBe(WONDER_BUDGET.pv);
      expect(w.steps.filter((x) => x.major)).toHaveLength(WONDER_BUDGET.majorSteps);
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
    expect(s.market).toHaveLength(20);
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
  it("suit l'ordre A B B A", () => {
    const s = newGame();
    const a = s.order[0];
    expect(s.order.slice(0, 4)).toEqual([a, a === 0 ? 1 : 0, a === 0 ? 1 : 0, a]);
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
  it('pose les matériaux en cascade et attend un sacrifice sur une grande étape', () => {
    let s = newGame();
    const p = s.current;
    const me = s.players[p];
    const first = getWonder(me.wonderId).steps[0];
    me.stock = { ...emptyBag(), ...first.recipe };
    const place = autoPlace(me);
    expect(bagTotal(place)).toBe(bagTotal(first.recipe));
    s = submitAction(s, p, { ...sell(s), place });
    expect(s.players[p].steps).toBe(0);
    expect(awaitingSacrifice(s.players[p])).toBe(true);
    // Au tour suivant de ce joueur, le sacrifice achève la Fondation.
    while (s.current !== p) s = submitAction(s, s.current, sell(s));
    const slot = firstTakable(s);
    const cardId = s.market.find((x) => x.id === slot)!.cardId;
    s = submitAction(s, p, { slot, action: 'sacrifice' });
    expect(s.players[p].steps).toBe(1);
    expect(s.players[p].sacrificed).toEqual([cardId]);
  });
  it('refuse des matériaux inutiles et un sacrifice sans grande étape remplie', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].stock.bois = 9;
    expect(validateAction(s, p, { ...sell(s), place: { bois: 9 } })).toMatch(/servent pas/);
    expect(validateAction(s, p, { slot: firstTakable(s), action: 'sacrifice' })).toMatch(/sacrifice/);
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
    s.players[o].site.argile = 1;
    const n = submitAction(s, p, { slot, action: 'build', raidTarget: 'argile' });
    expect(n.lastReport?.raid).toEqual({ target: 'argile', destroyed: 2 });
    expect(n.players[o].site.argile).toBe(1);
  });
  it('le sabotage coûte de la Force et vide le chantier adverse, une fois par Âge', () => {
    const s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    s.players[p].force = 5;
    s.players[o].site = { ...emptyBag(), bois: 1, pierre: 2 };
    const n = submitAction(s, p, { ...sell(s), sabotage: true });
    expect(n.players[p].force).toBe(5 - RULES.sabotageForceCost);
    expect(bagTotal(n.players[o].site)).toBe(0);
  });
  it('la Trêve interdit le sabotage', () => {
    const s = newGame();
    s.eventId = 'treve';
    s.players[s.current].force = 9;
    s.players[s.current === 0 ? 1 : 0].site.bois = 2;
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
  it('15 de Force gagne immédiatement', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].force = RULES.militaryVictory - 1;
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
    me.steps = getWonder(me.wonderId).steps.length;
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
