/**
 * Klasyczna metoda Rungego-Kutty 4. rzędu.
 * Błąd lokalny O(dt⁵), globalny O(dt⁴).
 *
 * Standard dla układów oscylujących i wszystkiego, co wymaga dokładności
 * trajektorii (cart-pole, super-twisting). Dla prostych demonstracji
 * dyssypatywnych wystarczy `eulerStep`.
 */
export function rk4Step(
  f: (x: number[], u: number, t: number) => number[],
  x: number[],
  u: number,
  t: number,
  dt: number,
): number[] {
  const k1 = f(x, u, t);
  const x2 = x.map((xi, i) => xi + 0.5 * dt * k1[i]);
  const k2 = f(x2, u, t + 0.5 * dt);
  const x3 = x.map((xi, i) => xi + 0.5 * dt * k2[i]);
  const k3 = f(x3, u, t + 0.5 * dt);
  const x4 = x.map((xi, i) => xi + dt * k3[i]);
  const k4 = f(x4, u, t + dt);
  return x.map(
    (xi, i) =>
      xi + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]),
  );
}
