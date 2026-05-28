/**
 * MPC dla planta drugiego rzędu (B jest wektorem 2×1, sterowanie skalarne).
 *
 * Plant w postaci dyskretnej: x_{k+1} = A·x_k + B·u_k.
 *
 * Funkcja kosztu na horyzoncie N:
 *   J = Σ_{k=0..N-1} [x_k^T Q x_k + R u_k^2]  +  x_N^T P_f x_N
 *
 * Implementacja:
 *   - solveDARE: iteracyjny solver dla LQR (∞-horizon).
 *   - finiteHorizonGain: cofająca rekurencja Riccatiego dla horyzontu N,
 *     zwraca K_0 (gain pierwszego kroku — to ten faktycznie aplikowany).
 *   - solveBoxQP: projected gradient dla QP z ograniczeniami pudełkowymi
 *     |u_k| ≤ u_max — wystarczy do prezentacji „jak ograniczenie deformuje
 *     trajektorię predykowaną".
 */

import { Mat2, Vec2, mul2, add2, sub2, transpose2, matVec2 } from "@/lib/numerics/linalg2";

// ─── Discretyzacja ciągłego (A, B) z krokiem dt — schemat zerowego rzędu ─

export function discretize(
  A: Mat2,
  B: Vec2,
  dt: number,
): { Ad: Mat2; Bd: Vec2 } {
  // Pierwszego rzędu: A_d = I + A·dt, B_d = B·dt. Dla małych dt (dt < 0.1)
  // błąd jest <1% — wystarczy do MPC pedagogicznego. Dla większej dokładności
  // użyj expm i całki — ale w tym module nie potrzebne.
  const Ad: Mat2 = [
    [1 + A[0][0] * dt, A[0][1] * dt],
    [A[1][0] * dt, 1 + A[1][1] * dt],
  ];
  const Bd: Vec2 = [B[0] * dt, B[1] * dt];
  return { Ad, Bd };
}

// ─── DARE — iteracyjny solver dla LQR ────────────────────────────────────

export function solveDARE(
  A: Mat2,
  B: Vec2,
  Q: Mat2,
  R: number,
  iters = 500,
): Mat2 {
  let P: Mat2 = [
    [Q[0][0], Q[0][1]],
    [Q[1][0], Q[1][1]],
  ];
  for (let i = 0; i < iters; i++) {
    // K = (R + B^T P B)^-1 · B^T P A
    const PB: Vec2 = matVec2(P, B);
    const BtPB = B[0] * PB[0] + B[1] * PB[1];
    const denom = R + BtPB;
    const At = transpose2(A);
    const AtP = mul2(At, P);
    // A^T P B (vector 2×1)
    const AtPB: Vec2 = [
      AtP[0][0] * B[0] + AtP[0][1] * B[1],
      AtP[1][0] * B[0] + AtP[1][1] * B[1],
    ];
    // K = AtPB / denom (vector 2×1, then transposed = row vector)
    const K0 = AtPB[0] / denom;
    const K1 = AtPB[1] / denom;
    // A^T P A
    const AtPA = mul2(AtP, A);
    // A^T P B · K (outer product, but K is row vector, AtPB is col → outer → 2×2)
    const AtPB_K: Mat2 = [
      [AtPB[0] * K0, AtPB[0] * K1],
      [AtPB[1] * K0, AtPB[1] * K1],
    ];
    const Pnew: Mat2 = add2(sub2(AtPA, AtPB_K), Q);
    const diff =
      Math.abs(Pnew[0][0] - P[0][0]) +
      Math.abs(Pnew[0][1] - P[0][1]) +
      Math.abs(Pnew[1][0] - P[1][0]) +
      Math.abs(Pnew[1][1] - P[1][1]);
    P = Pnew;
    if (diff < 1e-12) break;
  }
  return P;
}

export function lqrGain(A: Mat2, B: Vec2, Q: Mat2, R: number): Vec2 {
  const P = solveDARE(A, B, Q, R);
  const PB: Vec2 = matVec2(P, B);
  const BtPB = B[0] * PB[0] + B[1] * PB[1];
  const denom = R + BtPB;
  const At = transpose2(A);
  const AtP = mul2(At, P);
  const AtPB: Vec2 = [
    AtP[0][0] * B[0] + AtP[0][1] * B[1],
    AtP[1][0] * B[0] + AtP[1][1] * B[1],
  ];
  return [AtPB[0] / denom, AtPB[1] / denom];
}

// ─── Skończony horyzont — Riccati cofająca ───────────────────────────────

/**
 * Zwraca K_0 — gain pierwszego kroku dla horyzontu N. K zmienia się w
 * czasie wewnątrz horyzontu, ale receding-horizon MPC stosuje tylko K_0.
 *
 * Zwraca też pełną listę gainów K_0..K_{N-1} dla wizualizacji „jak gain
 * konwerguje do LQR przy N → ∞".
 */
export function finiteHorizonGains(
  A: Mat2,
  B: Vec2,
  Q: Mat2,
  R: number,
  N: number,
  Pf?: Mat2,
): Vec2[] {
  let P: Mat2 = Pf ?? Q;
  const gains: Vec2[] = [];
  for (let k = N - 1; k >= 0; k--) {
    const PB: Vec2 = matVec2(P, B);
    const BtPB = B[0] * PB[0] + B[1] * PB[1];
    const denom = R + BtPB;
    const At = transpose2(A);
    const AtP = mul2(At, P);
    const AtPB: Vec2 = [
      AtP[0][0] * B[0] + AtP[0][1] * B[1],
      AtP[1][0] * B[0] + AtP[1][1] * B[1],
    ];
    const K: Vec2 = [AtPB[0] / denom, AtPB[1] / denom];
    gains.unshift(K);
    const AtPA = mul2(AtP, A);
    const AtPB_K: Mat2 = [
      [AtPB[0] * K[0], AtPB[0] * K[1]],
      [AtPB[1] * K[0], AtPB[1] * K[1]],
    ];
    P = add2(sub2(AtPA, AtPB_K), Q);
  }
  return gains;
}

// ─── Symulacja predykowanej trajektorii ──────────────────────────────────

export function predictTrajectory(
  A: Mat2,
  B: Vec2,
  x0: Vec2,
  uSeq: number[],
): Vec2[] {
  const traj: Vec2[] = [x0];
  let x = x0;
  for (const u of uSeq) {
    const Ax = matVec2(A, x);
    x = [Ax[0] + B[0] * u, Ax[1] + B[1] * u];
    traj.push(x);
  }
  return traj;
}

// ─── QP: ograniczenia pudełkowe na u (projected gradient descent) ────────

/**
 * Rozwiązuje:
 *   min_U  Σ_{k=0..N-1} [(A^k x_0 + Σ A^{k-i-1} B u_i)^T Q (...)] + R u_k^2
 *   s.t.   |u_k| ≤ u_max
 *
 * Implementacja: forward sim z bieżącego U, gradient względem U (analytyczny
 * dla kwadratowego kosztu), step + projection na pudełko. Dla małego N
 * (≤ 30) i prostych konstrukcji konwerguje w 100–500 iteracjach.
 *
 * To NIE jest wydajny solver QP — do produkcji weź OSQP albo qpOASES.
 * Tutaj jest klarowny pedagogicznie i wystarczy do wizualizacji.
 */
export function solveBoxConstrainedMPC(
  A: Mat2,
  B: Vec2,
  Q: Mat2,
  R: number,
  x0: Vec2,
  N: number,
  uMax: number,
  warmStart?: number[],
): number[] {
  let U: number[] =
    warmStart && warmStart.length === N
      ? [...warmStart]
      : new Array(N).fill(0);

  // Krok gradientowy. Stała Lipschitza H ≈ ||A||^N · ||B||^2 — przy
  // typowych skalach (A spektrum ≤ 1, B normy 0.1) wystarcza α = 0.05.
  const alpha = 0.05;
  const ITERS = 300;
  for (let iter = 0; iter < ITERS; iter++) {
    // Forward sim
    const traj: Vec2[] = [x0];
    for (let k = 0; k < N; k++) {
      const x = traj[k];
      const Ax = matVec2(A, x);
      traj.push([Ax[0] + B[0] * U[k], Ax[1] + B[1] * U[k]]);
    }
    // Adjoint (backward sweep) — λ_N = 0, λ_k = A^T λ_{k+1} + Q x_{k+1}
    let lambda: Vec2 = [0, 0];
    const grad: number[] = new Array(N).fill(0);
    for (let k = N - 1; k >= 0; k--) {
      // J_k = x_{k+1}^T Q x_{k+1} + R u_k^2
      // dJ/du_k = 2 R u_k + 2 (B^T) (Q x_{k+1} + λ_{k+1})... uproszczona
      // forma adjoint dla LQ — pomijamy formalność.
      const Qx: Vec2 = matVec2(Q, traj[k + 1]);
      const adj: Vec2 = [Qx[0] + lambda[0], Qx[1] + lambda[1]];
      const BtAdj = B[0] * adj[0] + B[1] * adj[1];
      grad[k] = 2 * (R * U[k] + BtAdj);
      // λ_k = A^T λ_{k+1} + 2 Q x_k... dla pierwszego kroku nie potrzebny
      const At = transpose2(A);
      lambda = matVec2(At, adj);
    }
    // Step + projection
    let maxStep = 0;
    for (let k = 0; k < N; k++) {
      const newU = U[k] - alpha * grad[k];
      const clipped = Math.max(-uMax, Math.min(uMax, newU));
      maxStep = Math.max(maxStep, Math.abs(clipped - U[k]));
      U[k] = clipped;
    }
    if (maxStep < 1e-6) break;
  }
  return U;
}
