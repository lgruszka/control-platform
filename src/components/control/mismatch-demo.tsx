"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS, type MSDParams } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { makeSMC } from "@/lib/controllers/smc";
import { lqrGain, discretize } from "@/lib/controllers/mpc";
import type { Mat2, Vec2 } from "@/lib/numerics/linalg2";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT = 0.005;
const REF = 1.0;

// Kontrolery zaprojektowane dla nominalnych parametrów. Plant
// może mieć inne wartości — i właśnie to mierzymy.
const NOMINAL = MSD_DEFAULTS;

const Q_LQR: Mat2 = [
  [10, 0],
  [0, 1],
];
const R_LQR = 0.1;

type Sample = { t: number; y: number; u: number };

function simulatePID(actualM: number) {
  const plant: MSDParams = { ...NOMINAL, m: actualM };
  const f = msdRhs(plant);
  // PID z feedforward dla nominalnego k·r
  const ctrl = makePID({ Kp: 8, Ki: 4, Kd: 2 });
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const u = ctrl.step(REF, state[0], DT).u + NOMINAL.k * REF;
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 4 === 0) samples.push({ t: r2(t), y: r2(state[0]), u: r2(u) });
  }
  return samples;
}

function simulateSMC(actualM: number) {
  const plant: MSDParams = { ...NOMINAL, m: actualM };
  const f = msdRhs(plant);
  // SMC zaprojektowany dla NOMINALNYCH parametrów — używa NOMINAL w u_eq
  const ctrl = makeSMC(NOMINAL, { lambda: 3, eta: 5 });
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const u = ctrl.step(REF, state[0], state[1]).u;
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 4 === 0) samples.push({ t: r2(t), y: r2(state[0]), u: r2(u) });
  }
  return samples;
}

function simulateLQR(actualM: number) {
  const plant: MSDParams = { ...NOMINAL, m: actualM };
  const A_cont: Mat2 = [
    [0, 1],
    [-NOMINAL.k / NOMINAL.m, -NOMINAL.c / NOMINAL.m],
  ];
  const B_cont: Vec2 = [0, 1 / NOMINAL.m];
  const { Ad, Bd } = discretize(A_cont, B_cont, DT);
  const K = lqrGain(Ad, Bd, Q_LQR, R_LQR);
  const f = msdRhs(plant);
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    // u = -K·([x-r, ẋ]) + k·r (feedforward + state feedback)
    const u =
      -K[0] * (state[0] - REF) - K[1] * state[1] + NOMINAL.k * REF;
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 4 === 0) samples.push({ t: r2(t), y: r2(state[0]), u: r2(u) });
  }
  return samples;
}

function metrics(samples: Sample[]) {
  let iae = 0;
  let uMax = 0;
  for (let i = 0; i < samples.length; i++) {
    const e = REF - samples[i].y;
    iae += Math.abs(e) * (i > 0 ? samples[i].t - samples[i - 1].t : 0);
    if (Math.abs(samples[i].u) > uMax) uMax = Math.abs(samples[i].u);
  }
  const yFinal = samples[samples.length - 1].y;
  const ess = REF - yFinal;
  return { iae, uMax, ess };
}

export function MismatchDemo() {
  const [logRatio, setLogRatio] = useState(0); // log10(actualM / nominalM)
  const ratio = Math.pow(10, logRatio);
  const actualM = NOMINAL.m * ratio;

  const sims = useMemo(
    () => [
      {
        label: "PID",
        color: "var(--c-error)",
        href: "/modules/2-pid",
        samples: simulatePID(actualM),
      },
      {
        label: "SMC",
        color: "var(--c-control)",
        href: "/modules/3-smc-classical",
        samples: simulateSMC(actualM),
      },
      {
        label: "LQR",
        color: "var(--c-measure)",
        href: "/modules/5-mpc",
        samples: simulateLQR(actualM),
      },
    ],
    [actualM],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="rzeczywista masa planta"
            params={[
              {
                name: "logRatio",
                label: "log₁₀ (m_actual / m_nominal)",
                min: -0.5,
                max: 0.5,
                step: 0.05,
                value: logRatio,
                onChange: setLogRatio,
                precision: 2,
              },
            ]}
            onReset={() => setLogRatio(0)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px]">
              parametry
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span>m nominal</span>
              <span className="text-right">{NOMINAL.m.toFixed(2)} kg</span>
              <span>m actual</span>
              <span className="text-right">{actualM.toFixed(2)} kg</span>
              <span>mismatch</span>
              <span className="text-right">
                {((ratio - 1) * 100).toFixed(0)}%
              </span>
            </div>
            <p className="pt-1">
              Wszystkie 3 kontrolery zaprojektowane pod m = {NOMINAL.m} kg.
              Plant ma masę m × {ratio.toFixed(2)}. Skok r = 1 w t = 0.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "r (cel)",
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
            yRange={[-0.2, 1.6]}
            xLabel="t [s]"
            yLabel="y (pozycja)"
            height={240}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {sims.map(({ label, color, samples }) => {
          const m = metrics(samples);
          return (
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
                <span className="text-[var(--muted)]">IAE</span>
                <span className="text-right">{m.iae.toFixed(3)}</span>
                <span className="text-[var(--muted)]">peak |u|</span>
                <span className="text-right">{m.uMax.toFixed(2)} N</span>
                <span className="text-[var(--muted)]">e_ss</span>
                <span className="text-right">{m.ess.toFixed(3)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Mismatch m</strong> oznacza, że aktuator dla tej samej
          siły daje różne przyspieszenie niż controller się spodziewa.
          Każdy regulator interpretuje to inaczej:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>PID</strong> z I-termem zauważa, że plant nie idzie
            dokładnie tam, gdzie planował, i koryguje. Przy 50% mismatch
            transient wydłuża się, ale e_ss zostaje zerowane.
          </li>
          <li>
            <strong>SMC</strong> najmniej dotknięty — projekt opiera się na
            ograniczonym matched uncertainty. Mismatch m to dokładnie
            takie zaburzenie, na które SMC ma formalną gwarancję{" "}
            <em>jeśli η jest dobrane wystarczająco duże</em>.
          </li>
          <li>
            <strong>LQR</strong> użył gainów dostrojonych pod nominalny m.
            Pod większym m → kontroler jest „za słaby" (zachowuje się
            jak pod-tłumiony PD); pod mniejszym → „za silny" (skutek
            zbliżony do nadtłumienia z większym przeregulowaniem).
            Brak mechanizmu samokorekty na mismatch.
          </li>
        </ul>
        <p>
          Spróbuj <strong>m × 2</strong> (logRatio = +0.3): SMC nadal
          trafia w cel; PID też, ale wolniej; LQR ma większy steady-state
          error bo brakuje I-termu. Spróbuj <strong>m × 0.3</strong>{" "}
          (logRatio = −0.5): wszystkie zaczynają oscylować, bo system stał
          się szybszy niż projekt zakładał.
        </p>
      </div>
    </div>
  );
}
