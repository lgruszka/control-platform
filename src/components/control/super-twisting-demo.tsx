"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makeSMC } from "@/lib/controllers/smc";
import { makeSuperTwisting } from "@/lib/controllers/smc-variants";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT_PLANT = 0.0005;
const DT_CTRL = 0.005;
const REF = 1.0;
const LAMBDA = 3;

type Sample = { t: number; e: number; u: number; s: number };

function disturbance(t: number) {
  return 0.5 * Math.sin(8 * t);
}

function simulate(
  controller: { step: (r: number, x: number, xdot: number, dt: number) => { u: number; s: number }; reset: () => void },
) {
  controller.reset();
  const f = msdRhs(MSD_DEFAULTS);
  let state = [0, 0];
  let t = 0;
  let lastCtrl = -Infinity;
  let u = 0;
  let s = 0;
  const samples: Sample[] = [{ t: 0, e: REF, u: 0, s: REF * LAMBDA }];
  const N = Math.ceil(T_MAX / DT_PLANT);
  for (let i = 0; i < N; i++) {
    if (t - lastCtrl >= DT_CTRL - 1e-9) {
      const r = controller.step(REF, state[0], state[1], DT_CTRL);
      u = r.u;
      s = r.s;
      lastCtrl = t;
    }
    state = rk4Step(f, state, u + disturbance(t), t, DT_PLANT);
    t += DT_PLANT;
    if (i % 8 === 0) {
      samples.push({
        t: r2(t),
        e: r2(REF - state[0]),
        u: r2(u),
        s: r2(s),
      });
    }
  }
  return samples;
}

export function SuperTwistingDemo() {
  const [k1, setK1] = useState(4);
  const [k2, setK2] = useState(8);

  const sims = useMemo(() => {
    const classical = makeSMC(MSD_DEFAULTS, { lambda: LAMBDA, eta: 6 });
    // Adapter: classical SMC.step nie używa dt, pakujemy w zgodny interfejs
    const classicalAdapter = {
      step: (r: number, x: number, xd: number, _dt: number) => classical.step(r, x, xd),
      reset: () => {},
    };
    const st = makeSuperTwisting(MSD_DEFAULTS, { lambda: LAMBDA, k1, k2 });
    return [
      { label: "SMC klasyczne (η=6, sgn)", color: "var(--c-error)", samples: simulate(classicalAdapter) },
      { label: "Super-twisting", color: "var(--c-measure)", samples: simulate(st) },
    ];
  }, [k1, k2]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <ParameterSliders
            title="parametry super-twisting"
            params={[
              {
                name: "k1",
                label: "k₁ (∝ √|s|·sgn(s))",
                min: 1,
                max: 12,
                step: 0.5,
                value: k1,
                onChange: setK1,
                precision: 1,
              },
              {
                name: "k2",
                label: "k₂ (integrator)",
                min: 1,
                max: 20,
                step: 0.5,
                value: k2,
                onChange: setK2,
                precision: 1,
              },
            ]}
            onReset={() => {
              setK1(4);
              setK2(8);
            }}
          />
          <div className="mt-3 rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            Plant: MSD z modułu 1, zaburzenie d(t) = 0.5·sin(8t), kontroler
            dyskretny T_s = {(DT_CTRL * 1000).toFixed(0)} ms. Dolny wykres
            pokazuje fazę sliding (zoom). Klasyczny SMC gwałtownie przełącza
            się o amplitudę 2η; ST integruje sgn, więc u staje się gładkie
            kosztem dłuższej fazy reaching.
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={sims.map(({ label, color, samples }) => ({
              label,
              color,
              data: samples.map((s) => ({ t: s.t, y: s.e })),
            }))}
            xRange={[0, T_MAX]}
            yRange={[-0.2, 1.2]}
            xLabel="t [s]"
            yLabel="e (uchyb)"
            annotations={[
              {
                type: "hline",
                y: 0,
                color: "var(--c-reference)",
                dashed: false,
              },
            ]}
            height={180}
          />
          <TimeSeriesChart
            series={sims.map(({ label, color, samples }) => ({
              label: `u — ${label}`,
              color,
              data: samples.map((s) => ({ t: s.t, y: s.u })),
            }))}
            xRange={[T_MAX - 1.5, T_MAX]}
            yRange={[-12, 12]}
            xLabel="t [s] (zoom — sliding phase)"
            yLabel="u"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Super-twisting algorithm</strong> (Levant 1993) — drugiego
          rzędu sliding mode. Definicja:
        </p>
        <MathBlock tex="u = u_{eq} - k_1 \sqrt{|s|}\,\mathrm{sgn}(s) + v, \qquad \dot v = -k_2\,\mathrm{sgn}(s)." />
        <p>
          Kluczowa różnica względem klasycznego SMC: <M tex="\mathrm{sgn}(s)" />{" "}
          występuje teraz <em>tylko</em> wewnątrz integratora <M tex="v" />,
          a nie bezpośrednio w <M tex="u" />. Sygnał sterowania{" "}
          <M tex="u(t)" /> jest <strong>ciągły</strong> — bo całkowanie sgn
          daje funkcję trójkątną, nie skokową. Mimo to w czasie skończonym{" "}
          <M tex="s \to 0" /> i <M tex="\dot s \to 0" /> (drugiego rzędu —
          stąd nazwa).
        </p>
        <p>
          <strong>Warunek stabilności</strong>: dla zaburzeń ograniczonych{" "}
          <M tex="|d| \le D" /> wystarczy{" "}
          <M tex="k_1, k_2 > c_1\,D" /> dla pewnych stałych zależnych od
          struktury planta. W praktyce dobiera się <M tex="k_1 \approx 1.5\sqrt{D}" />,{" "}
          <M tex="k_2 \approx 1.1\,D" /> jako punkt startowy.
        </p>
        <p>
          <strong>Cena</strong> ST względem klasycznego SMC: dłuższa faza
          reaching (algorytm pierwiastkowy zamiast liniowego). Dla zastosowań,
          gdzie zaburzenie zmienia się powoli, ST jest niemal zawsze lepszym
          wyborem; dla bardzo szybkich zaburzeń klasyczny SMC z boundary
          layer może być prostszy.
        </p>
      </div>
    </div>
  );
}
