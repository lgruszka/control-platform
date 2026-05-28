/**
 * Pojedynczy zbiornik z wypływem proporcjonalnym do √h (równanie Torricelli'ego):
 *
 *   dh/dt = (q_in - c(t) · √max(0, h)) / A
 *
 * Stan:   h ∈ R       — poziom cieczy w metrach
 * Wejście: q_in ∈ R⁺  — natężenie dopływu w m³/s
 * Wyjście: y = h
 *
 * Współczynnik wypływu c(t) zmienia się sinusoidalnie w czasie — modeluje
 * ukryte zaburzenie (np. zmienny opór wylotu albo zatkanie filtra), które
 * student może zobaczyć dopiero po fakcie. To napędza komunikat dydaktyczny
 * § 1: człowiek nie potrafi domknąć pętli z ręki, gdy zaburzenie nie jest
 * mu znane.
 */

export type TankParams = {
  /** Pole powierzchni przekroju zbiornika [m²]. */
  A: number;
  /** Średnia wartość współczynnika wypływu. */
  cBase: number;
  /** Amplituda zaburzenia c(t). */
  cAmp: number;
  /** Częstotliwość kątowa zaburzenia c(t) [rad/s]. */
  cFreq: number;
};

export const TANK_DEFAULTS: TankParams = {
  A: 1.0,
  cBase: 0.05,
  cAmp: 0.02,
  cFreq: 0.4,
};

/** Współczynnik wypływu w chwili t. */
export function tankCoefficient(p: TankParams, t: number): number {
  return p.cBase + p.cAmp * Math.sin(p.cFreq * t);
}

/** Prawa strona równania różniczkowego, gotowa do podania do `eulerStep`. */
export function tankRhs(p: TankParams) {
  return (x: number[], u: number, t: number): number[] => {
    const h = Math.max(0, x[0]);
    const c = tankCoefficient(p, t);
    const dhdt = (u - c * Math.sqrt(h)) / p.A;
    return [dhdt];
  };
}
