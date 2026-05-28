"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { makeSMC } from "@/lib/controllers/smc";
import { lqrGain, discretize } from "@/lib/controllers/mpc";
import type { Mat2, Vec2 } from "@/lib/numerics/linalg2";
import { createRNG, gaussianNoise } from "@/lib/numerics/random";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT = 0.005;
const REF = 1.0;
const SEED_Y = 42;
const SEED_YDOT = 137;

const Q_LQR: Mat2 = [
  [10, 0],
  [0, 1],
];
const R_LQR = 0.1;

type Sample = { t: number; y: number; u: number; yMeas: number };

function simulate(
  controller: (yMeas: number, ydotMeas: number, dt: number) => number,
  sigma: number,
) {
  const f = msdRhs(MSD_DEFAULTS);
  const rngY = createRNG(SEED_Y);
  const rngYdot = createRNG(SEED_YDOT);
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0, yMeas: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const yMeas = state[0] + gaussianNoise(rngY, sigma);
    const ydotMeas = state[1] + gaussianNoise(rngYdot, sigma * 5); // pochodna estymowana — większy szum
    const u = controller(yMeas, ydotMeas, DT);
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 4 === 0) {
      samples.push({ t: r2(t), y: r2(state[0]), u: r2(u), yMeas: r2(yMeas) });
    }
  }
  return samples;
}

function buildPID() {
  const ctrl = makePID({ Kp: 8, Ki: 4, Kd: 2 });
  return (yMeas: number, _ydotMeas: number, dt: number) =>
    ctrl.step(REF, yMeas, dt).u + MSD_DEFAULTS.k * REF;
}

function buildSMC() {
  const ctrl = makeSMC(MSD_DEFAULTS, { lambda: 3, eta: 5 });
  return (yMeas: number, ydotMeas: number, _dt: number) =>
    ctrl.step(REF, yMeas, ydotMeas).u;
}

function buildLQR() {
  const A_cont: Mat2 = [
    [0, 1],
    [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
  ];
  const B_cont: Vec2 = [0, 1 / MSD_DEFAULTS.m];
  const { Ad, Bd } = discretize(A_cont, B_cont, DT);
  const K = lqrGain(Ad, Bd, Q_LQR, R_LQR);
  return (yMeas: number, ydotMeas: number, _dt: number) =>
    -K[0] * (yMeas - REF) - K[1] * ydotMeas + MSD_DEFAULTS.k * REF;
}

function rmsU(samples: Sample[]) {
  const us = samples.map((s) => s.u);
  const mu = us.reduce((a, x) => a + x, 0) / us.length;
  const v = us.reduce((a, x) => a + (x - mu) ** 2, 0) / us.length;
  return Math.sqrt(v);
}

export function NoiseDemo() {
  const [sigma, setSigma] = useState(0.02);

  const sims = useMemo(
    () => [
      {
        label: "PID",
        color: "var(--c-error)",
        samples: simulate(buildPID(), sigma),
      },
      {
        label: "SMC",
        color: "var(--c-control)",
        samples: simulate(buildSMC(), sigma),
      },
      {
        label: "LQR",
        color: "var(--c-measure)",
        samples: simulate(buildLQR(), sigma),
      },
    ],
    [sigma],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="szum pomiarowy"
            params={[
              {
                name: "sigma",
                label: "σ_y (odchylenie szumu y)",
                unit: "m",
                min: 0,
                max: 0.1,
                step: 0.005,
                value: sigma,
                onChange: setSigma,
                precision: 3,
              },
            ]}
            onReset={() => setSigma(0.02)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed space-y-1.5">
            <p>
              Szum dodawany do <em>pomiaru</em> y i ẏ przed feedem do
              kontrolera. Szum ẏ ma 5× większe σ — odzwierciedla to fakt,
              że pochodna estymowana z różnicy lub żyroskopu jest{" "}
              <em>znacząco</em> bardziej hałaśliwa niż sam pomiar pozycji.
            </p>
            <p className="pt-1">
              Ten sam seed dla rngY i rngYdot we wszystkich kontrolerach —
              różnice w u(t) wynikają z różnych przepustów wzmocnień, nie
              z innego szumu.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "r",
                color: "var(--c-reference)",
                data: sims[0].samples.map((s) => ({ t: s.t, y: REF })),
                dashed: true,
              },
              ...sims.map(({ label, color, samples }) => ({
                label,
                color,
                data: samples.map((s) => ({ t: s.t, y: s.y })),
              })),
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.2, 1.4]}
            xLabel="t [s]"
            yLabel="y (rzeczywista pozycja)"
            height={180}
          />
          <TimeSeriesChart
            series={sims.map(({ label, color, samples }) => ({
              label: `u — ${label}`,
              color,
              data: samples.map((s) => ({ t: s.t, y: s.u })),
            }))}
            xRange={[0, T_MAX]}
            yRange={[-15, 15]}
            xLabel="t [s]"
            yLabel="u (sterowanie)"
            height={180}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {sims.map(({ label, color, samples }) => (
          <div
            key={label}
            className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2.5"
          >
            <div
              className="text-xs font-mono uppercase tracking-wider mb-1"
              style={{ color }}
            >
              {label}
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 text-xs font-mono">
              <span className="text-[var(--muted)]">RMS u</span>
              <span className="text-right">{rmsU(samples).toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Szum pomiarowy</strong> to stały problem każdej
          implementacji praktycznej. Każdy kontroler reaguje inaczej:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>SMC</strong> jest najwrażliwszy — funkcja{" "}
            <M tex="\mathrm{sgn}(s)" /> przerzuca u o ±2η przy każdym
            przejściu zera s, a szum w y i ẏ powoduje, że s przechodzi
            przez zero średnio kilka razy częściej. Skutek: u jest niemal
            white noise z amplitudą bliską η. Boundary layer i
            super-twisting (moduł 4) są standardowymi remediami.
          </li>
          <li>
            <strong>PID</strong> z D-termem ma podobny problem — różniczka
            szumu jest jeszcze bardziej hałaśliwa. Filtr na D (moduł 2 §4)
            tłumi to znacząco. Bez filtra D-term wzmacnia szum
            proporcjonalnie do K_d/dt.
          </li>
          <li>
            <strong>LQR</strong> jest bardziej odporny — jego gainy są
            ograniczone projektem, brak D-termu w klasycznym sensie. Ale
            gdy K[1] (wzmocnienie ẋ) jest duże, też wzmacnia szum w ẏ.
            Standard rozwiązaniem jest filtr Kalmana, który optymalnie
            łączy pomiary z modelem (moduł nieobjęty kursem; patrz{" "}
            <a href="/topics/lqg" className="text-[var(--accent)] hover:underline">/topics/lqg</a>).
          </li>
        </ul>
        <p>
          Spróbuj σ = 0: wszystkie kontrolery zachowują się czysto. σ = 0.1:
          SMC u(t) wygląda jak biały szum, PID ma duże skoki, LQR
          najgładszy.
        </p>
      </div>
    </div>
  );
}
