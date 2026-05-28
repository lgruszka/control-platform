"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import {
  DCMOTOR_DEFAULTS,
  dcMotorRhs,
  dcMotorSteadyOmega,
} from "@/lib/plants/dc-motor";
import { rk4Step } from "@/lib/numerics/rk4";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 2;
const DT = 0.0005; // mały dt — dynamika elektryczna szybsza niż mechaniczna
const V_STEP = 10;

type Sample = { t: number; omega: number; ia: number };

function simulate(R: number, L: number, J: number, b: number, V: number) {
  const f = dcMotorRhs({ ...DCMOTOR_DEFAULTS, R, L, J, b });
  let s = [0, 0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, omega: 0, ia: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    s = rk4Step(f, s, V, t, DT);
    t += DT;
    if (i % 20 === 0) {
      samples.push({ t: r2(t), omega: r2(s[1]), ia: r2(s[2]) });
    }
  }
  return samples;
}

export function DCMotorExplorer() {
  const [R, setR] = useState(DCMOTOR_DEFAULTS.R);
  const [L, setL] = useState(DCMOTOR_DEFAULTS.L);
  const [J, setJ] = useState(DCMOTOR_DEFAULTS.J);
  const [b, setB] = useState(DCMOTOR_DEFAULTS.b);

  const samples = useMemo(
    () => simulate(R, L, J, b, V_STEP),
    [R, L, J, b],
  );

  const params = { ...DCMOTOR_DEFAULTS, R, L, J, b };
  const omegaSS = dcMotorSteadyOmega(params, V_STEP);
  const tau_e = L / R;
  const tau_m = (J * R) / (params.Kt * params.Ke + b * R);
  const iaSS = (V_STEP - params.Ke * omegaSS) / R;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry silnika"
            params={[
              {
                name: "R",
                label: "R (rezystancja)",
                unit: "Ω",
                min: 0.1,
                max: 5,
                step: 0.1,
                value: R,
                onChange: setR,
                precision: 2,
              },
              {
                name: "L",
                label: "L (indukcyjność)",
                unit: "H",
                min: 0.01,
                max: 1.5,
                step: 0.01,
                value: L,
                onChange: setL,
                precision: 2,
              },
              {
                name: "J",
                label: "J (bezwładność)",
                unit: "kg·m²",
                min: 0.001,
                max: 0.05,
                step: 0.001,
                value: J,
                onChange: setJ,
                precision: 3,
              },
              {
                name: "b",
                label: "b (tłumienie)",
                unit: "Nms",
                min: 0.01,
                max: 0.5,
                step: 0.01,
                value: b,
                onChange: setB,
                precision: 2,
              },
            ]}
            onReset={() => {
              setR(DCMOTOR_DEFAULTS.R);
              setL(DCMOTOR_DEFAULTS.L);
              setJ(DCMOTOR_DEFAULTS.J);
              setB(DCMOTOR_DEFAULTS.b);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              odpowiedź ustalona, V = {V_STEP} V
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">ω_ss</span>
              <span className="text-right">{omegaSS.toFixed(3)} rad/s</span>
              <span className="text-[var(--muted)]">i_a,ss</span>
              <span className="text-right">{iaSS.toFixed(3)} A</span>
              <span className="text-[var(--muted)]">τ_e = L/R</span>
              <span className="text-right">{(tau_e * 1000).toFixed(1)} ms</span>
              <span className="text-[var(--muted)]">τ_m</span>
              <span className="text-right">{(tau_m * 1000).toFixed(1)} ms</span>
              <span className="text-[var(--muted)]">τ_m / τ_e</span>
              <span className="text-right">{(tau_m / tau_e).toFixed(2)}</span>
            </div>
            <div className="text-[var(--muted)] text-[11px] leading-snug pt-1">
              {tau_m / tau_e > 5
                ? "τ_m ≫ τ_e → można pominąć indukcyjność (model 1. rzędu)"
                : "skale czasowe blisko siebie — pełny model 2. rzędu"}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: `V (skok ${V_STEP} V)`,
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: V_STEP })),
                dashed: true,
              },
              {
                label: "ω (prędkość)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.omega })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[0, Math.max(2, omegaSS * 1.4)]}
            xLabel="t [s]"
            yLabel="ω [rad/s]"
            annotations={[
              {
                type: "hline",
                y: omegaSS,
                label: `ω_ss = ${omegaSS.toFixed(2)}`,
                color: "var(--c-reference)",
              },
            ]}
            height={180}
          />
          <TimeSeriesChart
            series={[
              {
                label: "i_a (prąd twornika)",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.ia })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[0, Math.max(15, V_STEP / R * 1.1)]}
            xLabel="t [s]"
            yLabel="i_a [A]"
            annotations={[
              {
                type: "hline",
                y: iaSS,
                label: `i_a,ss = ${iaSS.toFixed(2)}`,
                color: "var(--c-reference)",
              },
            ]}
            height={140}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2">
        <p>
          <strong>Równania stanu</strong>:
        </p>
        <MathBlock tex="\dot\theta = \omega, \quad J\dot\omega = K_t i_a - b\omega, \quad L\dot{i_a} = V - R\,i_a - K_e \omega" />
        <p>
          <strong>Transmitancja prędkości od napięcia</strong>:
        </p>
        <MathBlock tex="\frac{\omega(s)}{V(s)} = \frac{K_t}{J L\, s^2 + (RJ + bL)\, s + (Rb + K_t K_e)}" />
        <p className="text-[var(--muted)] leading-relaxed">
          Skala elektryczna <M tex="\tau_e = L/R" /> jest zwykle rzędu
          milisekund, mechaniczna <M tex="\tau_m" /> rzędu setek milisekund.
          Gdy ich stosunek jest duży, indukcyjność można pominąć (typowo dla
          małych silników DC), a układ redukuje się do pierwszego rzędu —
          jednej eksponencjały zbiegającej do <M tex="\omega_{ss}" />. Spróbuj
          obniżyć <M tex="L" /> lub podnieść <M tex="J" />, by zobaczyć ten
          reżim. Zwróć też uwagę na charakterystyczny <em>peak prądu</em>:
          przy starcie <M tex="\omega = 0" />, więc back-EMF{" "}
          <M tex="K_e \omega = 0" />, a prąd ograniczony jest tylko przez{" "}
          <M tex="R" /> — dla małych <M tex="R" /> daje to bardzo wysokie
          chwilowe prądy rozruchu.
        </p>
      </div>
    </div>
  );
}
