/**
 * Klasyczne sterowanie ślizgowe (SMC) dla planta drugiego rzędu typu MSD:
 *
 *   m·ẍ + c·ẋ + k·x = u + d,   |d(t)| ≤ D
 *
 * Powierzchnia ślizgowa:
 *   s = ė + λ·e,   e = r - x,   ė = ṙ - ẋ  (dla r = const: ė = -ẋ)
 *
 * Sterowanie:
 *   u = (c - λm)·ẋ + k·x + η·sgn(s)
 *
 * gdzie η > D zapewnia warunek osiągania s·ṡ < 0. Na powierzchni s = 0
 * dynamika redukowana do ė = -λ·e — eksponencjalna zbieżność z τ = 1/λ.
 *
 * Dowód (skrócony): V = s²/2, V̇ = s·ṡ = -s·(η·sgn(s) + d)/m =
 *    = -(η·|s| + d·sgn(s)·|s|)/m ≤ -(η - D)/m · |s|.
 * Dla η > D: V̇ ≤ -α·√(2V) → osiągnięcie s = 0 w czasie skończonym.
 */

import type { MSDParams } from "@/lib/plants/mass-spring-damper";

export type SMCConfig = {
  lambda: number;
  /** Wzmocnienie członu nieciągłego sgn(s). η > D dla stabilności. */
  eta: number;
  /** Boundary layer: zamiast sgn(s) używamy s/Φ wewnątrz pasma |s| < Φ. */
  boundaryLayer?: number;
};

export type SMCStep = {
  u: number;
  s: number;
  uEq: number;
  uRobust: number;
};

export function makeSMC(plant: MSDParams, cfg: SMCConfig) {
  function step(r: number, x: number, xdot: number): SMCStep {
    const e = r - x;
    const edot = -xdot; // dla r = const
    const s = edot + cfg.lambda * e;
    const uEq = (plant.c - cfg.lambda * plant.m) * xdot + plant.k * x;
    let switchSig: number;
    if (cfg.boundaryLayer && cfg.boundaryLayer > 0) {
      switchSig = Math.max(-1, Math.min(1, s / cfg.boundaryLayer));
    } else {
      switchSig = Math.sign(s);
    }
    const uRobust = cfg.eta * switchSig;
    const u = uEq + uRobust;
    return { u, s, uEq, uRobust };
  }
  return { step };
}
