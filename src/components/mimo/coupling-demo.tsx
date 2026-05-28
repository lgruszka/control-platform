"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 8;
const DT = 0.01;

/**
 * MIMO 2×2 plant z parametrem sprzężenia α:
 *   ẋ_1 = -x_1 + u_1 + α u_2
 *   ẋ_2 = -x_2 + α u_1 + u_2
 *
 * Steady-state gain matrix:
 *   K = [[1, α], [α, 1]]   (gdy A_ii = -1 dla i=1,2)
 *
 * Pokazujemy:
 *   - sterowanie BEZ decoupling: niezależny PID na każdej osi → silne
 *     zaburzenie y_1 gdy steruje y_2 i odwrotnie
 *   - sterowanie Z decoupling: pre-compensator D = K^-1 dba o niezależność
 *
 * Plus RGA wskaźnik: RGA_ii = (K_ii)(K^-1)_ii ; wartość 1 = brak
 * sprzężenia, 0 = sprzężenie totalne.
 */

function simulate(alpha: number, decouple: boolean) {
  let x1 = 0;
  let x2 = 0;
  let integ1 = 0;
  let integ2 = 0;
  const Kp = 3;
  const Ki = 2;
  // ref signals — step na y1 najpierw, potem na y2
  const ref = (t: number) => ({
    ref1: t > 0.5 ? 1 : 0,
    ref2: t > 4 ? 1 : 0,
  });
  // K = [[1, α], [α, 1]]; K^-1 = 1/(1-α²) [[1, -α], [-α, 1]]
  const det = 1 - alpha * alpha;
  let t = 0;
  const samples: { t: number; r1: number; r2: number; y1: number; y2: number }[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    const { ref1, ref2 } = ref(t);
    const e1 = ref1 - x1;
    const e2 = ref2 - x2;
    integ1 += e1 * DT;
    integ2 += e2 * DT;
    let u1Ctl = Kp * e1 + Ki * integ1;
    let u2Ctl = Kp * e2 + Ki * integ2;
    // Decoupling: u = K^-1 · u_ctl
    let u1 = u1Ctl;
    let u2 = u2Ctl;
    if (decouple && Math.abs(det) > 1e-6) {
      u1 = (u1Ctl - alpha * u2Ctl) / det;
      u2 = (-alpha * u1Ctl + u2Ctl) / det;
    }
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        r1: ref1,
        r2: ref2,
        y1: r2(x1),
        y2: r2(x2),
      });
    }
    x1 += (-x1 + u1 + alpha * u2) * DT;
    x2 += (-x2 + alpha * u1 + u2) * DT;
    t += DT;
  }
  return samples;
}

export function CouplingDemo() {
  const [alpha, setAlpha] = useState(0.7);

  const sims = useMemo(
    () => ({
      naive: simulate(alpha, false),
      decoupled: simulate(alpha, true),
    }),
    [alpha],
  );

  // RGA dla K = [[1, α], [α, 1]]: λ_11 = (1)(1)/(1-α²) = 1/(1-α²)
  // wartości diagonalne — bliskie 1 = brak sprzężenia, bliskie 0 = silne
  const rga11 = 1 / (1 - alpha * alpha);
  const rga12 = -alpha * alpha / (1 - alpha * alpha);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="współczynnik sprzężenia α"
            params={[
              {
                name: "alpha",
                label: "α (cross-coupling)",
                min: 0,
                max: 0.95,
                step: 0.05,
                value: alpha,
                onChange: setAlpha,
                precision: 2,
              },
            ]}
            onReset={() => setAlpha(0.7)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              RGA (Relative Gain Array)
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">RGA₁₁ = RGA₂₂</span>
              <span className="text-right">{rga11.toFixed(3)}</span>
              <span className="text-[var(--muted)]">RGA₁₂ = RGA₂₁</span>
              <span className="text-right">{rga12.toFixed(3)}</span>
              <span className="text-[var(--muted)]">parowanie</span>
              <span
                className="text-right"
                style={{
                  color: rga11 > 0.5 ? "var(--c-reference)" : "var(--c-error)",
                }}
              >
                {rga11 > 0.5 ? "u₁→y₁, u₂→y₂ OK" : "rozważ przeparowanie"}
              </span>
            </div>
            <p className="leading-snug pt-1 text-[var(--muted)] text-[11px]">
              RGA &gt; 1 = sprzężenie wzmacnia. Im większe (przy α →
              1), tym trudniejsza regulacja klasycznym PID per oś.
              Decoupling wymaga inwersji macierzy gain.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "r₁ (cel)",
                color: "var(--c-reference)",
                data: sims.naive.map((s) => ({ t: s.t, y: s.r1 })),
                dashed: true,
              },
              {
                label: "y₁ — niezależne PID (sprzężone)",
                color: "var(--c-error)",
                data: sims.naive.map((s) => ({ t: s.t, y: s.y1 })),
              },
              {
                label: "y₁ — z decoupling",
                color: "var(--c-measure)",
                data: sims.decoupled.map((s) => ({ t: s.t, y: s.y1 })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.5, 2]}
            xLabel="t [s]"
            yLabel="y₁"
            height={170}
          />
          <TimeSeriesChart
            series={[
              {
                label: "r₂ (cel)",
                color: "var(--c-reference)",
                data: sims.naive.map((s) => ({ t: s.t, y: s.r2 })),
                dashed: true,
              },
              {
                label: "y₂ — niezależne PID",
                color: "var(--c-error)",
                data: sims.naive.map((s) => ({ t: s.t, y: s.y2 })),
              },
              {
                label: "y₂ — z decoupling",
                color: "var(--c-measure)",
                data: sims.decoupled.map((s) => ({ t: s.t, y: s.y2 })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.5, 2]}
            xLabel="t [s]"
            yLabel="y₂"
            height={170}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>MIMO 2×2 z cross-coupling α</strong>: sterowanie u_2
          wpływa nie tylko na y_2, ale też na y_1 (przez α). Klasyczne
          PID per oś tego nie wie — gdy reguluje y_2, „rozregulowuje"
          y_1, regulator y_1 musi to skompensować, co dalej zaburza y_2.
          Spirala.
        </p>
        <p>
          <strong>Decoupling</strong>: pre-compensator{" "}
          <M tex="\mathbf{D} = \mathbf{K}^{-1}" /> przekształca wyjście
          regulatora niezależnego (u_ctl) w sterowanie planta (u) tak,
          że efektywnie układ widziany przez regulatora jest{" "}
          diagonalny.
        </p>
        <MathBlock tex="u = D\,u_{ctl}, \quad D \cdot K = I \;\Rightarrow\; y = K\, u = K \cdot K^{-1}\, u_{ctl} = u_{ctl}." />
        <p>
          <strong>RGA</strong> (Bristol 1966):
        </p>
        <MathBlock tex="\Lambda_{ij} = K_{ij} \cdot (K^{-1})_{ji}" />
        <p>
          RGA mówi: w której konfiguracji parowania wejście-wyjście
          klasyczne SISO PID działa najlepiej. Diagonalne RGA bliskie 1 =
          dobre parowanie. Bliskie 0 = błędne parowanie, trzeba zmienić.
          Ujemne = niestabilność (sprzężenie odwrotne).
        </p>
        <p>
          <strong>Spróbuj</strong>: α = 0.1 — sprzężenie znikome,
          niezależne PID radzi sobie świetnie. α = 0.9 — silne sprzężenie,
          PID per oś dziko oscyluje, decoupling daje czyste odpowiedzi.
          α = 1 — singularność (det = 0), decoupling matrix nie istnieje,
          plant ma 0-stopień sterowności (uderzenie tylko w jeden wymiar
          ich sumy).
        </p>
      </div>
    </div>
  );
}
