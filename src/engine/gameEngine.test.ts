import { describe, expect, it } from 'vitest';
import { CARDS, getCard } from '../data/cards';
import { WONDER_BUDGET, WONDERS } from '../data/wonders';
import { BIOME_IDS } from '../data/biomes';
import { AI_STRATEGIES } from '../ai/simpleAI';
import { bagTotal, computeScore, createGame, legalActions, submitAction, validateAction } from './gameEngine';
import { playAIGame } from './simulation';
import { RULES } from './rules';
import type { GameState, PlayerIndex, TurnAction } from '../types/game';

const newGame = (seed = 1) =>
  createGame(
    [
      { name: 'A', biome: 'montagneux' },
      { name: 'B', biome: 'littoral' },
    ],
    seed,
  );

const recycle = (s: GameState, p: PlayerIndex): TurnAction => ({ cardId: s.hands[p][0], action: 'recycleCoins' });
const playBoth = (s: GameState, a: TurnAction, b: TurnAction) => submitAction(submitAction(s, 0, a), 1, b);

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
      for (let i = 1; i < w.segments.length; i++) expect(w.segments[i].total).toBeGreaterThan(w.segments[i - 1].total);
    }
  });
});

describe('mise en place et production', () => {
  it('distribue 2 mains de 8 et retire 4 cartes', () => {
    const s = newGame();
    expect(s.hands[0]).toHaveLength(RULES.handSize);
    expect(s.hands[1]).toHaveLength(RULES.handSize);
    expect(s.removed).toHaveLength(RULES.removedPerAge);
  });

  it('verse le revenu du premier tour et les bonus de biome', () => {
    const s = newGame();
    expect(s.players[0].coins).toBe(RULES.startingCoins + RULES.baseIncome);
    expect(s.players[0].reserve.metal).toBe(1);
    expect(s.players[1].coins).toBe(RULES.startingCoins + RULES.baseIncome + 1);
  });

  it('est déterministe pour une même graine', () => {
    expect(newGame(42).hands).toEqual(newGame(42).hands);
    expect(newGame(42).hands).not.toEqual(newGame(43).hands);
  });

  it("scelle automatiquement l'excédent au-delà du plafond", () => {
    let s = newGame();
    s.players[0].reserve = { bois: 6, metal: 5, pierre: 0, bloc: 0 };
    s = playBoth(s, recycle(s, 0), recycle(s, 1));
    expect(bagTotal(s.players[0].reserve)).toBe(RULES.reserveCap);
    expect(s.players[0].gauge.total).toBe(2);
  });
});

describe('actions', () => {
  it('refuse une carte absente de la main', () => {
    const s = newGame();
    expect(validateAction(s, 0, { cardId: s.hands[1][0], action: 'recycleCoins' })).not.toBeNull();
  });

  it('refuse une construction trop chère', () => {
    const s = newGame();
    s.players[0].coins = 0;
    expect(validateAction(s, 0, { cardId: s.hands[0][0], action: 'build' })).toMatch(/Pas assez/);
  });

  it("paie la carte, l'ajoute à la cité et échange les mains", () => {
    const s = newGame();
    s.players[0].coins = 20;
    const cardId = s.hands[0][0];
    const otherHand = s.hands[1].slice(1);
    const next = playBoth(s, { cardId, action: 'build' }, recycle(s, 1));
    expect(next.players[0].built).toContain(cardId);
    expect(next.hands[0]).toEqual(otherHand);
    expect(next.turn).toBe(2);
  });

  it('recycle contre 1 Bloc', () => {
    const s = newGame();
    const next = playBoth(s, { cardId: s.hands[0][0], action: 'recycleBloc' }, recycle(s, 1));
    expect(next.players[0].reserve.bloc).toBe(1);
  });

  it('limite la réserve secrète à une carte par Âge', () => {
    let s = newGame();
    s = playBoth(s, { cardId: s.hands[0][0], action: 'reserve' }, recycle(s, 1));
    expect(s.players[0].reserved).not.toBeNull();
    expect(validateAction(s, 0, { cardId: s.hands[0][0], action: 'reserve' })).toMatch(/occupée|Une seule/);
  });

  it('scelle des ressources de façon irréversible', () => {
    const s = newGame();
    const next = playBoth(s, { ...recycle(s, 0), seal: { metal: 1 } }, recycle(s, 1));
    expect(next.players[0].gauge.total).toBe(1);
    expect(validateAction(s, 0, { ...recycle(s, 0), seal: { bloc: 3 } })).toMatch(/sceller/);
  });

  it('valide un segment de merveille et applique son bonus', () => {
    const s = newGame();
    s.players[0].reserve = { bois: 0, metal: 5, pierre: 0, bloc: 6 };
    const next = playBoth(s, { ...recycle(s, 0), seal: { metal: 5, bloc: 6 } }, recycle(s, 1));
    expect(next.players[0].segments).toBe(1);
    expect(next.players[0].force).toBe(2); // Colosse : +2 Force
  });
});

describe('fin de partie', () => {
  it('donne la victoire militaire immédiate à 15 de Force', () => {
    const s = newGame();
    s.players[1].force = 14;
    const mil = CARDS.find((c) => c.family === 'MILITARY' && c.age === 1)!;
    s.hands[1][0] = mil.id;
    s.players[1].coins = 10;
    const next = playBoth(s, recycle(s, 0), { cardId: mil.id, action: 'build' });
    expect(next.finished).toBe(true);
    expect(next.result).toMatchObject({ winner: 1, kind: 'military' });
  });

  it('donne la victoire scientifique à 5 symboles distincts', () => {
    const s = newGame();
    s.players[0].symbols = ['rouage', 'astrolabe', 'alambic', 'balance'];
    const parch = getCard('sci_04');
    s.hands[0][0] = parch.id;
    s.players[0].coins = 10;
    const next = playBoth(s, { cardId: parch.id, action: 'build' }, recycle(s, 1));
    expect(next.result).toMatchObject({ winner: 0, kind: 'science' });
  });

  it('accorde 2 tours de grâce après une merveille', () => {
    let s = newGame();
    s.players[0].gauge = { total: 39, bloc: 21 };
    s.players[0].reserve.bois = 1;
    s = playBoth(s, { ...recycle(s, 0), seal: { bois: 1 } }, recycle(s, 1));
    expect(s.graceTurnsLeft).toBe(2);
    s = playBoth(s, recycle(s, 0), recycle(s, 1));
    expect(s.finished).toBe(false);
    s = playBoth(s, recycle(s, 0), recycle(s, 1));
    expect(s.finished).toBe(true);
    expect(s.result?.kind).toBe('points');
  });

  it("résout l'Assaut en fin d'Âge", () => {
    let s = newGame();
    s.players[0].force = 3;
    for (let i = 0; i < RULES.handSize; i++) s = playBoth(s, recycle(s, 0), recycle(s, 1));
    expect(s.age).toBe(2);
    expect(s.players[0].assaultPv).toBe(RULES.assaultPv[0]);
    expect(computeScore(s.players[0]).military).toBe(RULES.assaultPv[0]);
  });
});

describe('cohérence sur parties complètes IA contre IA', () => {
  it('termine chaque partie sans état invalide', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const biomes = [BIOME_IDS[seed % 4], BIOME_IDS[(seed + 1) % 4]] as const;
      const strategies = [AI_STRATEGIES[seed % 4], AI_STRATEGIES[(seed + 2) % 4]] as const;
      const s = playAIGame({ biomes: [...biomes], strategies: [...strategies], seed });
      expect(s.finished).toBe(true);
      expect(s.turn).toBeLessThanOrEqual(24);
      for (const p of s.players) {
        expect(p.coins).toBeGreaterThanOrEqual(0);
        for (const v of Object.values(p.reserve)) expect(v).toBeGreaterThanOrEqual(0);
        expect(p.gauge.bloc).toBeLessThanOrEqual(p.gauge.total);
      }
      expect(legalActions(s, 0).length).toBeGreaterThanOrEqual(0);
    }
  });

  it('rejoue exactement une partie à partir de sa graine', () => {
    const game = { biomes: ['fluvial', 'desertique'] as const, strategies: ['wonder', 'science'] as const, seed: 7 };
    const a = playAIGame({ biomes: [...game.biomes], strategies: [...game.strategies], seed: 7 });
    const b = playAIGame({ biomes: [...game.biomes], strategies: [...game.strategies], seed: 7 });
    expect(a.result).toEqual(b.result);
    expect(a.log).toEqual(b.log);
  });
});
