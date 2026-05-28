/**
 * Cart-pole — wahadło odwrócone na wózku, linearyzacja wokół θ ≈ 0.
 *
 * Stan: [x, ẋ, θ, θ̇] gdzie:
 *   x — pozycja wózka [m]
 *   θ — odchylenie wahadła od pionu [rad], dodatnie = w prawo
 * Wejście: u — siła pozioma na wózku [N]
 *
 * Linearyzowane równania ruchu (bez tarcia, mała θ):
 *   ẍ = (u - m·g·θ) / M
 *   θ̈ = ((M+m)·g·θ - u) / (M·ℓ)
 *
 * To jest model UPROSZCZONY — pełna nieliniowa dynamika z trygonometrią
 * trafia do modułu 1 (modele plantów). Tutaj wystarcza do pokazania,
 * jak różne strategie sterowania zachowują się w tym samym scenariuszu.
 */

export type CartPoleParams = {
  M: number;
  m: number;
  l: number;
  g: number;
};

export const CARTPOLE_DEFAULTS: CartPoleParams = {
  M: 1.0,
  m: 0.1,
  l: 0.5,
  g: 9.81,
};

export function cartPoleLinearRhs(p: CartPoleParams) {
  return (state: number[], u: number, _t: number): number[] => {
    const [, xdot, theta, thetadot] = state;
    const xddot = (u - p.m * p.g * theta) / p.M;
    const thetaddot = ((p.M + p.m) * p.g * theta - u) / (p.M * p.l);
    return [xdot, xddot, thetadot, thetaddot];
  };
}

/**
 * Pełne nieliniowe równania ruchu cart-pole'a — bez linearyzacji.
 *
 *   ẍ = [u + m·ℓ·θ̇²·sin(θ) - m·g·sin(θ)·cos(θ)] / (M + m·sin²(θ))
 *   θ̈ = [(M+m)·g·sin(θ) - u·cos(θ) - m·ℓ·θ̇²·sin(θ)·cos(θ)]
 *        / (ℓ·(M + m·sin²(θ)))
 *
 * Wyprowadzenie: równania Lagrange'a z energią kinetyczną wózka i wahadła
 * oraz potencjalną wahadła; bez tarcia, bez momentu zewnętrznego na pivot.
 *
 * Stan: [x, ẋ, θ, θ̇], wejście: u.
 */
export function cartPoleNonlinearRhs(p: CartPoleParams) {
  return (state: number[], u: number, _t: number): number[] => {
    const [, xdot, theta, thetadot] = state;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const denom = p.M + p.m * sinT * sinT;

    const xddot =
      (u + p.m * p.l * thetadot * thetadot * sinT - p.m * p.g * sinT * cosT) /
      denom;
    const thetaddot =
      ((p.M + p.m) * p.g * sinT -
        u * cosT -
        p.m * p.l * thetadot * thetadot * sinT * cosT) /
      (p.l * denom);
    return [xdot, xddot, thetadot, thetaddot];
  };
}
