// Générateur pseudo-aléatoire à graine (mulberry32) : permet le rejeu exact d'une partie.
export const nextRandom = (state: number): { value: number; state: number } => {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: s };
};

export const shuffle = <T,>(items: T[], rng: number): { result: T[]; rng: number } => {
  const result = [...items];
  let state = rng;
  for (let i = result.length - 1; i > 0; i--) {
    const r = nextRandom(state);
    state = r.state;
    const j = Math.floor(r.value * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return { result, rng: state };
};
