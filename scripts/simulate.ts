// npm run simulate -- [nombre de parties]
import { AI_STRATEGIES } from '../src/ai/simpleAI';
import { BIOME_IDS } from '../src/data/biomes';

import { playAIGame } from '../src/engine/simulation';
import { nextRandom } from '../src/engine/random';
import type { BiomeId } from '../src/types/game';

const N = Number(process.argv[2] ?? 2000);
let rng = 12345;
const rand = () => { const r = nextRandom(rng); rng = r.state; return r.value; };
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];

const ends: Record<string, number> = {};
const biomeWins: Record<string, [number, number]> = {};
const stratWins: Record<string, [number, number]> = {};
const wonderTurns: number[] = [];
const winnerScores: number[] = [];
let turns = 0;

for (let g = 0; g < N; g++) {
  const b1 = pick(BIOME_IDS);
  let b2: BiomeId = pick(BIOME_IDS);
  while (b2 === b1) b2 = pick(BIOME_IDS);
  const strategies = [pick(AI_STRATEGIES), pick(AI_STRATEGIES)] as const;
  const state = playAIGame({ biomes: [b1, b2], strategies: [...strategies], seed: g + 1 });
  const r = state.result!;
  ends[r.kind] = (ends[r.kind] ?? 0) + 1;
  turns += state.turn;
  ([0, 1] as const).forEach((p) => {
    const b = state.players[p].biome;
    const s = strategies[p];
    biomeWins[b] ??= [0, 0]; stratWins[s] ??= [0, 0];
    biomeWins[b][1]++; stratWins[s][1]++;
    if (r.winner === p) { biomeWins[b][0]++; stratWins[s][0]++; }
  });
  const done = state.log.find((l) => l.text.startsWith('Merveille achevée'));
  if (done) wonderTurns.push(done.turn);
  if (r.kind === 'points') winnerScores.push(r.scores[r.winner].total);

}

const pct = (a: number, b: number) => `${Math.round((100 * a) / b)} %`;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
console.log(`Parties : ${N}, tours moyens : ${(turns / N).toFixed(1)}`);
console.log('Fins :', Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, pct(v, N)])));
console.log('Victoires par biome :', Object.fromEntries(Object.entries(biomeWins).map(([k, [w, t]]) => [k, pct(w, t)])));
console.log('Victoires par stratégie :', Object.fromEntries(Object.entries(stratWins).map(([k, [w, t]]) => [k, pct(w, t)])));
console.log(`Merveille achevée dans ${pct(wonderTurns.length, N)} des parties, tour médian ${median(wonderTurns)}`);
console.log(`Score médian du vainqueur aux points : ${median(winnerScores)} PV`);
