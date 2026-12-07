// Simulation IA contre IA : vérifie l'équilibrage sans interface.
import { chooseAction, type AIStrategy } from '../ai/simpleAI';
import { createGame, submitAction } from './gameEngine';
import type { BiomeId, GameState } from '../types/game';

export interface SimGame {
  biomes: [BiomeId, BiomeId];
  strategies: [AIStrategy, AIStrategy];
  seed: number;
}

export const playAIGame = ({ biomes, strategies, seed }: SimGame): GameState => {
  let state = createGame(
    [
      { name: 'IA 1', biome: biomes[0], isAI: true },
      { name: 'IA 2', biome: biomes[1], isAI: true },
    ],
    seed,
  );
  let guard = 0;
  while (!state.finished) {
    if (++guard > 200) throw new Error('Partie bloquée');
    state = submitAction(state, 0, chooseAction(state, 0, strategies[0]));
    state = submitAction(state, 1, chooseAction(state, 1, strategies[1]));
  }
  return state;
};
