/**
 * Filtr Kalmana — implementacja dla układu LTI 2D.
 *
 * Model:
 *   x_{k+1} = A·x_k + B·u_k + w_k,  w ~ N(0, Q)
 *   y_k    = C·x_k + v_k,            v ~ N(0, R)
 *
 * Kalman utrzymuje stan średni x_hat i kowariancję P. Dwa kroki na sample:
 *   predict:  x_hat ← A·x_hat + B·u,  P ← A·P·A^T + Q
 *   update:   K = P·C^T·(C·P·C^T + R)^-1
 *             x_hat ← x_hat + K·(y - C·x_hat)
 *             P ← (I - K·C)·P
 *
 * Dla 2D z pomiarem skalarnym (C jest 1×2) wszystkie operacje są tanie.
 */

import { Mat2, Vec2, mul2, add2, sub2, transpose2, matVec2, I2 } from "@/lib/numerics/linalg2";

export type KalmanState = {
  x: Vec2; // estymata stanu
  P: Mat2; // kowariancja błędu estymacji
};

export function kalmanInit(x0: Vec2, P0: Mat2): KalmanState {
  return { x: x0, P: P0 };
}

/** Krok predykcji: x ← A x + B u, P ← A P A^T + Q. */
export function kalmanPredict(
  state: KalmanState,
  A: Mat2,
  B: Vec2,
  u: number,
  Q: Mat2,
): KalmanState {
  const Ax = matVec2(A, state.x);
  const x: Vec2 = [Ax[0] + B[0] * u, Ax[1] + B[1] * u];
  const APA = mul2(mul2(A, state.P), transpose2(A));
  const P = add2(APA, Q);
  return { x, P };
}

/**
 * Krok update z pomiarem skalarnym y i wierszowym C (1×2).
 * K = P C^T / (C P C^T + R)
 */
export function kalmanUpdate(
  state: KalmanState,
  C: Vec2, // wektor 1×2 (jak wiersz)
  y: number,
  R: number,
): KalmanState & { K: Vec2; innov: number } {
  const PCt: Vec2 = matVec2(state.P, C); // P · C^T (kolumna 2×1)
  const CPCt = C[0] * PCt[0] + C[1] * PCt[1]; // skalar
  const S = CPCt + R;
  const K: Vec2 = [PCt[0] / S, PCt[1] / S];
  const innov = y - (C[0] * state.x[0] + C[1] * state.x[1]);
  const x: Vec2 = [state.x[0] + K[0] * innov, state.x[1] + K[1] * innov];
  // P_new = (I - K C) P
  const KC: Mat2 = [
    [K[0] * C[0], K[0] * C[1]],
    [K[1] * C[0], K[1] * C[1]],
  ];
  const ImKC: Mat2 = sub2(I2 as Mat2, KC);
  const P = mul2(ImKC, state.P);
  return { x, P, K, innov };
}
