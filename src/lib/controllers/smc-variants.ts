/**
 * Trzy warianty SMC eliminujące lub łagodzące chattering, na tym samym
 * plant (mass-spring-damper z modułu 1). Wszystkie operują na powierzchni
 * pierwszego rzędu s = ė + λ·e i mają tę samą część równoważną u_eq;
 * różnią się sposobem wymuszania s → 0:
 *
 *   - boundary layer:   sat(s/Φ) zamiast sgn(s) — tańszy chattering,
 *                       cena to błąd ustalony O(Φ) wewnątrz pasma
 *   - super-twisting:   ciągłe u dwustanowym integratorem v̇ = -k₂·sgn(s),
 *                       u = u_eq - k₁·√|s|·sgn(s) + v — bez chatteringu
 *                       w u przy zachowanej robustności
 *   - terminal SMC:     krzywa powierzchnia s = ė + λ·|e|^α·sgn(e),
 *                       0 < α < 1, daje zbieżność w czasie skończonym na
 *                       manifoldzie (nie tylko asymptotyczną)
 */

import type { MSDParams } from "@/lib/plants/mass-spring-damper";

// ─── super-twisting ─────────────────────────────────────────────────────

export type STSMCConfig = {
  lambda: number;
  k1: number;
  k2: number;
};

export type STStep = {
  u: number;
  s: number;
  uEq: number;
  uRobust: number;
};

export function makeSuperTwisting(plant: MSDParams, cfg: STSMCConfig) {
  let v = 0;
  function step(r: number, x: number, xdot: number, dt: number): STStep {
    const e = r - x;
    const edot = -xdot;
    const s = edot + cfg.lambda * e;
    // Integrator drugiego rzędu — to on niesie informację o znaku s przez
    // czas, dzięki czemu u nie musi przełączać się prostokątnie.
    v += -cfg.k2 * Math.sign(s) * dt;
    const uEq = (plant.c - cfg.lambda * plant.m) * xdot + plant.k * x;
    const uRobust =
      -cfg.k1 * Math.sqrt(Math.abs(s)) * Math.sign(s) + v;
    return { u: uEq + uRobust, s, uEq, uRobust };
  }
  function reset() {
    v = 0;
  }
  return { step, reset };
}

// ─── terminal SMC ───────────────────────────────────────────────────────

export type TerminalSMCConfig = {
  lambda: number;
  /** Wykładnik 0 < α < 1 — daje krzywą powierzchnię. */
  alpha: number;
  eta: number;
  /** Regularyzacja |e|^(α-1) by uniknąć singularity przy e=0. */
  epsilon?: number;
};

export type TerminalStep = {
  u: number;
  s: number;
  uEq: number;
  uRobust: number;
};

export function makeTerminalSMC(plant: MSDParams, cfg: TerminalSMCConfig) {
  const eps = cfg.epsilon ?? 0.01;
  function step(
    r: number,
    x: number,
    xdot: number,
    _dt: number,
  ): TerminalStep {
    const e = r - x;
    const absE = Math.max(eps, Math.abs(e));
    // s = ė + λ · |e|^α · sgn(e),  ė = -ẋ dla r = const
    const s = -xdot + cfg.lambda * Math.pow(absE, cfg.alpha) * Math.sign(e);
    // ṡ = ë + λ·α·|e|^(α-1)·ė. Wymuszamy ṡ = -η·sgn(s).
    const uEq =
      (plant.c -
        cfg.alpha * cfg.lambda * plant.m * Math.pow(absE, cfg.alpha - 1)) *
        xdot +
      plant.k * x;
    const uRobust = plant.m * cfg.eta * Math.sign(s);
    return { u: uEq + uRobust, s, uEq, uRobust };
  }
  function reset() {}
  return { step, reset };
}
