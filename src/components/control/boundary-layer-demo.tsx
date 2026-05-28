"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makeSMC } from "@/lib/controllers/smc";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT_PLANT = 0.0005;
const DT_CTRL = 0.005; // dyskretny kontroler — chattering widoczny
const REF = 1.0;
const LAMBDA = 3;
const ETA = 6;

type Sample = { t: number; e: number; u: number; s: number };

function disturbance(t: number) {
  return 0.5 * Math.sin(8 * t);
}

function simulate(boundaryLayer: number) {
  const f = msdRhs(MSD_DEFAULTS);
  const ctrl = makeSMC(MSD_DEFAULTS, {
    lambda: LAMBDA,
    eta: ETA,
    boundaryLayer,
  });
  let state = [0, 0];
  let t = 0;
  let lastCtrl = -Infinity;
  let u = 0;
  let s = 0;
  const samples: Sample[] = [{ t: 0, e: REF, u: 0, s: REF * LAMBDA }];
  const N = Math.ceil(T_MAX / DT_PLANT);
  for (let i = 0; i < N; i++) {
    if (t - lastCtrl >= DT_CTRL - 1e-9) {
      const result = ctrl.step(REF, state[0], state[1]);
      u = result.u;
      s = result.s;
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

const PRESETS = [
  { phi: 0, label: "Φ = 0 (sgn)", color: "var(--c-error)" },
  { phi: 0.05, label: "Φ = 0.05", color: "var(--c-control)" },
  { phi: 0.2, label: "Φ = 0.20", color: "var(--c-disturb)" },
  { phi: 0.6, label: "Φ = 0.60", color: "var(--c-measure)" },
];

export function BoundaryLayerDemo() {
  const sims = useMemo(
    () => PRESETS.map((p) => ({ p, samples: simulate(p.phi) })),
    [],
  );

  // Metryki w fazie sliding (ostatnia sekunda symulacji)
  const stats = sims.map(({ p, samples }) => {
    const tail = samples.filter((s) => s.t > T_MAX - 1);
    const meanE = tail.reduce((a, s) => a + s.e, 0) / Math.max(1, tail.length);
    const stdU = (() => {
      const us = tail.map((s) => s.u);
      const mu = us.reduce((a, x) => a + x, 0) / Math.max(1, us.length);
      const v = us.reduce((a, x) => a + (x - mu) ** 2, 0) / Math.max(1, us.length);
      return Math.sqrt(v);
    })();
    return { p, meanE, stdU };
  });

  return (
    <div className="space-y-4">
      <TimeSeriesChart
        series={sims.map(({ p, samples }) => ({
          label: p.label,
          color: p.color,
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
        height={200}
      />
      <TimeSeriesChart
        series={sims.map(({ p, samples }) => ({
          label: `u — ${p.label}`,
          color: p.color,
          data: samples.map((s) => ({ t: s.t, y: s.u })),
        }))}
        xRange={[T_MAX - 1.5, T_MAX]}
        yRange={[-12, 12]}
        xLabel="t [s] (zoom — ostatnie 1.5 s)"
        yLabel="u"
        height={200}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(({ p, meanE, stdU }) => (
          <div
            key={p.label}
            className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2.5"
          >
            <div
              className="text-[10px] font-mono uppercase tracking-wider mb-1"
              style={{ color: p.color }}
            >
              {p.label}
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 text-xs font-mono">
              <span className="text-[var(--muted)]">|e_ss|</span>
              <span className="text-right">{Math.abs(meanE).toFixed(4)}</span>
              <span className="text-[var(--muted)]">σ(u)</span>
              <span className="text-right">{stdU.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Boundary layer</strong> zastępuje{" "}
          <M tex="\mathrm{sgn}(s)" /> funkcją saturacji wewnątrz pasa{" "}
          <M tex="|s| < \Phi" />:
        </p>
        <MathBlock tex="\mathrm{sat}(s/\Phi) = \begin{cases} \mathrm{sgn}(s) & |s| \ge \Phi \\ s/\Phi & |s| < \Phi \end{cases}" />
        <p>
          Wewnątrz pasma sterowanie jest <em>liniową</em> funkcją{" "}
          <M tex="s" /> — bez przełączania, bez chatteringu. Ale układ nie
          wraca już do <M tex="s = 0" /> dokładnie; zatrzymuje się w pasie{" "}
          <M tex="|s| < \Phi" />, co oznacza błąd ustalony{" "}
          <M tex="|e_{ss}| \approx \Phi/\lambda" />. Tabelka powyżej pokazuje
          wprost: dla <M tex="\Phi = 0" /> chattering jest gigantyczny (
          σ(u) duże), a błąd zerowy. Dla <M tex="\Phi = 0.6" /> sterowanie
          gładkie (σ(u) małe), ale <M tex="|e_{ss}| \sim 0.2" />.
        </p>
        <p>
          To kompromis bez wyjścia — większa precyzja wymaga ostrzejszego
          przełączania. Boundary layer jest <em>najprostszą</em> i
          najczęstszą poprawką w przemyśle, ale gdy potrzebna i precyzja, i
          gładkie u — trzeba zmienić algorytm (super-twisting, terminal).
        </p>
      </div>
    </div>
  );
}
