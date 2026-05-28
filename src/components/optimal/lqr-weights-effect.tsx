"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { MSD_DEFAULTS, msdRhs } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { lqrGain, discretize } from "@/lib/controllers/mpc";
import type { Mat2, Vec2 } from "@/lib/numerics/linalg2";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT = 0.005;

const A_CONT: Mat2 = [
  [0, 1],
  [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
];
const B_CONT: Vec2 = [0, 1 / MSD_DEFAULTS.m];

function simulate(qPos: number, qVel: number, R: number) {
  const Q: Mat2 = [
    [qPos, 0],
    [0, qVel],
  ];
  const { Ad, Bd } = discretize(A_CONT, B_CONT, DT);
  const K = lqrGain(Ad, Bd, Q, R);
  const f = msdRhs(MSD_DEFAULTS);
  let state = [1, 0]; // x = 1 (perturbed)
  let t = 0;
  const samples: { t: number; x: number; v: number; u: number }[] = [];
  const N = Math.ceil(T_MAX / DT);
  let totalCost = 0;
  for (let i = 0; i <= N; i++) {
    const u = -K[0] * state[0] - K[1] * state[1];
    totalCost += (qPos * state[0] ** 2 + qVel * state[1] ** 2 + R * u * u) * DT;
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        x: r2(state[0]),
        v: r2(state[1]),
        u: r2(u),
      });
    }
    if (i < N) {
      state = rk4Step(f, state, u, t, DT);
      t += DT;
    }
  }
  return { samples, K, totalCost };
}

export function LQRWeightsEffect() {
  const [logQPos, setLogQPos] = useState(1); // 10^logQPos
  const [logQVel, setLogQVel] = useState(0);
  const [logR, setLogR] = useState(0);

  const qPos = Math.pow(10, logQPos);
  const qVel = Math.pow(10, logQVel);
  const R = Math.pow(10, logR);

  const { samples, K, totalCost } = useMemo(
    () => simulate(qPos, qVel, R),
    [qPos, qVel, R],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="wagi LQR (skala log₁₀)"
            params={[
              {
                name: "logQPos",
                label: "Q₁₁ (waga pozycji)",
                min: -2,
                max: 4,
                step: 0.2,
                value: logQPos,
                onChange: setLogQPos,
                precision: 1,
              },
              {
                name: "logQVel",
                label: "Q₂₂ (waga prędkości)",
                min: -2,
                max: 4,
                step: 0.2,
                value: logQVel,
                onChange: setLogQVel,
                precision: 1,
              },
              {
                name: "logR",
                label: "R (waga sterowania)",
                min: -3,
                max: 3,
                step: 0.2,
                value: logR,
                onChange: setLogR,
                precision: 1,
              },
            ]}
            onReset={() => {
              setLogQPos(1);
              setLogQVel(0);
              setLogR(0);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              wartości
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">Q₁₁</span>
              <span className="text-right">{qPos.toFixed(2)}</span>
              <span className="text-[var(--muted)]">Q₂₂</span>
              <span className="text-right">{qVel.toFixed(2)}</span>
              <span className="text-[var(--muted)]">R</span>
              <span className="text-right">{R.toFixed(3)}</span>
              <span className="text-[var(--muted)]">K_x</span>
              <span className="text-right">{K[0].toFixed(2)}</span>
              <span className="text-[var(--muted)]">K_ẋ</span>
              <span className="text-right">{K[1].toFixed(2)}</span>
              <span className="text-[var(--muted)]">koszt J</span>
              <span className="text-right">{totalCost.toFixed(3)}</span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "x (pozycja)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x })),
              },
              {
                label: "ẋ (prędkość)",
                color: "var(--c-disturb)",
                data: samples.map((s) => ({ t: s.t, y: s.v })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-2, 2]}
            xLabel="t [s]"
            yLabel="stan"
            height={170}
          />
          <TimeSeriesChart
            series={[
              {
                label: "u (sterowanie)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.u })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-25, 25]}
            xLabel="t [s]"
            yLabel="u"
            height={150}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          LQR minimalizuje koszt kwadratowy:
        </p>
        <MathBlock tex="J = \int_0^\infty \big( x^T Q x + R u^2 \big)\, dt" />
        <p>
          Wagi <M tex="Q, R" /> mówią <em>co jest ważne</em>:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Q₁₁ wysokie</strong> — penalty za odchylenie pozycji →
            agresywna pozycja, duży gain K_x, dużo sterowania.
          </li>
          <li>
            <strong>Q₂₂ wysokie</strong> — penalty za prędkość → gładka
            trajektoria, mniej oscylacji.
          </li>
          <li>
            <strong>R wysokie</strong> — penalty za sterowanie → oszczędne
            u, mały K, ale wolniejsza trajektoria.
          </li>
        </ul>
        <p>
          <strong>Spróbuj</strong>: R = 100 (logR = 2): kontroler „leniwy",
          mały u, długa zbieżność. R = 0.01: agresywny, duże u, szybkie
          sprowadzenie do 0. Q₁₁ = 1000: pozycja priorytetem, kontroler
          „wstrzykuje" duże u żeby szybko skorygować.
        </p>
      </div>
    </div>
  );
}
