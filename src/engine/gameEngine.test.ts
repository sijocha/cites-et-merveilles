import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/cards';
import { EVENTS } from '../data/events';
import { WONDER_BUDGET, WONDERS } from '../data/wonders';
import { AI_STRATEGIES } from '../ai/simpleAI';
import { accessibleCard, bagTotal, beginAge, computeScore, createGame, submitAction, validateAction } from './gameEngine';
import { playAIGame } from './simulation';
import { RULES } from './rules';
import type { BiomeId, GameState, TurnAction } from '../types/game';

/** Partie prête à jouer, avec un événement neutre pour les tests. */
const newGame = (seed = 1, biome: BiomeId = 'montagneux'): GameState => {
  const s = beginAge(createGame([{ name: 'A' }, { name: 'B' }], seed, { biome }));
  s.eventId = 'renaissance';
  return s;
};

const recycle = (column = 0): TurnAction => ({ column, action: 'recycleCoins' });
const firstColumn = (s: GameState) => s.market.findIndex((c) => c.length > 0);
const pass = (s: GameState) => submitAction(s, s.current, recycle(firstColumn(s)));
const putCard = (s: GameState, cardId: string) => {
  s.market[0][0] = { cardId, faceUp: true };
};

describe('catalogue', () => {
  it('contient 60 cartes : 24 / 14 / 12 / 10, 20 par Âge', () => {
    expect(CARDS).toHaveLength(60);
    const count = (f: string) => CARDS.filter((c) => c.family === f).length;
    expect([count('INFRASTRUCTURE'), count('MILITARY'), count('SCIENTIFIC'), count('PRESTIGE')]).toEqual([24, 14, 12, 10]);
    for (const age of [1, 2, 3]) expect(CARDS.filter((c) => c.age === age)).toHaveLength(20);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(60);
  });

  it('coûts entre 2 et 6 pièces', () => {
    for (const c of CARDS) {
      expect(c.coinCost).toBeGreaterThanOrEqual(2);
      expect(c.coinCost).toBeLessThanOrEqual(6);
    }
  });

  it('chaque merveille respecte le gabarit commun', () => {
    for (const w of WONDERS) {
      const last = w.segments[w.segments.length - 1];
      expect(w.segments.length).toBeGreaterThanOrEqual(WONDER_BUDGET.minSegments);
      expect(w.segments.length).toBeLessThanOrEqual(WONDER_BUDGET.maxSegments);
      expect(last.total).toBe(WONDER_BUDGET.total);
      expect(last.blocs).toBe(WONDER_BUDGET.blocs);
      expect(w.segments.reduce((s, x) => s + x.pv, 0)).toBe(WONDER_BUDGET.pv);
    }
  });

  it('le marché utilise toutes les cartes non retirées', () => {
    expect(RULES.marketColumns.reduce((a, b) => a + b, 0)).toBe(20 - RULES.removedPerAge);
  });

  it('a assez d’événements pour 3 Âges', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(3);
  });
});

describe('mise en place', () => {
  it('tire un biome commun et attend la validation du passage de l’Âge I', () => {
    const s = createGame([{ name: 'A' }, { name: 'B' }], 3);
    expect(s.awaitingAge).toBe(true);
    expect(s.wonderId).not.toBe('');
    expect(validateAction(s, s.current, recycle())).toMatch(/passage/);
  });

  it('dispose 3 colonnes alternant face visible / face cachée', () => {
    const s = newGame();
    expect(s.market.map((c) => c.length)).toEqual([...RULES.marketColumns]);
    for (const col of s.market) col.forEach((slot, i) => expect(slot.faceUp).toBe(i % 2 === 0));
  });

  it('suit l’ordre serpent A B B A', () => {
    const s = newGame();
    const [a, b] = [s.order[0], s.order[1]];
    expect(a).not.toBe(b);
    expect(s.order.slice(0, 8)).toEqual([a, b, b, a, a, b, b, a]);
  });

  it('démarre à 0 pièce : seul le premier joueur a reçu son revenu', () => {
    const s = newGame();
    expect(s.players[s.current].coins).toBe(RULES.baseIncome);
    expect(s.players[s.current === 0 ? 1 : 0].coins).toBe(0);
  });

  it('est déterministe pour une même graine', () => {
    expect(newGame(42).market).toEqual(newGame(42).market);
    expect(newGame(42).market).not.toEqual(newGame(43).market);
  });
});

describe('tour de jeu', () => {
  it('refuse de jouer hors de son tour', () => {
    const s = newGame();
    expect(validateAction(s, s.current === 0 ? 1 : 0, recycle())).toMatch(/pas ton tour/);
  });

  it('retourne la carte cachée qui devient accessible', () => {
    const s = newGame();
    expect(s.market[0][1].faceUp).toBe(false);
    const next = submitAction(s, s.current, recycle(0));
    expect(next.market[0][0].faceUp).toBe(true);
    expect(next.market[0]).toHaveLength(RULES.marketColumns[0] - 1);
  });

  it('refuse une construction trop chère', () => {
    const s = newGame();
    s.players[s.current].coins = 0;
    expect(validateAction(s, s.current, { column: 0, action: 'build' })).toMatch(/Pas assez/);
  });

  it('paie la carte et l’ajoute à la cité', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].coins = 20;
    s.players[p].reserve = { bois: 2, metal: 2, pierre: 2, bloc: 0 };
    const cardId = accessibleCard(s, 0)!;
    const next = submitAction(s, p, { column: 0, action: 'build' });
    expect(next.players[p].built).toContain(cardId);
    expect(next.lastReport?.cardId).toBe(cardId);
  });

  it('recycle contre 1 Bloc', () => {
    const s = newGame();
    const p = s.current;
    const next = submitAction(s, p, { column: 0, action: 'recycleBloc' });
    expect(next.players[p].reserve.bloc).toBe(1);
  });

  it('limite la réserve secrète à une carte par Âge', () => {
    let s = newGame();
    const p = s.current;
    s = submitAction(s, p, { column: 0, action: 'reserve' });
    expect(s.players[p].reserved).not.toBeNull();
    while (s.current !== p) s = pass(s);
    expect(validateAction(s, p, { column: firstColumn(s), action: 'reserve' })).toMatch(/occupée|Une seule/);
  });

  it("scelle automatiquement l'excédent au-delà du plafond", () => {
    let s = newGame();
    const p = s.current === 0 ? 1 : 0;
    s.players[p].reserve = { bois: 6, metal: 5, pierre: 0, bloc: 0 };
    s = pass(s);
    expect(s.current).toBe(p);
    expect(bagTotal(s.players[p].reserve)).toBe(RULES.reserveCap);
    expect(s.players[p].gauge.total).toBe(1);
  });

  it('valide un segment de merveille quand la jauge atteint son seuil', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].reserve = { bois: 0, metal: 5, pierre: 0, bloc: 6 };
    const next = submitAction(s, p, { ...recycle(), seal: { metal: 5, bloc: 6 } });
    expect(next.players[p].segments).toBe(1);
    expect(next.lastReport?.newSegments).toBe(1);
  });
});

describe('sabotage', () => {
  it('sacrifie de la Force pour endommager la merveille adverse', () => {
    const s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    s.players[p].force = 6;
    s.players[o].gauge = { total: 12, bloc: 6 };
    s.players[o].segments = 1;
    const next = submitAction(s, p, { ...recycle(), sabotage: true });
    expect(next.players[p].force).toBe(6 - RULES.sabotageForceCost);
    expect(next.players[o].gauge.total).toBe(12 - RULES.sabotageDamage.total);
    expect(next.players[o].segments).toBe(0);
  });

  it('exige assez de Force', () => {
    const s = newGame();
    s.players[s.current === 0 ? 1 : 0].gauge = { total: 5, bloc: 2 };
    expect(validateAction(s, s.current, { ...recycle(), sabotage: true })).toMatch(/Force/);
  });

  it('est interdit pendant la Trêve sacrée', () => {
    const s = newGame();
    s.eventId = 'treve';
    s.players[s.current].force = 10;
    s.players[s.current === 0 ? 1 : 0].gauge = { total: 5, bloc: 2 };
    expect(validateAction(s, s.current, { ...recycle(), sabotage: true })).toMatch(/Trêve/);
  });
});

describe('fin de partie', () => {
  it('donne la victoire militaire immédiate à 15 de Force', () => {
    const s = newGame();
    const p = s.current;
    putCard(s, CARDS.find((c) => c.family === 'MILITARY' && c.age === 1)!.id);
    s.players[p].force = 14;
    s.players[p].coins = 10;
    const next = submitAction(s, p, { column: 0, action: 'build' });
    expect(next.result).toMatchObject({ winner: p, kind: 'military' });
  });

  it('donne la victoire scientifique à 5 symboles distincts', () => {
    const s = newGame();
    const p = s.current;
    s.players[p].symbols = ['rouage', 'astrolabe', 'alambic', 'balance'];
    putCard(s, 'sci_04');
    s.players[p].coins = 10;
    const next = submitAction(s, p, { column: 0, action: 'build' });
    expect(next.result).toMatchObject({ winner: p, kind: 'science' });
  });

  it('rend la merveille unique et accorde 2 tours de grâce à chacun', () => {
    let s = newGame();
    const p = s.current;
    const o = p === 0 ? 1 : 0;
    s.players[p].gauge = { total: 39, bloc: 21 };
    s.players[p].reserve.bois = 1;
    s.players[o].gauge = { total: 40, bloc: 21 };
    s.players[o].segments = 2;
    s = submitAction(s, p, { ...recycle(), seal: { bois: 1 } });
    expect(s.players[p].uniqueWonder).toBe(true);
    expect(s.graceTurnsLeft).toBe(RULES.graceTurnsPerPlayer * 2);
    for (let i = 0; i < RULES.graceTurnsPerPlayer * 2 - 1; i++) s = pass(s);
    expect(s.players[o].uniqueWonder).toBe(false);
    expect(s.finished).toBe(false);
    s = pass(s);
    expect(s.finished).toBe(true);
    expect(s.result?.scores[p].unique).toBe(RULES.uniqueWonderPv);
  });

  it("résout l'Assaut en fin d'Âge et attend le passage à l'Âge II", () => {
    let s = newGame();
    s.players[0].force = 3;
    while (s.age === 1) s = pass(s);
    expect(s.awaitingAge).toBe(true);
    expect(s.age).toBe(2);
    expect(s.players[0].assaultPv).toBe(RULES.assaultPv[0]);
    expect(computeScore(s, s.players[0]).military).toBe(RULES.assaultPv[0]);
  });
});

describe('cohérence sur parties complètes IA contre IA', () => {
  it('termine chaque partie sans état invalide', () => {
    const biomes: BiomeId[] = ['montagneux', 'fluvial', 'desertique', 'littoral'];
    for (let seed = 1; seed <= 60; seed++) {
      const s = playAIGame({ biome: biomes[seed % 4], strategies: [AI_STRATEGIES[seed % 4], AI_STRATEGIES[(seed + 2) % 4]], seed });
      expect(s.finished).toBe(true);
      expect(s.players.every((p) => p.turnsPlayed <= 24)).toBe(true);
      expect(s.players.filter((p) => p.uniqueWonder).length).toBeLessThanOrEqual(1);
      for (const p of s.players) {
        expect(p.coins).toBeGreaterThanOrEqual(0);
        expect(p.force).toBeGreaterThanOrEqual(0);
        for (const v of Object.values(p.reserve)) expect(v).toBeGreaterThanOrEqual(0);
        expect(p.gauge.bloc).toBeLessThanOrEqual(p.gauge.total);
      }
    }
  });

  it('rejoue exactement une partie à partir de sa graine', () => {
    const a = playAIGame({ strategies: ['wonder', 'science'], seed: 7 });
    const b = playAIGame({ strategies: ['wonder', 'science'], seed: 7 });
    expect(a.result).toEqual(b.result);
    expect(a.log).toEqual(b.log);
  });
});
