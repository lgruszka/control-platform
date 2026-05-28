"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID, type AntiWindup } from "@/lib/controllers/pid";
import { r2 } from "@/lib/utils";
import { Math as M, MathBlock } from "@/components/ui/math";

const T_MAX = 12;
const DT = 0.005;
const REF = 1.0;
const U_MAX = 1.5;
const U_MIN = -1.5;
const T_DISTURB = 5.0;
const D_AMPLITUDE = 1.5;

type Sample = {
  t: number;
  y: number;
  u: number;
  iTerm: number;
  saturated: boolean;
};

function simulate(Kp: number, Ki: number, Kd: number, mode: AntiWindup) {
  const f = msdRhs(MSD_DEFAULTS);
  const ctrl = makePID({
    Kp,
    Ki,
    Kd,
    uMin: U_MIN,
    uMax: U_MAX,
    antiWindup: mode,
  });
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [
    { t: 0, y: 0, u: 0, iTerm: 0, saturated: false },
  ];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const r = REF;
    const result = ctrl.step(r, state[0], DT);
    const d = t >= T_DISTURB ? -D_AMPLITUDE : 0;
    state = rk4Step(f, state, result.u + d, t, DT);
    t += DT;
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        y: r2(state[0]),
        u: r2(result.u),
        iTerm: r2(result.iTerm),
        saturated: result.saturated,
      });
    }
  }
  return samples;
}

const VARIANTS: { mode: AntiWindup; label: string; color: string }[] = [
  { mode: "none", label: "bez AW", color: "var(--c-error)" },
  { mode: "clamp", label: "AW: clamping", color: "var(--c-control)" },
  { mode: "back-calc", label: "AW: back-calc", color: "var(--c-measure)" },
];

export function AntiWindupDemo() {
  const [Kp, setKp] = useState(6);
  const [Ki, setKi] = useState(8);
  const [Kd, setKd] = useState(2);

  const sims = useMemo(
    () =>
      VARIANTS.map((v) => ({
        v,
        samples: simulate(Kp, Ki, Kd, v.mode),
      })),
    [Kp, Ki, Kd],
  );

  const ySeries = sims.map(({ v, samples }) => ({
    label: v.label,
    color: v.color,
    data: samples.map((s) => ({ t: s.t, y: s.y })),
  }));
  const uSeries = sims.map(({ v, samples }) => ({
    label: `u — ${v.label}`,
    color: v.color,
    data: samples.map((s) => ({ t: s.t, y: s.u })),
  }));
  const iSeries = sims.map(({ v, samples }) => ({
    label: `K_i·∫e — ${v.label}`,
    color: v.color,
    data: samples.map((s) => ({ t: s.t, y: s.iTerm })),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="wzmocnienia regulatora"
            params={[
              {
                name: "Kp",
                label: "K_p",
                min: 1,
                max: 20,
                step: 0.5,
                value: Kp,
                onChange: setKp,
                precision: 1,
              },
              {
                name: "Ki",
                label: "K_i",
                min: 0.5,
                max: 20,
                step: 0.5,
                value: Ki,
                onChange: setKi,
                precision: 1,
              },
              {
                name: "Kd",
                label: "K_d",
                min: 0,
                max: 5,
                step: 0.1,
                value: Kd,
                onChange: setKd,
                precision: 1,
              },
            ]}
            onReset={() => {
              setKp(6);
              setKi(8);
              setKd(2);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] mb-1">
              scenariusz
            </div>
            <p>
              MSD (m=1, c=2, k=4), saturacja u ∈ [{U_MIN}, {U_MAX}],
              skok r=1 w t=0, zaburzenie d=−{D_AMPLITUDE} w t={T_DISTURB} s.
              Trzy regulatory na tych samych wzmocnieniach, różniące się
              tylko strategią obsługi saturacji.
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
              ...ySeries,
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.6, 2.0]}
            xLabel="t [s]"
            yLabel="y"
            annotations={[
              {
                type: "vline",
                x: T_DISTURB,
                label: "d",
                color: "var(--c-disturb)",
              },
            ]}
            height={210}
          />
          <TimeSeriesChart
            series={uSeries}
            xRange={[0, T_MAX]}
            yRange={[U_MIN - 0.5, U_MAX + 0.5]}
            xLabel="t [s]"
            yLabel="u"
            annotations={[
              {
                type: "hline",
                y: U_MAX,
                label: `u_max = ${U_MAX}`,
                color: "var(--c-disturb)",
              },
              {
                type: "hline",
                y: U_MIN,
                label: `u_min = ${U_MIN}`,
                color: "var(--c-disturb)",
              },
            ]}
            height={170}
          />
          <TimeSeriesChart
            series={iSeries}
            xRange={[0, T_MAX]}
            yRange={[-3, 8]}
            xLabel="t [s]"
            yLabel="człon I"
            height={150}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Wind-up</strong> (rozbieganie integratora) pojawia się, gdy{" "}
          <M tex="u" /> wpada w saturację, ale błąd <M tex="e" /> nadal jest
          niezerowy — integrator akumuluje, mimo że dodatkowy wkład{" "}
          <M tex="K_i \int e" /> nie ma wpływu na sterowanie. Kiedy saturacja
          ustaje, regulator musi „odkręcić" zgromadzony zapas — to{" "}
          <em>długi</em> ogon w odpowiedzi.
        </p>
        <p>
          <strong>Clamping</strong> (warunkowa integracja): gdy{" "}
          <M tex="u" /> jest na granicy i błąd pcha sterowanie głębiej w
          saturację, integrator po prostu zatrzymuje się — nie przyrasta i
          nie maleje. Prosta i niezawodna technika; standard w PLC.
        </p>
        <p>
          <strong>Back-calculation</strong>: integrator dostaje aktywną
          korektę proporcjonalną do różnicy <M tex="(u - u_{raw})" /> (nasza
          „dziura"):
        </p>
        <MathBlock tex="\dot I = e + K_{bc}\,(u_{sat} - u_{raw})" />
        <p>
          Domyślnie <M tex="K_{bc} = 1/K_p" />. Daje gładsze przejścia w obie
          strony saturacji niż clamping, kosztem dodatkowego parametru do
          dostrojenia. Spójrz na panel <em>członu I</em> — bez AW całka
          osiąga ekstremalne wartości po impulsie zaburzenia, podczas gdy z
          AW pozostaje w sensownym przedziale i odbicie <em>y</em> do
          referencji jest szybsze.
        </p>
      </div>
    </div>
  );
}
