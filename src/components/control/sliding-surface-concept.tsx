"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * §1 SMC — pokazuje, że na manifoldzie s = ė + λ·e = 0 dynamika błędu jest
 * autonomiczna i sprowadza się do ė = -λ·e. Symuluje czystą dynamikę
 * błędu pod różnymi λ, bez planta — czysta lekcja geometryczna.
 */

const T_MAX = 4;
const DT = 0.01;
const E0 = 1.0;

function simulateOnManifold(lambda: number) {
  // Na s = 0: ė = -λ·e, e(0) = E0
  const samples: { t: number; e: number }[] = [];
  let e = E0;
  let t = 0;
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    samples.push({ t: r2(t), e: r2(e) });
    e += -lambda * e * DT;
    t += DT;
  }
  return samples;
}

export function SlidingSurfaceConcept() {
  const [lambda, setLambda] = useState(2);

  const samples = useMemo(() => simulateOnManifold(lambda), [lambda]);
  const tau = 1 / lambda;
  const t05 = Math.log(2) / lambda; // half-time

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametr powierzchni"
            params={[
              {
                name: "lambda",
                label: "λ",
                unit: "1/s",
                min: 0.5,
                max: 10,
                step: 0.1,
                value: lambda,
                onChange: setLambda,
                precision: 2,
              },
            ]}
            onReset={() => setLambda(2)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              dynamika na manifoldzie s = 0
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">τ = 1/λ</span>
              <span className="text-right">{tau.toFixed(3)} s</span>
              <span className="text-[var(--muted)]">t (e → 0.5)</span>
              <span className="text-right">{t05.toFixed(3)} s</span>
              <span className="text-[var(--muted)]">t (e → 0.05)</span>
              <span className="text-right">{(3 / lambda).toFixed(3)} s</span>
            </div>
            <div className="text-[var(--muted)] text-[11px] leading-snug pt-1">
              Większe λ — szybsza zbieżność, ale wymaga większych η i u_eq
              (więcej energii sterowania). Praktyczny zakres λ ≈ 1–5 dla
              większości planta.
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "e (na s=0)",
                color: "var(--c-measure)",
                data: samples.map((p) => ({ t: p.t, y: p.e })),
              },
              {
                label: "envelope e₀·exp(−λt)",
                color: "var(--c-error)",
                data: samples.map((p) => ({ t: p.t, y: E0 * Math.exp(-lambda * p.t) })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.1, 1.05]}
            xLabel="t [s]"
            yLabel="e (błąd)"
            annotations={[
              {
                type: "hline",
                y: 0,
                color: "var(--c-reference)",
                dashed: false,
              },
              {
                type: "vline",
                x: tau,
                label: "τ = 1/λ",
                color: "var(--c-disturb)",
              },
            ]}
            height={240}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Powierzchnia ślizgowa</strong> to manifold w przestrzeni
          stanu, na którym <em>chcemy</em> znaleźć trajektorię. Definiujemy ją
          jako kombinację błędu i jego pochodnej:
        </p>
        <MathBlock tex="s(e, \dot e) = \dot e + \lambda\,e, \qquad e = r - x." />
        <p>
          Jeśli pętla utrzyma <M tex="s = 0" />, to{" "}
          <M tex="\dot e = -\lambda\,e" />, a stąd{" "}
          <M tex="e(t) = e(0) \cdot e^{-\lambda t}" /> — eksponencjalna
          zbieżność do zera z czasem charakterystycznym{" "}
          <M tex="\tau = 1/\lambda" />. To dynamika{" "}
          <em>pierwszego rzędu</em> uzyskana z planta drugiego rzędu —
          wymiar został zredukowany.
        </p>
        <p>
          Sterowanie ślizgowe to dwa zadania na raz: <strong>(1)</strong>{" "}
          doprowadzić trajektorię z dowolnego stanu początkowego do{" "}
          <M tex="s = 0" /> w czasie skończonym; <strong>(2)</strong>{" "}
          utrzymać <M tex="s = 0" /> mimo zaburzeń. Pierwsze zadanie nazywa
          się <em>reaching phase</em>, drugie <em>sliding phase</em>.
        </p>
        <p className="text-[var(--muted)]">
          <strong>Spróbuj</strong>: λ = 0.5 daje wolną zbieżność (τ = 2 s).
          λ = 5 daje τ = 0.2 s — dziesięciokrotnie szybciej. Cena: większe{" "}
          <M tex="K" /> i większy peak <M tex="u" /> w fazie reaching.
        </p>
      </div>
    </div>
  );
}
