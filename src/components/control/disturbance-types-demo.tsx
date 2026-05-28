"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { makeSMC } from "@/lib/controllers/smc";
import { lqrGain, discretize } from "@/lib/controllers/mpc";
import type { Mat2, Vec2 } from "@/lib/numerics/linalg2";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 6;
const DT = 0.005;
const REF = 1.0;
const T_DISTURB = 2.0;

const Q_LQR: Mat2 = [
  [10, 0],
  [0, 1],
];
const R_LQR = 0.1;

type Mode = "matched" | "unmatched" | "measurement";

type Sample = { t: number; y: number; u: number };

function simulate(
  controller: (yMeas: number, ydotMeas: number, dt: number) => number,
  mode: Mode,
) {
  const f = msdRhs(MSD_DEFAULTS);
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    // disturbance values (active for t > T_DISTURB)
    const active = t >= T_DISTURB;
    const dInput = active && mode === "matched" ? 1.5 : 0;
    const dState = active && mode === "unmatched" ? 0.4 : 0; // wpływa na ẋ
    const dMeas = active && mode === "measurement" ? 0.15 : 0;

    const yMeas = state[0] + dMeas;
    const ydotMeas = state[1];
    const u = controller(yMeas, ydotMeas, DT);
    // dState dodawany do prawej strony równania ẋ_2 (przyspieszenia)
    const stepResult = rk4Step(f, state, u + dInput, t, DT);
    state = [stepResult[0], stepResult[1] + dState * DT];
    t += DT;
    if (i % 4 === 0) samples.push({ t: r2(t), y: r2(state[0]), u: r2(u) });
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

export function DisturbanceTypesDemo() {
  const [mode, setMode] = useState<Mode>("matched");

  const sims = useMemo(
    () => [
      {
        label: "PID",
        color: "var(--c-error)",
        samples: simulate(buildPID(), mode),
      },
      {
        label: "SMC",
        color: "var(--c-control)",
        samples: simulate(buildSMC(), mode),
      },
      {
        label: "LQR",
        color: "var(--c-measure)",
        samples: simulate(buildLQR(), mode),
      },
    ],
    [mode],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
          typ zaburzenia:
        </span>
        {([
          { k: "matched" as Mode, label: "matched (input, d w u)" },
          { k: "unmatched" as Mode, label: "unmatched (state, d w ẍ)" },
          { k: "measurement" as Mode, label: "measurement (d w y)" },
        ] as const).map((opt) => (
          <button
            key={opt.k}
            onClick={() => setMode(opt.k)}
            className={`text-xs px-3 py-1 rounded font-mono transition-colors ${
              mode === opt.k
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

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
        yRange={[-0.2, 1.8]}
        xLabel="t [s]"
        yLabel="y (rzeczywista pozycja)"
        annotations={[
          {
            type: "vline",
            x: T_DISTURB,
            label: "d ON",
            color: "var(--c-disturb)",
          },
        ]}
        height={220}
      />

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Trzy typy zaburzeń</strong> wchodzą do układu różnymi
          kanałami i mają różne konsekwencje:
        </p>
        <MathBlock tex="\dot x_1 = x_2,\quad \dot x_2 = \tfrac{1}{m}(u + d_{matched}) + d_{state},\quad y = x_1 + d_{meas}" />
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Matched</strong> (<M tex="d_{matched}" />): zaburzenie
            wchodzące tym samym kanałem co sterowanie. Klasyczny przykład:
            nieznane tarcie, zewnętrzna siła pchająca masę. SMC ma na to
            formalną gwarancję — jeśli <M tex="\eta > |d|" />, układ
            wraca do <M tex="s = 0" />. PID z I-term też kompensuje, ale
            wolniej. LQR bez I — ma trwały błąd.
          </li>
          <li>
            <strong>Unmatched</strong> (<M tex="d_{state}" />): zaburzenie
            wpływające bezpośrednio na stan, omijając kanał sterowania.
            Klasyczny przykład: szok aerodynamiczny na inną oś niż
            sterowana. <em>Żaden</em> kontroler nie ma na to formalnej
            gwarancji w kanonicznych formulacjach SMC; potrzebne są
            rozszerzenia (back-stepping, robust SMC).
          </li>
          <li>
            <strong>Measurement</strong> (<M tex="d_{meas}" />): bias w
            sensorze. Kontroler myśli, że pozycja jest przesunięta o{" "}
            <M tex="d_{meas}" />, więc steruje by przesunąć rzeczywistą
            pozycję w odwrotną stronę. Wszystkie 3 kontrolery dostają tę
            samą porażkę: y rzeczywiste odsuwa się od r o{" "}
            <M tex="d_{meas}" />, bo z perspektywy kontrolera „jest na
            celu". Filtr Kalmana / observer redukuje to o ile bias jest
            dynamiczny; trwały bias wymaga estymatora biasów.
          </li>
        </ul>
      </div>
    </div>
  );
}
