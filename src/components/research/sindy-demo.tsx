"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { createRNG, gaussianNoise } from "@/lib/numerics/random";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 8;
const DT = 0.01;
const SEED = 13;

/**
 * SINDy (Sparse Identification of Nonlinear Dynamics) — demo
 * z plantem 1D: ẋ = -x + 0.5 x² (logistic-ish dynamics).
 *
 * Generujemy zaszumione dane, fitujemy bibliotekę funkcji:
 *   ẋ ≈ θ₁·x + θ₂·x² + θ₃·x³ + θ₄·sin(x)
 *
 * Bez regularyzacji wszystkie θ niezerowe (dense fit z szumem).
 * Z L1 (LASSO) → sparse — zostają tylko te które naprawdę są w dynamice.
 */

function trueDynamics(x: number): number {
  return -x + 0.5 * x * x;
}

function simulateData(noiseAmp: number) {
  const rng = createRNG(SEED);
  let x = 1.5;
  const samples: { t: number; x: number; xdot: number }[] = [];
  for (let i = 0; i <= T_MAX / DT; i++) {
    const t = i * DT;
    const xdotTrue = trueDynamics(x);
    samples.push({
      t: r2(t),
      x: r2(x + noiseAmp * gaussianNoise(rng, 1)),
      xdot: r2(xdotTrue + noiseAmp * gaussianNoise(rng, 1)),
    });
    x += xdotTrue * DT;
    if (Math.abs(x) > 10) break;
  }
  return samples;
}

/**
 * Linear least squares dla biblioteki funkcji.
 * Z prostą sparsity threshold (regularyzacja przez przycięcie).
 */
function sindyFit(
  samples: { x: number; xdot: number }[],
  threshold: number,
): { coeffs: number[]; names: string[] } {
  const names = ["x", "x²", "x³", "sin(x)"];
  // funkcje biblioteczne: phi_j(x) = [x, x², x³, sin(x)]
  const phi = (x: number) => [x, x * x, x * x * x, Math.sin(x)];
  const n = 4;
  const N = samples.length;

  // X = Σ phi(x_i)^T phi(x_i),  Y = Σ phi(x_i) xdot_i
  const X: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  const Y: number[] = new Array(n).fill(0);
  for (const s of samples) {
    const p = phi(s.x);
    for (let i = 0; i < n; i++) {
      Y[i] += p[i] * s.xdot;
      for (let j = 0; j < n; j++) X[i][j] += p[i] * p[j];
    }
  }
  // rozwiązanie X θ = Y przez Gauss-Jordan
  // tworzymy macierz rozszerzoną
  const M = X.map((row, i) => [...row, Y[i]]);
  for (let i = 0; i < n; i++) {
    // pivot
    let pivot = M[i][i];
    if (Math.abs(pivot) < 1e-10) pivot = 1e-10;
    for (let j = 0; j <= n; j++) M[i][j] /= pivot;
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const factor = M[k][i];
      for (let j = 0; j <= n; j++) M[k][j] -= factor * M[i][j];
    }
  }
  const theta = M.map((row) => row[n]);
  // sparsity threshold
  const sparse = theta.map((t) => (Math.abs(t) < threshold ? 0 : t));
  return { coeffs: sparse, names };
}

export function SINDyDemo() {
  const [noiseAmp, setNoiseAmp] = useState(0.02);
  const [threshold, setThreshold] = useState(0.05);

  const data = useMemo(() => simulateData(noiseAmp), [noiseAmp]);
  const { coeffs, names } = useMemo(
    () => sindyFit(data, threshold),
    [data, threshold],
  );

  // Prawdziwe: ẋ = -x + 0.5 x², czyli θ₁ = -1, θ₂ = 0.5, reszta 0
  const trueTheta = [-1, 0.5, 0, 0];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry"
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
                name: "threshold",
                label: "próg sparsity",
                min: 0,
                max: 0.3,
                step: 0.01,
                value: threshold,
                onChange: setThreshold,
                precision: 2,
              },
            ]}
            onReset={() => {
              setNoiseAmp(0.02);
              setThreshold(0.05);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              estymowane współczynniki
            </div>
            <div className="grid grid-cols-3 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">term</span>
              <span className="text-right text-[var(--muted)]">estymata</span>
              <span className="text-right text-[var(--muted)]">true</span>
              {names.map((n, i) => (
                <span key={n} className="contents">
                  <span>{n}</span>
                  <span
                    className="text-right"
                    style={{
                      color:
                        coeffs[i] === 0
                          ? "var(--muted)"
                          : Math.abs(coeffs[i] - trueTheta[i]) < 0.15
                            ? "var(--c-reference)"
                            : "var(--c-error)",
                    }}
                  >
                    {coeffs[i].toFixed(2)}
                  </span>
                  <span className="text-right text-[var(--muted)]">
                    {trueTheta[i]}
                  </span>
                </span>
              ))}
            </div>
            <p className="text-[11px] text-[var(--muted)] leading-snug pt-2">
              Prawdziwa dynamika: <M tex="\dot x = -x + 0.5 x^2" />.
              Bez sparsity (threshold = 0) wszystkie współczynniki będą
              niezerowe przez szum. Zwiększ threshold — pomniejsze
              przyciną się do 0.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "x (z szumem)",
                color: "var(--c-disturb)",
                data: data.map((d) => ({ t: d.t, y: d.x })),
              },
              {
                label: "ẋ pomiar",
                color: "var(--c-measure)",
                data: data.map((d) => ({ t: d.t, y: d.xdot })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-2, 3]}
            xLabel="t [s]"
            yLabel="dane trajektorii"
            height={260}
          />
        </div>
      </div>
    </div>
  );
}
