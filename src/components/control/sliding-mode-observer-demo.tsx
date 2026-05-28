"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 6;
const DT_PLANT = 0.001;
const DT_OBS = 0.005;
const REF = 0;

/**
 * Plant: drugiego rzędu MSD. Mierzymy TYLKO pozycję x; prędkość ẋ jest
 * estymowana przez observer.
 *
 * Walcott-Żak / Edwards-Spurgeon style sliding mode observer:
 *   x̂̇ = A·x̂ + B·u + L·(y - ŷ) + B·ν, gdzie ν = -ρ·sgn(s_y),
 *   s_y = y - ŷ
 *
 * Plus dla porównania klasyczny Luenberger (bez członu sgn):
 *   x̂̇ = A·x̂ + B·u + L·(y - ŷ)
 *
 * Plant ma ukryte zaburzenie d(t) działające na ẋ.
 */

const A = [
  [0, 1],
  [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
];
const B: [number, number] = [0, 1 / MSD_DEFAULTS.m];

// Luenberger gain (pole placement na -3, -4)
const L_LUEN: [number, number] = [4.0, 4.85];
// SMO gain w analogicznym miejscu, plus rho (wzmocnienie sgn)
const L_SMO: [number, number] = [4.0, 4.85];

type Sample = {
  t: number;
  x1: number;
  x2: number;
  x1Luen: number;
  x2Luen: number;
  x1Smo: number;
  x2Smo: number;
  d: number;
};

function disturbance(t: number, dAmp: number) {
  // pulse w środku symulacji + sinusoida
  return dAmp * Math.sin(3 * t) + (t > 2 && t < 2.3 ? dAmp * 2 : 0);
}

function simulate(rho: number, dAmp: number, noiseAmp: number, seed = 7) {
  const f = msdRhs(MSD_DEFAULTS);
  let state = [0.5, 0]; // x = 0.5, ẋ = 0
  let xLuen = [0, 0];
  let xSmo = [0, 0];
  let t = 0;
  const samples: Sample[] = [];
  const N = Math.ceil(T_MAX / DT_PLANT);
  // szum pomiarowy — deterministyczny LCG
  let lcg = seed;
  const noise = () => {
    lcg = (Math.imul(lcg, 1664525) + 1013904223) >>> 0;
    return ((lcg / 4294967296) - 0.5) * 2;
  };
  let lastObs = -Infinity;

  for (let i = 0; i <= N; i++) {
    const d = disturbance(t, dAmp);
    const u = 0; // open-loop test obserwatorów
    // Observer aktualizujemy w T_OBS step
    if (t - lastObs >= DT_OBS - 1e-9) {
      const yMeas = state[0] + noiseAmp * noise();
      // Luenberger
      const dx1L = A[0][0] * xLuen[0] + A[0][1] * xLuen[1] + L_LUEN[0] * (yMeas - xLuen[0]);
      const dx2L =
        A[1][0] * xLuen[0] +
        A[1][1] * xLuen[1] +
        B[1] * u +
        L_LUEN[1] * (yMeas - xLuen[0]);
      xLuen = [xLuen[0] + dx1L * DT_OBS, xLuen[1] + dx2L * DT_OBS];
      // SMO — z dodatkowym członem ν = -ρ·sgn(s_y), wstrzykiwanym przez B
      const sy = yMeas - xSmo[0];
      const nu = rho * Math.sign(sy);
      const dx1S = A[0][0] * xSmo[0] + A[0][1] * xSmo[1] + L_SMO[0] * sy;
      const dx2S =
        A[1][0] * xSmo[0] +
        A[1][1] * xSmo[1] +
        B[1] * u +
        L_SMO[1] * sy +
        B[1] * nu;
      xSmo = [xSmo[0] + dx1S * DT_OBS, xSmo[1] + dx2S * DT_OBS];
      lastObs = t;
    }
    if (i % 5 === 0) {
      samples.push({
        t: r2(t),
        x1: r2(state[0]),
        x2: r2(state[1]),
        x1Luen: r2(xLuen[0]),
        x2Luen: r2(xLuen[1]),
        x1Smo: r2(xSmo[0]),
        x2Smo: r2(xSmo[1]),
        d: r2(d),
      });
    }
    if (i < N) {
      // plant z zaburzeniem
      const stepResult = rk4Step(f, state, u + d, t, DT_PLANT);
      state = stepResult;
      t += DT_PLANT;
    }
  }
  return samples;
}

export function SlidingModeObserverDemo() {
  const [rho, setRho] = useState(2.0);
  const [dAmp, setDAmp] = useState(0.5);
  const [noiseAmp, setNoiseAmp] = useState(0.01);

  const samples = useMemo(
    () => simulate(rho, dAmp, noiseAmp),
    [rho, dAmp, noiseAmp],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry obserwatora"
            params={[
              {
                name: "rho",
                label: "ρ (wzmocnienie sgn w SMO)",
                min: 0,
                max: 5,
                step: 0.1,
                value: rho,
                onChange: setRho,
                precision: 2,
              },
              {
                name: "dAmp",
                label: "amplituda zaburzenia d",
                min: 0,
                max: 1.5,
                step: 0.1,
                value: dAmp,
                onChange: setDAmp,
                precision: 1,
              },
              {
                name: "noiseAmp",
                label: "szum pomiarowy",
                min: 0,
                max: 0.05,
                step: 0.005,
                value: noiseAmp,
                onChange: setNoiseAmp,
                precision: 3,
              },
            ]}
            onReset={() => {
              setRho(2);
              setDAmp(0.5);
              setNoiseAmp(0.01);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            Plant: MSD. Pomiar: tylko pozycja{" "}
            <M tex="y = x_1" />, prędkość <M tex="x_2" /> trzeba estymować.
            Plant ma zaburzenie sin + impuls. Porównujemy klasyczny
            Luenberger (bez sgn) z SMO (z członem ν w kanale B).
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "x (rzeczywisty)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x1 })),
              },
              {
                label: "x̂ Luenberger",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.x1Luen })),
                dashed: true,
              },
              {
                label: "x̂ SMO",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.x1Smo })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-1, 1]}
            xLabel="t [s]"
            yLabel="x₁ (pozycja, mierzona)"
            height={170}
          />
          <TimeSeriesChart
            series={[
              {
                label: "ẋ (rzeczywisty, niemierzony)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x2 })),
              },
              {
                label: "ẋ Luenberger",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.x2Luen })),
                dashed: true,
              },
              {
                label: "ẋ SMO",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.x2Smo })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-3, 3]}
            xLabel="t [s]"
            yLabel="x₂ (prędkość, ESTYMOWANA)"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Sliding Mode Observer (SMO)</strong> — Walcott & Żak (1987),
          Edwards & Spurgeon. Estymator stanu, który wykorzystuje zasadę
          sliding mode do uzyskania robust gwarancji w obecności zaburzeń.
        </p>

        <h3 className="font-semibold mt-3">Setup</h3>
        <p>
          Plant z matched zaburzeniem:
        </p>
        <MathBlock tex="\dot x = A\,x + B\,u + B\,\xi, \quad y = C\,x, \quad |\xi| \le \rho_*" />
        <p>
          gdzie <M tex="\xi" /> to nieznane zaburzenie. <strong>Klasyczny
          Luenberger</strong>:
        </p>
        <MathBlock tex="\dot{\hat x} = A\,\hat x + B\,u + L\,(y - C\,\hat x)" />
        <p>
          ma błąd estymacji <M tex="\tilde x = x - \hat x" /> z dynamiką:
        </p>
        <MathBlock tex="\dot{\tilde x} = (A - LC)\,\tilde x + B\,\xi." />
        <p>
          Dla stabilnego <M tex="A - LC" />, <M tex="\tilde x" /> jest
          ograniczony, ale <strong>nie zbiega do zera</strong> dopóki{" "}
          <M tex="\xi \neq 0" />. Stała wartość <M tex="\xi" /> daje stały
          bias estymacji.
        </p>

        <h3 className="font-semibold mt-3">SMO struktura</h3>
        <MathBlock tex="\dot{\hat x} = A\,\hat x + B\,u + L\,(y - C\,\hat x) + B\,\nu, \quad \nu = -\rho\,\mathrm{sgn}(y - C\,\hat x)" />
        <p>
          gdzie <M tex="\rho > \rho_*" /> (większy niż ograniczenie
          zaburzenia). Człon <M tex="\nu" /> jest wstrzyknięty <em>przez
          ten sam kanał</em> co zaburzenie (oba mnożone przez <M tex="B" />
          ). Dynamika błędu:
        </p>
        <MathBlock tex="\dot{\tilde x} = (A - LC)\,\tilde x + B\,(\xi - \rho\,\mathrm{sgn}(s_y))" />
        <p>
          gdzie <M tex="s_y = C\,\tilde x = y - \hat y" />. Dla{" "}
          <M tex="\rho > \rho_*" />, sliding mode na{" "}
          <M tex="s_y = 0" /> wymusza, że <M tex="y - \hat y = 0" />, co
          oznacza zbieżność estymacji wyjścia w czasie skończonym. Dalej:
          dynamika redukowana zachodzi dla pełnego błędu{" "}
          <M tex="\tilde x" />.
        </p>

        <h3 className="font-semibold mt-3">Equivalent injection — bonus</h3>
        <p>
          Po wejściu w sliding na <M tex="s_y = 0" />, <em>średnia</em>{" "}
          wartość <M tex="\rho\,\mathrm{sgn}(s_y)" /> dokładnie kompensuje{" "}
          <M tex="\xi" />:
        </p>
        <MathBlock tex="\nu_{eq} = \xi(t) \quad \text{(po wejściu na } s_y = 0)." />
        <p>
          Czyli SMO nie tylko estymuje stan, ale również{" "}
          <strong>rekonstruuje zaburzenie</strong> jako filtrowane{" "}
          <M tex="\nu_{eq}" />. To „darmowy" estymator zaburzenia,
          krytyczny dla detekcji uszkodzeń (fault detection) i sterowania
          adaptacyjnego.
        </p>

        <h3 className="font-semibold mt-3">Zastosowania</h3>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Estymacja stanu</strong> w obecności zaburzeń —
            samochody (estymacja siły poślizgu), drony (estymacja
            wiatru).
          </li>
          <li>
            <strong>Fault detection &amp; isolation</strong> —{" "}
            <M tex="\nu_{eq}" /> ma wartości wskazujące rodzaj uszkodzenia.
          </li>
          <li>
            <strong>Output-feedback SMC</strong> — gdy nie mamy pełnego
            stanu, najpierw estymujemy SMO, potem stosujemy SMC na
            estymacie.
          </li>
        </ul>

        <p>
          <strong>Spróbuj</strong>: ρ = 0 redukuje SMO do zwykłego
          Luenbergera — błąd estymacji rozjeżdża się przy zaburzeniu. ρ
          {" "}=&nbsp;2 (większy niż amplituda zaburzenia 0.5) — SMO trzyma
          błąd blisko zera. Zwiększ szum: SMO nie radzi sobie idealnie
          (chattering w estymacie ẋ widoczny), Luenberger jest gładszy.
          Klasyczny tradeoff.
        </p>
      </div>
    </div>
  );
}
