/**
 * Plant trzeciego rzędu — kaskada trzech identycznych pierwszorzędowych członów:
 *
 *   G(s) = 1/(s+1)³
 *
 * W postaci stanowej (kaskadowej):
 *   ẋ_1 = -x_1 + u
 *   ẋ_2 = -x_2 + x_1
 *   ẋ_3 = -x_3 + x_2
 *   y = x_3
 *
 * Standardowy benchmark dla strojenia Zieglera-Nicholsa — w przeciwieństwie
 * do drugorzędowego masa-sprężyna-tłumik, ten plant pozwala doprowadzić
 * pętlę do oscylacji granicznej pod regulatorem czysto proporcjonalnym
 * (faza obraca się o 180° w paśmie roboczym).
 *
 * Granica oscylacji: K_u = 8, T_u = 2π/√3 ≈ 3.63 s.
 */

export const THIRD_ORDER_KU = 8;
export const THIRD_ORDER_TU = (2 * Math.PI) / Math.sqrt(3);

export function thirdOrderRhs() {
  return (state: number[], u: number, _t: number): number[] => {
    const [x1, x2, x3] = state;
    return [
      -x1 + u,
      -x2 + x1,
      -x3 + x2,
    ];
  };
}

/** y = x_3 — wyjście to ostatnia zmienna stanu. */
export function thirdOrderOutput(state: number[]): number {
  return state[2];
}
