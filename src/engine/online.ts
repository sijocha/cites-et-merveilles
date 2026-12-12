// Parties en ligne : ce que chaque joueur a le droit de voir, et la vue « en miroir » du second joueur.
// Pur et sans DOM : le serveur (fonction Supabase) et le client s'en servent tous les deux.
import { CARDS } from '../data/cards';
import type { GameState, PlayerIndex } from '../types/game';

/** Carte bouche-trou : remplace les cartes cachées (dos du marché, réserve adverse). Elle ne révèle rien. */
export const HIDDEN_CARD = CARDS[0].id;

/**
 * La partie vue par un joueur (`seat`), ou par un spectateur (`null`) : on retire la graine et l'état du hasard
 * (qui permettraient de prédire la suite), la pioche des découvertes, les cartes face cachée du marché,
 * la réserve de l'adversaire et la carte qu'il vient de mettre en réserve.
 */
export const redact = (state: GameState, seat: PlayerIndex | null): GameState => {
  const s = structuredClone(state);
  s.seed = 0;
  s.rng = 0;
  s.discoveryDeck = [];
  for (const slot of s.market) if (!slot.faceUp && !slot.taken) slot.cardId = HIDDEN_CARD;
  s.players.forEach((p, i) => {
    if (i !== seat && p.reserved) p.reserved = HIDDEN_CARD;
  });
  if (s.lastReport && s.lastReport.player !== seat && s.lastReport.action === 'reserve') s.lastReport.cardId = HIDDEN_CARD;
  // Les merveilles proposées à l'autre ne regardent que lui tant qu'il n'a pas choisi.
  s.prologue.forEach((c, i) => {
    if (i !== seat && !c.chosen) c.wonders = ['', ''];
  });
  return s;
};

const swap = (p: PlayerIndex): PlayerIndex => (p === 0 ? 1 : 0);

/**
 * Vue en miroir pour le second joueur : l'écran de jeu se dessine toujours du point de vue du joueur 0.
 * Les emplacements du marché ne changent pas, donc une action choisie sur la vue miroir vaut pour la vraie partie.
 */
export const mirror = (state: GameState): GameState => {
  const s = structuredClone(state);
  s.players = [s.players[1], s.players[0]];
  s.prologue = [s.prologue[1], s.prologue[0]];
  s.order = s.order.map(swap);
  s.current = swap(s.current);
  if (s.lastReport) s.lastReport.player = swap(s.lastReport.player);
  s.log = s.log.map((l) => (l.player === undefined ? l : { ...l, player: swap(l.player) }));
  if (s.result) s.result = { ...s.result, winner: swap(s.result.winner), scores: [s.result.scores[1], s.result.scores[0]] };
  return s;
};

/** Code de partie : 6 lettres faciles à dicter (sans I, O, 0, 1). */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
