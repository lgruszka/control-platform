/**
 * Krok metody Eulera: x_{k+1} = x_k + dt * f(x_k, u, t).
 *
 * Najprostszy schemat całkowania — błąd lokalny O(dt²), globalny O(dt).
 * Dla układów dyssypatywnych z dt ≤ 0.05 s daje błąd ~kilka %, więc
 * wystarcza do prostych demonstracji dydaktycznych. Gdy potrzebujesz
 * większej dokładności (cart-pole, super-twisting) — użyj rk4.
 */
export function eulerStep(
  f: (x: number[], u: number, t: number) => number[],
  x: number[],
  u: number,
  t: number,
  dt: number,
): number[] {
  const dxdt = f(x, u, t);
  return x.map((xi, i) => xi + dt * dxdt[i]);
}
