// npm run simulate -- [nombre de parties]
import { AI_STRATEGIES } from '../src/ai/simpleAI';
import { playAIGame } from '../src/engine/simulation';
import { nextRandom } from '../src/engine/random';

const N = Number(process.argv[2] ?? 2000);
let rng = 12345;
const rand = () => { const r = nextRandom(rng); rng = r.state; return r.value; };
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];

const ends: Record<string, number> = {};
const stratWins: Record<string, [number, number]> = {};
const biomeWins: Record<string, [number, number]> = {};
const wonderWins: Record<string, [number, number]> = {};
const originWins: Record<string, [number, number]> = {};
const firstWonderTurn: number[] = [];
const firstWonderAge: Record<number, number> = {};
const stepsAtEnd: number[] = [];
const winnerScores: number[] = [];
let endCoins = 0, endStock = 0;
let turns = 0, sabotages = 0, raids = 0, sacrificeStalls = 0;
const tally = (m: Record<string, [number, number]>, k: string, won: boolean) => { m[k] ??= [0, 0]; m[k][1]++; if (won) m[k][0]++; };

for (let g = 0; g < N; g++) {
  const strategies = [pick(AI_STRATEGIES), pick(AI_STRATEGIES)] as const;
  const state = playAIGame({ strategies: [...strategies], seed: g + 1 });
  const r = state.result!;
  ends[r.kind] = (ends[r.kind] ?? 0) + 1;
  turns += state.turn - 1;
  ([0, 1] as const).forEach((p) => {
    const pl = state.players[p];
    const won = r.winner === p;
    tally(stratWins, strategies[p], won);
    tally(biomeWins, pl.biome, won);
    tally(wonderWins, pl.wonderId, won);
    tally(originWins, pl.originId, won);
    stepsAtEnd.push(pl.doneSteps.length);
    endCoins += pl.coins;
    endStock += Object.values(pl.stock).reduce((a, b) => a + b, 0);
  });
  const done = state.log.find((l) => l.text.includes('en premier'));
  if (done) firstWonderTurn.push(Math.ceil(done.turn / 2));
  if (done) { const age = state.log.filter((l) => l.turn <= done.turn && l.text.startsWith('Âge ')).length; firstWonderAge[age] = (firstWonderAge[age] ?? 0) + 1; }
  sabotages += state.log.filter((l) => l.text.includes('sabote')).length;
  raids += state.log.filter((l) => l.text.includes('raid')).length;
  if (r.kind === 'points') winnerScores.push(r.scores[r.winner].total);
}

const pct = (a: number, b: number) => `${Math.round((100 * a) / b)} %`;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
const rate = (m: Record<string, [number, number]>) => Object.fromEntries(Object.entries(m).map(([k, [w, t]]) => [k, pct(w, t)]));
console.log(`Parties : ${N}, tours par joueur en moyenne : ${(turns / N / 2).toFixed(1)}`);
console.log('Fins :', Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, pct(v, N)])));
console.log('Victoires par stratégie :', rate(stratWins));
console.log('Victoires par biome :', rate(biomeWins));
console.log('Victoires par merveille :', rate(wonderWins));
console.log('Victoires par origine :', rate(originWins));
console.log(`Première merveille achevée dans ${pct(firstWonderTurn.length, N)} des parties, au tour médian ${median(firstWonderTurn)} (par joueur, sur 36), par Âge :`, firstWonderAge);
console.log(`Étapes achevées en fin de partie (médiane) : ${median(stepsAtEnd)}`);
console.log(`Sabotages par partie : ${(sabotages / N).toFixed(2)}, raids par partie : ${(raids / N).toFixed(2)}`);
console.log(`Fin de partie, en moyenne : ${(endCoins / N / 2).toFixed(1)} pièces et ${(endStock / N / 2).toFixed(1)} matériaux en stock`);
console.log(`Score médian du vainqueur aux points : ${median(winnerScores)} PV`);
void sacrificeStalls;
