// npm run simulate -- [nombre de parties]
import { AI_STRATEGIES } from '../src/ai/simpleAI';
import { playAIGame } from '../src/engine/simulation';
import { nextRandom } from '../src/engine/random';

const N = Number(process.argv[2] ?? 2000);
let rng = 12345;
const rand = () => { const r = nextRandom(rng); rng = r.state; return r.value; };
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];

const ends: Record<string, number> = {};
const biomeEnds: Record<string, Record<string, number>> = {};
const stratWins: Record<string, [number, number]> = {};
const wonderTurns: number[] = [];
const winnerScores: number[] = [];

let turns = 0;
let sabotages = 0;

for (let g = 0; g < N; g++) {
  const strategies = [pick(AI_STRATEGIES), pick(AI_STRATEGIES)] as const;
  const state = playAIGame({ strategies: [...strategies], seed: g + 1 });
  const r = state.result!;
  ends[r.kind] = (ends[r.kind] ?? 0) + 1;
  biomeEnds[state.biome] ??= {};
  biomeEnds[state.biome][r.kind] = (biomeEnds[state.biome][r.kind] ?? 0) + 1;
  turns += state.turn;
  ([0, 1] as const).forEach((p) => {
    const s = strategies[p];
    stratWins[s] ??= [0, 0];
    stratWins[s][1]++;
    if (r.winner === p) stratWins[s][0]++;
  });
  
  const done = state.log.find((l) => l.text.includes('merveille unique'));
  if (done) {

    wonderTurns.push(Math.ceil(done.turn / 2));

  }
  sabotages += state.log.filter((l) => l.text.includes('sabot')).length;
  if (r.kind === 'points') winnerScores.push(r.scores[r.winner].total);
}

const pct = (a: number, b: number) => `${Math.round((100 * a) / b)} %`;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
console.log(`Parties : ${N}, tours par joueur en moyenne : ${(turns / N / 2).toFixed(1)}`);
console.log('Fins :', Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, pct(v, N)])));
for (const [b, e] of Object.entries(biomeEnds)) {
  const n = Object.values(e).reduce((a, c) => a + c, 0);
  console.log(`  ${b} :`, Object.fromEntries(Object.entries(e).map(([k, v]) => [k, pct(v, n)])));
}
console.log('Victoires par stratégie :', Object.fromEntries(Object.entries(stratWins).map(([k, [w, t]]) => [k, pct(w, t)])));
console.log(`Merveille unique achevée dans ${pct(wonderTurns.length, N)} des parties, au tour médian ${median(wonderTurns)} (par joueur, sur 24)`);
console.log(`Score médian du vainqueur aux points : ${median(winnerScores)} PV`);
