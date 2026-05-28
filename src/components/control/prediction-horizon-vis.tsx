"use client";

import { useMemo, useState } from "react";
import { ParameterSliders } from "./parameter-sliders";
import { TimeSeriesChart } from "./time-series-chart";
import { Math as M, MathBlock } from "@/components/ui/math";
import {
  discretize,
  finiteHorizonGains,
  predictTrajectory,
  solveBoxConstrainedMPC,
} from "@/lib/controllers/mpc";
import { MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { matVec2, type Mat2, type Vec2 } from "@/lib/numerics/linalg2";
import { r2 } from "@/lib/utils";

const T_MAX = 8;
const TS = 0.1; // sample time MPC
const REF = 1.0;

const A_CONT: Mat2 = [
  [0, 1],
  [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
];
const B_CONT: Vec2 = [0, 1 / MSD_DEFAULTS.m];

const Q: Mat2 = [
  [10, 0],
  [0, 1],
];

/**
 * Symulacja receding-horizon: w każdym kroku liczymy U_0..U_{N-1} pod
 * bieżącym x_0, aplikujemy U_0, przesuwamy stan, powtarzamy. Zachowujemy
 * też przewidywaną trajektorię w wybranych chwilach do narysowania
 * „cienia w przyszłość".
 */
function simulateRH(
  N: number,
  R: number,
  uMax: number,
  snapshotTimes: number[],
) {
  const { Ad, Bd } = discretize(A_CONT, B_CONT, TS);
  // sterujemy do x = [r, 0] — tłumaczymy stan
  const xRef: Vec2 = [REF, 0];
  // ekwiwalentne sterowanie (utrzymanie x = r): u_eq = k·r
  const uEq = MSD_DEFAULTS.k * REF;
  let x: Vec2 = [0, 0];
  let warmStart: number[] | undefined;
  const tEnd = T_MAX;
  const samples: { t: number; x: number; u: number }[] = [
    { t: 0, x: 0, u: uEq },
  ];
  const snapshots: { t: number; predict: Vec2[]; uSeq: number[] }[] = [];
  let t = 0;
  while (t < tEnd) {
    const dx: Vec2 = [x[0] - xRef[0], x[1] - xRef[1]];
    // QP: min over U Σ dx_k^T Q dx_k + R u_k^2
    const U = solveBoxConstrainedMPC(
      Ad,
      Bd,
      Q,
      R,
      dx,
      N,
      uMax,
      warmStart,
    );
    const u = U[0] + uEq;
    // snapshot
    if (snapshotTimes.some((st) => Math.abs(st - t) < TS / 2)) {
      const predDx = predictTrajectory(Ad, Bd, dx, U);
      const predX: Vec2[] = predDx.map(
        (v) => [v[0] + xRef[0], v[1] + xRef[1]] as Vec2,
      );
      snapshots.push({ t, predict: predX, uSeq: U.map((ui) => ui + uEq) });
    }
    // step plant
    const Ax = matVec2(Ad, x);
    x = [Ax[0] + Bd[0] * U[0], Ax[1] + Bd[1] * U[0]];
    t += TS;
    samples.push({ t: r2(t), x: r2(x[0]), u: r2(u) });
    // warm start: shift U
    warmStart = [...U.slice(1), 0];
  }
  return { samples, snapshots };
}

export function PredictionHorizonVis() {
  const [N, setN] = useState(15);
  const [R, setR] = useState(0.1);
  const [uMax, setUMax] = useState(8);

  const snapshotTimes = useMemo(() => [0.0, 0.5, 1.5, 3.0], []);

  const { samples, snapshots } = useMemo(
    () => simulateRH(N, R, uMax, snapshotTimes),
    [N, R, uMax, snapshotTimes],
  );

  // Series do wykresu — pełna trajektoria + wszystkie predykcje
  const PREDICTION_SHADES = [
    "#a855f780",
    "#a855f7a0",
    "#a855f7c0",
    "#a855f7e0",
  ];
  const predictionSeries = snapshots.map((snap, i) => ({
    label: `predykcja t=${snap.t.toFixed(1)}s`,
    color: PREDICTION_SHADES[i % PREDICTION_SHADES.length],
    data: snap.predict.map((v, k) => ({
      t: r2(snap.t + k * TS),
      y: r2(v[0]),
    })),
    dashed: true,
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry MPC"
            params={[
              {
                name: "N",
                label: "N (długość horyzontu)",
                min: 3,
                max: 40,
                step: 1,
                value: N,
                onChange: setN,
                precision: 0,
              },
              {
                name: "R",
                label: "R (waga sterowania)",
                min: 0.01,
                max: 5,
                step: 0.01,
                value: R,
                onChange: setR,
                precision: 2,
              },
              {
                name: "uMax",
                label: "u_max (saturacja)",
                unit: "N",
                min: 1,
                max: 30,
                step: 0.5,
                value: uMax,
                onChange: setUMax,
                precision: 1,
              },
            ]}
            onReset={() => {
              setN(15);
              setR(0.1);
              setUMax(8);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            <p>
              <strong>4 fioletowe „cienie"</strong> to przewidywane
              trajektorie planowane przez MPC w chwilach{" "}
              {snapshotTimes.join(", ")} s. Każda zaczyna się w bieżącej
              pozycji (kropka) i pokazuje, jak MPC <em>wyobraża sobie</em>{" "}
              następne <M tex="N" /> kroków. Niebieska linia to to, co
              FAKTYCZNIE się stało.
            </p>
            <p className="mt-2">
              Zauważ: predykcja z t=0 nie pokrywa się z rzeczywistą
              trajektorią (mimo identycznych parametrów planu). MPC w
              każdym kroku replanuje od bieżącej obserwacji — to{" "}
              <em>receding horizon principle</em>.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "r (cel)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: REF })),
                dashed: true,
              },
              ...predictionSeries,
              {
                label: "x (rzeczywista)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.2, 1.6]}
            xLabel="t [s]"
            yLabel="x"
            height={260}
          />
          <TimeSeriesChart
            series={[
              {
                label: "u (zaaplikowane)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.u })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-uMax * 1.5, uMax * 1.5]}
            xLabel="t [s]"
            yLabel="u"
            annotations={[
              {
                type: "hline",
                y: uMax,
                label: `±u_max = ${uMax}`,
                color: "var(--c-disturb)",
              },
              {
                type: "hline",
                y: -uMax,
                color: "var(--c-disturb)",
              },
            ]}
            height={160}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Receding horizon</strong>. W chwili <M tex="t" /> MPC:
        </p>
        <ol className="ml-5 list-decimal text-[var(--muted)] space-y-1">
          <li>
            mierzy stan <M tex="x_t" />,
          </li>
          <li>
            rozwiązuje problem optymalizacji na horyzoncie <M tex="N" />:{" "}
            znajduje sekwencję sterowań{" "}
            <M tex="u_t, u_{t+1}, \ldots, u_{t+N-1}" /> minimalizującą koszt
            kwadratowy z ograniczeniami,
          </li>
          <li>
            aplikuje TYLKO <M tex="u_t" />,
          </li>
          <li>
            w kolejnym kroku <M tex="t + 1" /> wszystko zaczyna się od nowa
            (z świeżą obserwacją <M tex="x_{t+1}" />
            ).
          </li>
        </ol>
        <p>
          „Cień w przyszłość" jest WYRZUCANY w każdym kroku. To jest źródło
          robustności MPC: błędy modelu nie kumulują się, bo predykcja
          startuje od pomiaru, a nie od poprzedniej predykcji.
        </p>
        <p>
          Zwiększ <M tex="R" /> i widać, że MPC „oszczędza energię" —
          predykcja wyprowadza system wolniej, ale gładziej. Zmniejsz{" "}
          <M tex="u_{max}" /> do 3 — predykcja zacznie „uderzać" o
          ograniczenie i odkształcać się: trajektoria nie idzie już w
          najszybsze rozwiązanie, tylko w najszybsze <em>dopuszczalne</em>.
        </p>
      </div>
    </div>
  );
}
