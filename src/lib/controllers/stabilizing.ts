/**
 * Sześć stabilizatorów cart-pole'a do galerii w § 5 Modułu 0.
 *
 * Wszystkie używają WSPÓLNEJ bazy LQR (full-state feedback z wagami z
 * Riccatiego), różniąc się tylko dodatkami specyficznymi dla rodziny
 * algorytmu:
 *
 *   PID                = LQR + I·∫θ
 *   PID + anti-windup  = LQR + I·∫θ + saturacja + warunkowa integracja
 *   SMC klasyczne      = LQR + K·sgn(s)
 *   SMC super-twisting = LQR + k₁·√|s|·sgn(s) + ∫(k₂·sgn(s))
 *   LQR                = LQR
 *   MPC z |u| ≤ u_max  = sat(LQR, u_max)
 *
 * To celowy uproszczenie dydaktyczne — w pełnym module 3 SMC ma własną
 * powierzchnię ślizgową bez bazy LQR, w module 5 MPC rozwiązuje QP.
 * Gallery pokazuje CHARAKTER zachowania, nie strukturę implementacji.
 */

export type Controller = {
  name: string;
  shortName: string;
  description: string;
  step: (state: number[], dt: number, t: number) => number;
  reset: () => void;
  flavor: "smooth" | "switching" | "saturated";
};

export type LQRGains = readonly [number, number, number, number];

function lqrBase(K: LQRGains, s: number[]): number {
  return K[0] * s[0] + K[1] * s[1] + K[2] * s[2] + K[3] * s[3];
}

// ─── PID = LQR + I·∫θ (opcjonalna saturacja + anti-windup) ───────────────

export type PIDOpts = {
  Ki: number;
  uMax?: number;
  antiWindup?: boolean;
};

export function makePID(K: LQRGains, opts: PIDOpts): Controller {
  let integral = 0;
  return {
    name: opts.antiWindup ? "PID + anti-windup" : "PID",
    shortName: opts.antiWindup ? "PID-AW" : "PID",
    description: opts.antiWindup
      ? "PID z saturacją sterowania |u| ≤ u_max i warunkową integracją — integrator nie wybija się po wyjściu z saturacji."
      : "Sprzężenie stanowe + człon całkujący na θ. Bez ograniczenia u, integrator akumuluje cały czas.",
    flavor: opts.antiWindup ? "saturated" : "smooth",
    step: (state, dt) => {
      const uRaw = lqrBase(K, state) + opts.Ki * integral;
      let u = uRaw;
      if (opts.uMax !== undefined) {
        u = Math.max(-opts.uMax, Math.min(opts.uMax, uRaw));
      }
      if (!(opts.antiWindup && u !== uRaw)) {
        integral += state[2] * dt;
      }
      return u;
    },
    reset: () => {
      integral = 0;
    },
  };
}

// ─── SMC klasyczne — LQR + K·sgn(s) ──────────────────────────────────────

export type SMCOpts = {
  /** Stała czasowa powierzchni ślizgowej s = θ + λ·θ̇. */
  lambda: number;
  /** Wzmocnienie członu nieciągłego sgn(s). */
  K: number;
};

export function makeSMCClassical(K: LQRGains, opts: SMCOpts): Controller {
  return {
    name: "SMC klasyczne",
    shortName: "SMC",
    description:
      "Sprzężenie stanowe + nieciągły człon K·sgn(s) z s = θ + λ·θ̇. Robustne, ale chatteruje przy każdym przejściu zera s.",
    flavor: "switching",
    step: (state) => {
      const s = state[2] + opts.lambda * state[3];
      return lqrBase(K, state) + opts.K * Math.sign(s);
    },
    reset: () => {},
  };
}

// ─── SMC super-twisting — gładkie u drugiego rzędu ───────────────────────

export type STSMCOpts = {
  lambda: number;
  k1: number;
  k2: number;
};

export function makeSMCSuperTwisting(
  K: LQRGains,
  opts: STSMCOpts,
): Controller {
  let v = 0;
  return {
    name: "SMC super-twisting",
    shortName: "ST-SMC",
    description:
      "Drugiego rzędu SMC: u = K·x + k₁·√|s|·sgn(s) + ∫(k₂·sgn(s)) — ciągłe u, robustność zachowana.",
    flavor: "smooth",
    step: (state, dt) => {
      const s = state[2] + opts.lambda * state[3];
      v += opts.k2 * Math.sign(s) * dt;
      return (
        lqrBase(K, state) +
        opts.k1 * Math.sqrt(Math.abs(s)) * Math.sign(s) +
        v
      );
    },
    reset: () => {
      v = 0;
    },
  };
}

// ─── LQR — sam full-state feedback ───────────────────────────────────────

export function makeLQR(K: LQRGains): Controller {
  return {
    name: "LQR",
    shortName: "LQR",
    description:
      "Optymalne sprzężenie stanowe u = K·x z wagami Q, R z równania Riccatiego. Gładkie, bez ograniczeń.",
    flavor: "smooth",
    step: (state) => lqrBase(K, state),
    reset: () => {},
  };
}

// ─── MPC — w tej galerii: LQR + saturacja ────────────────────────────────

export function makeMPC(K: LQRGains, uMax: number): Controller {
  return {
    name: "MPC z |u| ≤ u_max",
    shortName: "MPC",
    description:
      "Predykcyjne z ograniczeniem na u. W tej galerii uproszczone do przyciętego LQR — pełne QP w module 5.",
    flavor: "saturated",
    step: (state) => {
      const u = lqrBase(K, state);
      return Math.max(-uMax, Math.min(uMax, u));
    },
    reset: () => {},
  };
}
