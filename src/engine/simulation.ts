// Simulation IA contre IA : vérifie l'équilibrage sans interface.
import { chooseAction, type AIStrategy } from '../ai/simpleAI';
import { beginAge, createGame, submitAction } from './gameEngine';
import type { BiomeId, GameState } from '../types/game';

export interface SimGame {
  biome?: BiomeId;
  strategies: [AIStrategy, AIStrategy];
  seed: number;
}

export const playAIGame = ({ biome, strategies, seed }: SimGame): GameState => {
  let state = createGame(
    [
      { name: 'IA 1', isAI: true },
      { name: 'IA 2', isAI: true },
    ],
    seed,
    { biome },
  );
  let guard = 0;
  while (!state.finished) {
    if (++guard > 200) throw new Error('Partie bloquée');
    if (state.awaitingAge) {
      state = beginAge(state);
      continue;
    }
    const p = state.current;
    state = submitAction(state, p, chooseAction(state, p, strategies[p]));
  }
  return state;
};
