"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { msdRhs } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { createRNG, gaussianNoise } from "@/lib/numerics/random";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 6;
const DT = 0.01;
const SEED = 17;

/**
 * Identyfikacja modelu 2. rzędu z odpowiedzi skokowej z szumem.
 *
 * Plant „prawdziwy": MSD z m_true, c_true, k_true.
 * Student widzi tylko zaszumiony pomiar y(t).
 * Próbuje dobrać m_fit, c_fit, k_fit do odpowiedzi modelu — wizualnie.
 *
 * Pokazujemy:
 *   - prawdziwy plant z szumem (kropki = pomiary)
 *   - model studencki (linia)
 *   - błąd fitowania jako pasmo różnicy
 *   - metryki: SSE (sum of squared errors), R²
 */

function simulatePlant(
  m: number,
  c: number,
  k: number,
  noiseAmp: number,
  seedOffset = 0,
): { tMeas: number[]; yMeas: number[]; yClean: number[] } {
  const f = msdRhs({ m, c, k });
  const rng = createRNG(SEED + seedOffset);
  let state = [0, 0];
  let t = 0;
  const tMeas: number[] = [0];
  const yMeas: number[] = [noiseAmp * gaussianNoise(rng, 1)];
  const yClean: number[] = [0];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    state = rk4Step(f, state, k, t, DT); // u = k (steady state at x=1 dla k·x=u)
    t += DT;
    if (i % 5 === 0) {
      const noise = noiseAmp * gaussianNoise(rng, 1);
      tMeas.push(r2(t));
      yMeas.push(r2(state[0] + noise));
      yClean.push(r2(state[0]));
    }
  }
  return { tMeas, yMeas, yClean };
}

function simulateModel(m: number, c: number, k: number): { t: number; y: number }[] {
  const f = msdRhs({ m, c, k });
  let state = [0, 0];
  let t = 0;
  const samples: { t: number; y: number }[] = [{ t: 0, y: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    state = rk4Step(f, state, k, t, DT);
    t += DT;
    if (i % 5 === 0) samples.push({ t: r2(t), y: r2(state[0]) });
  }
  return samples;
}

const TRUE_PARAMS = { m: 1.2, c: 1.8, k: 4.5 };

export function StepResponseFitting() {
  const [m, setM] = useState(1.0);
  const [c, setC] = useState(2.0);
  const [k, setK] = useState(4.0);
  const [noiseAmp, setNoiseAmp] = useState(0.04);
  const [showTrue, setShowTrue] = useState(false);

  const data = useMemo(
    () => simulatePlant(TRUE_PARAMS.m, TRUE_PARAMS.c, TRUE_PARAMS.k, noiseAmp),
    [noiseAmp],
  );
  const model = useMemo(() => simulateModel(m, c, k), [m, c, k]);

  // SSE i R²
  const metrics = useMemo(() => {
    let sse = 0;
    let sst = 0;
    const yMean = data.yMeas.reduce((a, b) => a + b, 0) / data.yMeas.length;
    for (let i = 0; i < data.tMeas.length; i++) {
      const modelI = model.find((m) => Math.abs(m.t - data.tMeas[i]) < DT)?.y ?? 0;
      sse += (data.yMeas[i] - modelI) ** 2;
      sst += (data.yMeas[i] - yMean) ** 2;
    }
    return { sse, r2: 1 - sse / Math.max(0.001, sst) };
  }, [data, model]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry modelu (zgadnij!)"
            params={[
              {
                name: "m",
                label: "m_fit (masa)",
                min: 0.3,
                max: 3,
                step: 0.1,
                value: m,
                onChange: setM,
                precision: 2,
              },
              {
                name: "c",
                label: "c_fit (tłumienie)",
                min: 0.2,
                max: 5,
                step: 0.1,
                value: c,
                onChange: setC,
                precision: 2,
              },
              {
                name: "k",
                label: "k_fit (sztywność)",
                min: 1,
                max: 10,
                step: 0.1,
                value: k,
                onChange: setK,
                precision: 1,
              },
              {
                name: "noiseAmp",
                label: "σ pomiaru",
                min: 0,
                max: 0.15,
                step: 0.005,
                value: noiseAmp,
                onChange: setNoiseAmp,
                precision: 3,
              },
            ]}
            onReset={() => {
              setM(1);
              setC(2);
              setK(4);
              setNoiseAmp(0.04);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              jakość dopasowania
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">SSE</span>
              <span className="text-right">{metrics.sse.toFixed(4)}</span>
              <span className="text-[var(--muted)]">R²</span>
              <span
                className="text-right"
                style={{
                  color:
                    metrics.r2 > 0.95
                      ? "var(--c-reference)"
                      : metrics.r2 > 0.8
                        ? "var(--c-disturb)"
                        : "var(--c-error)",
                }}
              >
                {metrics.r2.toFixed(4)}
              </span>
            </div>
            <button
              onClick={() => setShowTrue(!showTrue)}
              className="mt-2 w-full text-xs px-2 py-1 rounded font-mono bg-[var(--accent)] text-white hover:opacity-90"
            >
              {showTrue ? "ukryj prawdziwe" : "pokaż prawdziwe parametry"}
            </button>
            {showTrue && (
              <div className="mt-2 pt-2 border-t border-[var(--panel-border)] grid grid-cols-2 gap-y-0.5 font-mono text-xs">
                <span className="text-[var(--muted)]">m_true</span>
                <span className="text-right">{TRUE_PARAMS.m.toFixed(2)}</span>
                <span className="text-[var(--muted)]">c_true</span>
                <span className="text-right">{TRUE_PARAMS.c.toFixed(2)}</span>
                <span className="text-[var(--muted)]">k_true</span>
                <span className="text-right">{TRUE_PARAMS.k.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "pomiary (z szumem)",
                color: "var(--c-disturb)",
                data: data.tMeas.map((t, i) => ({ t, y: data.yMeas[i] })),
              },
              {
                label: "y_clean (true, ukryte!)",
                color: "var(--c-reference)",
                data: data.tMeas.map((t, i) => ({ t, y: data.yClean[i] })),
                dashed: true,
              },
              {
                label: "twój model",
                color: "var(--c-measure)",
                data: model.map((p) => ({ t: p.t, y: p.y })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.3, 1.6]}
            xLabel="t [s]"
            yLabel="y"
            height={260}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Identyfikacja parametryczna</strong> to proces dobierania
          parametrów modelu do zmierzonych danych. W tej wersji wizualnej —
          ręcznie, suwakami. W praktyce — automatycznie przez optymalizację
          (najmniejsze kwadraty, RLS, maximum likelihood).
        </p>
        <p>
          <strong>Sum of Squared Errors (SSE)</strong>:
        </p>
        <MathBlock tex="\mathrm{SSE}(\theta) = \sum_{i=1}^N \big(y_i^{meas} - y_i^{model}(\theta)\big)^2" />
        <p>
          Minimalizacja SSE jako funkcji parametrów <M tex="\theta = (m, c, k)" />{" "}
          daje <em>najlepsze dopasowanie metodą najmniejszych kwadratów</em>.
          Dla układu liniowego w parametrach (jak nasz MSD) jest to{" "}
          <em>convex</em> problem z analitycznym rozwiązaniem (równania
          normalne).
        </p>
        <p>
          <strong>R²</strong> (coefficient of determination):
        </p>
        <MathBlock tex="R^2 = 1 - \frac{\mathrm{SSE}}{\mathrm{SST}}, \quad \mathrm{SST} = \sum (y_i - \bar y)^2" />
        <p>
          Mówi <em>jaką frakcję wariancji</em> w danych wyjaśnia model.{" "}
          R² = 1 = perfekcyjne dopasowanie. R² &lt; 0.5 = model zły lub
          dane bardzo zaszumione.
        </p>
        <p>
          <strong>Trik</strong>: każda kombinacja (m, c, k) różniąca się
          wzmacniaczem mnożnikowym daje <em>identyczną</em> odpowiedź
          skokową — można odzyskać tylko stosunki c/m i k/m, nie
          absolutne wartości. Stąd zwykle ustala się jeden parametr (np.
          k z prawa Hooke'a) i fitujemy pozostałe.
        </p>
      </div>
    </div>
  );
}
