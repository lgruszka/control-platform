"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { createRNG, gaussianNoise } from "@/lib/numerics/random";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 30;
const DT = 0.01;
const SEED = 7;

/**
 * Recursive Least Squares dla modelu ARX 1. rzędu:
 *   y_k = a · y_{k-1} + b · u_{k-1} + ε_k
 *
 * Parametry θ = [a, b] estymowane online z każdym kolejnym pomiarem.
 *
 * Pokazujemy: prawdziwe a, b vs estymaty, sygnał wzbudzenia (PE vs nie),
 * zbieżność estymat.
 */

const A_TRUE = 0.7;
const B_TRUE = 0.3;

type ExcitationMode = "step" | "prbs" | "sin";

function genInput(t: number, mode: ExcitationMode): number {
  switch (mode) {
    case "step":
      return t > 1 ? 1 : 0;
    case "prbs": {
      // Persistent Random Binary Sequence o stałym okresie 0.3s
      const period = 0.3;
      const idx = Math.floor(t / period);
      // pseudo-losowo na podstawie idx
      let s = idx >>> 0;
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s % 2 === 0 ? 1 : -1;
    }
    case "sin":
      return Math.sin(2 * t) + 0.5 * Math.sin(7 * t);
  }
}

function simulate(mode: ExcitationMode, noiseAmp: number, forgetFactor: number) {
  const rng = createRNG(SEED);
  // estymata θ = [a, b]
  let thetaHat: [number, number] = [0, 0];
  // macierz kowariancji 2x2 (RLS)
  let P: number[][] = [
    [1000, 0],
    [0, 1000],
  ];
  let yPrev = 0;
  let uPrev = 0;
  let t = 0;
  const samples: { t: number; aHat: number; bHat: number; y: number; u: number }[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    // prawdziwa dynamika
    const u = genInput(t, mode);
    const y = A_TRUE * yPrev + B_TRUE * uPrev + noiseAmp * gaussianNoise(rng, 1);

    // RLS update
    // phi = [y_{k-1}, u_{k-1}]
    const phi = [yPrev, uPrev];
    // gain K = P phi / (lambda + phi^T P phi)
    const Pphi = [P[0][0] * phi[0] + P[0][1] * phi[1], P[1][0] * phi[0] + P[1][1] * phi[1]];
    const denom = forgetFactor + phi[0] * Pphi[0] + phi[1] * Pphi[1];
    const K = [Pphi[0] / denom, Pphi[1] / denom];
    const innov = y - (thetaHat[0] * phi[0] + thetaHat[1] * phi[1]);
    thetaHat[0] += K[0] * innov;
    thetaHat[1] += K[1] * innov;
    // P_new = (P - K phi^T P) / lambda
    const KphiTP: number[][] = [
      [K[0] * Pphi[0], K[0] * Pphi[1]],
      [K[1] * Pphi[0], K[1] * Pphi[1]],
    ];
    P = [
      [(P[0][0] - KphiTP[0][0]) / forgetFactor, (P[0][1] - KphiTP[0][1]) / forgetFactor],
      [(P[1][0] - KphiTP[1][0]) / forgetFactor, (P[1][1] - KphiTP[1][1]) / forgetFactor],
    ];

    if (i % 5 === 0) {
      samples.push({
        t: r2(t),
        aHat: r2(thetaHat[0]),
        bHat: r2(thetaHat[1]),
        y: r2(y),
        u: r2(u),
      });
    }
    yPrev = y;
    uPrev = u;
    t += DT;
  }
  return samples;
}

export function RLSDemo() {
  const [mode, setMode] = useState<ExcitationMode>("prbs");
  const [noiseAmp, setNoiseAmp] = useState(0.05);
  const [lambda, setLambda] = useState(0.99);

  const samples = useMemo(
    () => simulate(mode, noiseAmp, lambda),
    [mode, noiseAmp, lambda],
  );

  const last = samples[samples.length - 1];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              sygnał wzbudzenia
            </div>
            <div className="grid gap-1.5">
              {(
                [
                  { k: "step", label: "step (bez PE)" },
                  { k: "prbs", label: "PRBS (binarny pseudo-random)" },
                  { k: "sin", label: "sin(2t) + 0.5·sin(7t)" },
                ] as const
              ).map((o) => (
                <button
                  key={o.k}
                  onClick={() => setMode(o.k as ExcitationMode)}
                  className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                    mode === o.k
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <ParameterSliders
            title="parametry RLS"
            params={[
              {
                name: "noiseAmp",
                label: "σ szumu",
                min: 0,
                max: 0.2,
                step: 0.01,
                value: noiseAmp,
                onChange: setNoiseAmp,
                precision: 2,
              },
              {
                name: "lambda",
                label: "λ (forgetting factor)",
                min: 0.9,
                max: 1.0,
                step: 0.005,
                value: lambda,
                onChange: setLambda,
                precision: 3,
              },
            ]}
            onReset={() => {
              setNoiseAmp(0.05);
              setLambda(0.99);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              estymaty końcowe (t = {T_MAX}s)
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">a_true</span>
              <span className="text-right">{A_TRUE.toFixed(2)}</span>
              <span className="text-[var(--muted)]">â</span>
              <span className="text-right">{last?.aHat.toFixed(3) ?? "—"}</span>
              <span className="text-[var(--muted)]">b_true</span>
              <span className="text-right">{B_TRUE.toFixed(2)}</span>
              <span className="text-[var(--muted)]">b̂</span>
              <span className="text-right">{last?.bHat.toFixed(3) ?? "—"}</span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "â (estymata)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.aHat })),
              },
              {
                label: "a_true",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: A_TRUE })),
                dashed: true,
              },
              {
                label: "b̂ (estymata)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.bHat })),
              },
              {
                label: "b_true",
                color: "var(--c-disturb)",
                data: samples.map((s) => ({ t: s.t, y: B_TRUE })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.5, 1.2]}
            xLabel="t [s]"
            yLabel="estymaty parametrów"
            height={180}
          />
          <TimeSeriesChart
            series={[
              {
                label: "u (sygnał wzbudzenia)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.u })),
              },
              {
                label: "y (zmierzone, z szumem)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.y })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-1.5, 3]}
            xLabel="t [s]"
            yLabel="sygnały"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Recursive Least Squares</strong> (RLS) — online wersja
          najmniejszych kwadratów. Każdy nowy pomiar aktualizuje estymatę
          parametrów bez ponownego całkowania wszystkich danych.
        </p>
        <MathBlock tex="\hat\theta_k = \hat\theta_{k-1} + K_k\,(y_k - \varphi_k^T \hat\theta_{k-1})" />
        <MathBlock tex="K_k = \frac{P_{k-1}\varphi_k}{\lambda + \varphi_k^T P_{k-1}\varphi_k}, \quad P_k = \frac{1}{\lambda}\Big(P_{k-1} - K_k \varphi_k^T P_{k-1}\Big)" />
        <p>
          Gdzie <M tex="\varphi_k = [y_{k-1}, u_{k-1}]^T" /> to wektor
          regresji, <M tex="\hat\theta = [\hat a, \hat b]^T" /> — estymaty
          parametrów, <M tex="\lambda" /> — <em>forgetting factor</em>{" "}
          (typowo 0.95–0.99) — daje większą wagę nowym danym.
        </p>

        <h3 className="font-semibold mt-3">Persistent Excitation</h3>
        <p>
          RLS konverguje do prawdziwych parametrów{" "}
          <em>tylko jeśli</em> sygnał wzbudzenia jest <strong>persistently
          exciting</strong> — zawiera „dość dużo" niezależnych komponentów.
          Dla 2 parametrów potrzebne co najmniej 2 niezależne częstotliwości.
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Step</strong> — tylko jedna informacja (DC + transient).
            Estymata nie zbiega do prawdy: â i b̂ mogą się stabilizować na
            innych wartościach, które dają identyczne y dla tego konkretnego
            wzbudzenia.
          </li>
          <li>
            <strong>PRBS</strong> — pseudo-random binary. Szerokie pasmo
            częstotliwościowe, ideał dla identyfikacji. Estymaty zbiegają
            dokładnie do prawdy.
          </li>
          <li>
            <strong>Multi-sin</strong> — kilka sinusoid o różnych ω. Też
            zbiega, ale tylko częstotliwości w sygnale są „widziane".
          </li>
        </ul>

        <p>
          <strong>Spróbuj</strong>: tryb „step" — â stabilizuje się gdzieś
          między 0.5 a 0.9, ale niekoniecznie na 0.7. Przełącz na PRBS —
          obie estymaty szybko zbiegają do prawdy (0.7, 0.3).
        </p>

        <h3 className="font-semibold mt-3">Forgetting factor λ</h3>
        <p>
          <M tex="\lambda = 1" />: pamiętaj wszystkie dane (klasyczne LS).
          Dobre dla parametrów stałych, słabe dla zmieniających się w
          czasie. <M tex="\lambda < 1" />: starsze dane „zapomniane" —
          adaptive tracking parametrów zmiennych. Cena: wyższa wariancja
          estymaty (filtr „zapomnial" historyczne, więc opiera się na
          mniej danych).
        </p>
      </div>
    </div>
  );
}
