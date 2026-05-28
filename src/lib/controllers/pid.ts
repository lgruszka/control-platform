/**
 * Uniwersalny regulator PID dla modułu 2.
 *
 * Wspierane warianty:
 *   - klasyczny PID na sygnale błędu e = r - y
 *   - D na pomiarze (-y) zamiast na e — eliminuje derivative kick przy
 *     skokach referencji
 *   - filtr dolnoprzepustowy na członie różniczkującym
 *   - saturacja sterowania u ∈ [u_min, u_max]
 *   - anti-windup: clamping (warunkowa integracja) lub back-calculation
 *   - feed-forward jako zewnętrzna funkcja (r, ṙ, r̈) → u_ff
 *
 * Wszystkie opcjonalne — domyślny tryb to czysty PID na e bez ograniczeń.
 */

export type AntiWindup = "none" | "clamp" | "back-calc";

export type PIDConfig = {
  Kp: number;
  Ki: number;
  Kd: number;
  uMin?: number;
  uMax?: number;
  antiWindup?: AntiWindup;
  /** Stała back-calc (default = 1/Kp). */
  Kbc?: number;
  /** D liczone od pomiaru y (-Kd·ẏ) zamiast od błędu (Kd·ė). */
  dOnMeasurement?: boolean;
  /** Filtr 1. rzędu na D z pasmem N rad/s (typowo 10·Ki). 0 = bez filtra. */
  dFilterN?: number;
};

export type PIDStep = {
  u: number;
  pTerm: number;
  iTerm: number;
  dTerm: number;
  saturated: boolean;
};

type State = {
  integral: number;
  prevError: number;
  prevY: number;
  filteredD: number;
  initialized: boolean;
};

export function makePID(cfg: PIDConfig) {
  const s: State = {
    integral: 0,
    prevError: 0,
    prevY: 0,
    filteredD: 0,
    initialized: false,
  };

  function step(r: number, y: number, dt: number): PIDStep {
    const e = r - y;

    // --- P ---
    const pTerm = cfg.Kp * e;

    // --- D ---
    let rawD: number;
    if (cfg.dOnMeasurement) {
      const ydot = s.initialized ? (y - s.prevY) / dt : 0;
      rawD = -cfg.Kd * ydot;
    } else {
      const edot = s.initialized ? (e - s.prevError) / dt : 0;
      rawD = cfg.Kd * edot;
    }
    let dTerm: number;
    if (cfg.dFilterN && cfg.dFilterN > 0) {
      // pierwszorzędowy LP z pasmem N: ḋ = N·(rawD - d)
      const tau = 1 / cfg.dFilterN;
      const alpha = dt / (tau + dt);
      s.filteredD = (1 - alpha) * s.filteredD + alpha * rawD;
      dTerm = s.filteredD;
    } else {
      dTerm = rawD;
    }

    // --- Tentative u, sprawdzamy saturację przed integracją ---
    const uPreI = pTerm + cfg.Ki * s.integral + dTerm;
    const uRaw = uPreI; // identyczne — integrator obecnie nie zmieniony
    let u = uRaw;
    let saturated = false;
    if (cfg.uMin !== undefined && u < cfg.uMin) {
      u = cfg.uMin;
      saturated = true;
    }
    if (cfg.uMax !== undefined && u > cfg.uMax) {
      u = cfg.uMax;
      saturated = true;
    }

    // --- I + anti-windup ---
    const aw: AntiWindup = cfg.antiWindup ?? "none";
    if (aw === "clamp" && saturated) {
      // wstrzymaj integrację, jeśli pcha sterowanie głębiej w saturację
      const pushesIntoSat =
        (u === cfg.uMax && e > 0) || (u === cfg.uMin && e < 0);
      if (!pushesIntoSat) {
        s.integral += e * dt;
      }
    } else if (aw === "back-calc" && saturated) {
      // klasyczny back-calc: integrator dostaje korektę proporcjonalną do
      // niedoboru saturacji (uRaw - u), z wagą K_bc
      const Kbc = cfg.Kbc ?? 1 / Math.max(1e-3, cfg.Kp);
      s.integral += (e + Kbc * (u - uRaw)) * dt;
    } else {
      s.integral += e * dt;
    }
    const iTerm = cfg.Ki * s.integral;

    // pamięć — zaktualizuj ostatnie wartości
    s.prevError = e;
    s.prevY = y;
    s.initialized = true;

    return { u, pTerm, iTerm, dTerm, saturated };
  }

  function reset() {
    s.integral = 0;
    s.prevError = 0;
    s.prevY = 0;
    s.filteredD = 0;
    s.initialized = false;
  }

  return { step, reset };
}
