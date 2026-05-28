/**
 * Drugi rząd, kanoniczny:
 *
 *   m·ẍ + c·ẋ + k·x = u + d
 *
 * Stan: [x, ẋ]. Wejście: u (siła). Zaburzenie d dodawane do u przez
 * zewnętrzny komponent (jako część efektywnego sterowania), więc model
 * jest czysty.
 *
 * Domyślne parametry m=1, c=2, k=4 dają ω_n = 2 rad/s, ζ = 0.5 — układ
 * lekko niedotłumiony, czytelna odpowiedź skokowa z umiarkowanym
 * przeregulowaniem.
 */

export type MSDParams = {
  m: number;
  c: number;
  k: number;
};

export const MSD_DEFAULTS: MSDParams = {
  m: 1.0,
  c: 2.0,
  k: 4.0,
};

export function msdRhs(p: MSDParams) {
  return (state: number[], u: number, _t: number): number[] => {
    const [x, xdot] = state;
    const xddot = (u - p.c * xdot - p.k * x) / p.m;
    return [xdot, xddot];
  };
}
