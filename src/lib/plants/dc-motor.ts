/**
 * Silnik prądu stałego ze szczotkami — model trzeciego rzędu z elektryką.
 *
 * Stan: [θ, ω, i_a] gdzie:
 *   θ — kąt obrotu wału [rad]
 *   ω — prędkość kątowa [rad/s]
 *   i_a — prąd twornika [A]
 * Wejście: V — napięcie zasilania [V]
 *
 * Równania:
 *   dθ/dt = ω
 *   J·dω/dt = K_t·i_a - b·ω - τ_load
 *   L·di_a/dt = V - R·i_a - K_e·ω
 *
 * J — moment bezwładności rotora, b — tarcie viskotyczne, K_t/K_e —
 * stałe momentu/SEM (dla idealnego silnika K_t = K_e w SI), R/L —
 * rezystancja/indukcyjność uzwojenia. τ_load — moment obciążenia
 * zewnętrzny (najczęściej 0 dla otwartej pętli).
 *
 * Transmitancja prędkości od napięcia (przy τ_load = 0):
 *   ω(s)/V(s) = K_t / (J·L·s² + (R·J + b·L)·s + (R·b + K_t·K_e))
 *
 * Standardowo dwa skale czasowe — elektryczna τ_e = L/R i mechaniczna
 * τ_m = J·R/(K_t·K_e + b·R). Dla τ_e ≪ τ_m można zredukować do modelu
 * pierwszego rzędu (pomija się indukcyjność).
 */

export type DCMotorParams = {
  J: number;
  b: number;
  Kt: number;
  Ke: number;
  R: number;
  L: number;
};

export const DCMOTOR_DEFAULTS: DCMotorParams = {
  J: 0.01,
  b: 0.1,
  Kt: 0.01,
  Ke: 0.01,
  R: 1.0,
  L: 0.5,
};

export function dcMotorRhs(p: DCMotorParams, tauLoad: number = 0) {
  return (state: number[], V: number, _t: number): number[] => {
    const [, omega, ia] = state;
    const dtheta = omega;
    const domega = (p.Kt * ia - p.b * omega - tauLoad) / p.J;
    const dia = (V - p.R * ia - p.Ke * omega) / p.L;
    return [dtheta, domega, dia];
  };
}

/** Steady-state prędkość kątowa pod stałym napięciem V (τ_load = 0). */
export function dcMotorSteadyOmega(p: DCMotorParams, V: number): number {
  return (V * p.Kt) / (p.R * p.b + p.Kt * p.Ke);
}
