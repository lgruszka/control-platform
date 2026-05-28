/**
 * Deterministyczne PRNG do generowania powtarzalnego szumu w demach
 * robustności. Linear congruential generator (Numerical Recipes) — szybki
 * i wystarczający do wizualizacji szumu pomiarowego. NIE używać do
 * kryptografii.
 */

export function createRNG(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Box-Muller — szum gaussowski o zerowym średnim i odchyleniu std. */
export function gaussianNoise(rng: () => number, std: number): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
