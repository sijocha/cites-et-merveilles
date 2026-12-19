// Simulation IA contre IA : vérifie l'équilibrage sans interface.
import { chooseAction, type AIStrategy } from '../ai/simpleAI';
import { beginAge, choosePrologue, createGame, submitAction } from './gameEngine';
import type { BiomeId, GameState, PlayerIndex } from '../types/game';

export interface SimGame {
  biomes?: [BiomeId | undefined, BiomeId | undefined];
  strategies: [AIStrategy, AIStrategy];
  seed: number;
}

export const playAIGame = ({ biomes, strategies, seed }: SimGame): GameState => {
  let state = createGame(
    [
      { name: 'IA 1', isAI: true, biome: biomes?.[0] },
      { name: 'IA 2', isAI: true, biome: biomes?.[1] },
    ],
    seed,
  );
  for (const p of [0, 1] as PlayerIndex[]) {
    const c = state.prologue[p];
    state = choosePrologue(state, p, c.wonders[seed % 2], c.origins[(seed >>> 1) % 2]);
  }
  let guard = 0;
  while (state.phase !== 'finished') {
    if (++guard > 300) throw new Error('Partie bloquée');
    if (state.phase === 'ageIntro') {
      state = beginAge(state);
      continue;
    }
    const p = state.current;
    state = submitAction(state, p, chooseAction(state, p, strategies[p]));
  }
  return state;
};
