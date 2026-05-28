"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT = 0.005;

/**
 * Klasyczny obserwator Luenbergera dla MSD.
 * Plant (mierzymy tylko pozycję x₁):
 *   ẋ = A x + B u,    y = C x = x₁
 *
 * Observer:
 *   x̂̇ = A x̂ + B u + L (y - C x̂)
 *
 * Z dynamiki błędu  ė = (A - LC) e:
 *   wybierając L tak, by A - LC miało wartości własne w lewej półpłaszczyźnie,
 *   ê → 0 niezależnie od warunku początkowego.
 */

type Sample = {
  t: number;
  x1: number;
  x2: number;
  xh1: number;
  xh2: number;
};

const A: [[number, number], [number, number]] = [
  [0, 1],
  [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
];
const B: [number, number] = [0, 1 / MSD_DEFAULTS.m];

function simulate(L1: number, L2: number, x0Err: number) {
  const f = msdRhs(MSD_DEFAULTS);
  // start: rzeczywisty stan, observer ma niezerowy błąd początkowy
  let state: number[] = [1, 0];
  let xHat: number[] = [1 + x0Err, x0Err];
  let t = 0;
  const samples: Sample[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        x1: r2(state[0]),
        x2: r2(state[1]),
        xh1: r2(xHat[0]),
        xh2: r2(xHat[1]),
      });
    }
    if (i < N) {
      const u = 0; // bez sterowania, obserwator goni stan
      // plant step
      state = rk4Step(f, state, u, t, DT);
      // observer step — explicit Euler dla prostoty
      const y = state[0]; // mierzymy x₁
      const yHat = xHat[0]; // C x̂
      const innov = y - yHat;
      const dxh1 = A[0][0] * xHat[0] + A[0][1] * xHat[1] + B[0] * u + L1 * innov;
      const dxh2 = A[1][0] * xHat[0] + A[1][1] * xHat[1] + B[1] * u + L2 * innov;
      xHat = [xHat[0] + dxh1 * DT, xHat[1] + dxh2 * DT];
      t += DT;
    }
  }
  return samples;
}

export function LuenbergerDemo() {
  const [L1, setL1] = useState(4);
  const [L2, setL2] = useState(6);
  const [x0Err, setX0Err] = useState(0.5);

  const samples = useMemo(
    () => simulate(L1, L2, x0Err),
    [L1, L2, x0Err],
  );

  // Wartości własne A - LC (gdzie C = [1, 0]):
  // A - LC = [[-L1, 1], [-k/m - L2, -c/m]]
  // trace = -L1 - c/m, det = (-L1)*(-c/m) - 1*(-k/m - L2) = L1*c/m + k/m + L2
  const tr = -L1 - MSD_DEFAULTS.c / MSD_DEFAULTS.m;
  const det =
    (L1 * MSD_DEFAULTS.c) / MSD_DEFAULTS.m + MSD_DEFAULTS.k / MSD_DEFAULTS.m + L2;
  const disc = tr * tr - 4 * det;
  let eigLabel = "";
  if (disc > 0) {
    const l1 = (tr + Math.sqrt(disc)) / 2;
    const l2 = (tr - Math.sqrt(disc)) / 2;
    eigLabel = `λ₁=${l1.toFixed(2)}, λ₂=${l2.toFixed(2)}`;
  } else {
    const re = tr / 2;
    const im = Math.sqrt(-disc) / 2;
    eigLabel = `λ=${re.toFixed(2)} ± ${im.toFixed(2)}i`;
  }
  const stable = (disc > 0 ? tr < 0 && det > 0 : tr < 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="wzmocnienie obserwatora L"
            params={[
              {
                name: "L1",
                label: "L₁ (gain na x̂₁)",
                min: 0,
                max: 20,
                step: 0.5,
                value: L1,
                onChange: setL1,
                precision: 1,
              },
              {
                name: "L2",
                label: "L₂ (gain na x̂₂)",
                min: 0,
                max: 30,
                step: 0.5,
                value: L2,
                onChange: setL2,
                precision: 1,
              },
              {
                name: "x0Err",
                label: "błąd estymacji w t=0",
                min: -1,
                max: 1,
                step: 0.05,
                value: x0Err,
                onChange: setX0Err,
                precision: 2,
              },
            ]}
            onReset={() => {
              setL1(4);
              setL2(6);
              setX0Err(0.5);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              dynamika błędu A − LC
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">trace</span>
              <span className="text-right">{tr.toFixed(2)}</span>
              <span className="text-[var(--muted)]">det</span>
              <span className="text-right">{det.toFixed(2)}</span>
              <span className="text-[var(--muted)]">wartości własne</span>
              <span className="text-right">{eigLabel}</span>
              <span className="text-[var(--muted)]">stabilne?</span>
              <span
                className="text-right font-medium"
                style={{
                  color: stable ? "var(--c-reference)" : "var(--c-error)",
                }}
              >
                {stable ? "tak" : "nie"}
              </span>
            </div>
            <p className="text-[var(--muted)] leading-snug pt-1 text-[11px]">
              Wybór L: wartości własne A − LC w lewej półpłaszczyźnie =
              błąd estymacji zbiega do zera. Większe |L| = szybsza
              zbieżność, ale większa wrażliwość na szum pomiarowy.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "x₁ (rzeczywista pozycja — mierzona)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x1 })),
              },
              {
                label: "x̂₁ (estymata)",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.xh1 })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-1.5, 1.5]}
            xLabel="t [s]"
            yLabel="x₁ (pozycja)"
            height={170}
          />
          <TimeSeriesChart
            series={[
              {
                label: "x₂ (rzeczywista prędkość — NIE mierzona)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x2 })),
              },
              {
                label: "x̂₂ (estymata)",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.xh2 })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-3, 3]}
            xLabel="t [s]"
            yLabel="x₂ = ẋ₁ (prędkość, ESTYMOWANA)"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Co tu się dzieje.</strong> Plant — MSD (m=1, c=2, k=4) —
          startuje od stanu <M tex="[1, 0]" />. Obserwator startuje z
          błędem <M tex={`[1 + ${x0Err.toFixed(2)}, ${x0Err.toFixed(2)}]`} /> —
          czyli zaczyna „nieprawidłowo". Ale dostaje tylko pomiar{" "}
          <M tex="y = x_1" /> i powinien sam dojść do prawidłowego{" "}
          <M tex="x_2" />.
        </p>
        <p>
          Sprawdź: estymata <M tex="\hat x_1" /> (czerwona, górny wykres)
          szybko zbiega do prawdziwej pozycji <M tex="x_1" /> (niebieska).
          Co WAŻNIEJSZE — estymata <M tex="\hat x_2" /> (czerwona, dolny
          wykres) ZNAJDUJE prawdziwą prędkość <M tex="x_2" /> mimo że
          prędkość NIE BYŁA MIERZONA. Tu jest cała magia obserwatora.
        </p>
        <p>
          Spróbuj <strong>L₁ = 0, L₂ = 0</strong>: obserwator nie używa
          pomiaru — to po prostu „kopia" planta uruchomiona z błędnym
          początkiem. Estymata nie zbiega do prawdy, idą obok siebie z
          osobnymi dynamikami.
        </p>
        <p>
          Spróbuj <strong>L₁ = 20</strong>: agresywne wzmocnienie,
          obserwator zbiega bardzo szybko. Wadą w praktyce: duże L
          wzmacnia szum pomiarowy proporcjonalnie. Standardowy
          kompromis: <em>szybkość zbieżności vs odporność na szum</em>.
        </p>
      </div>
    </div>
  );
}
