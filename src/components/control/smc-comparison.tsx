"use client";

import { useMemo } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makeSMC } from "@/lib/controllers/smc";
import {
  makeSuperTwisting,
  makeTerminalSMC,
} from "@/lib/controllers/smc-variants";
import { Math as M } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT_PLANT = 0.0005;
const DT_CTRL = 0.005;
const REF = 1.0;
const LAMBDA = 3;

type Sample = { t: number; e: number; u: number };

function disturbance(t: number) {
  return 0.5 * Math.sin(8 * t);
}

function simulate(
  controller: { step: (r: number, x: number, xdot: number, dt: number) => { u: number }; reset: () => void },
) {
  controller.reset();
  const f = msdRhs(MSD_DEFAULTS);
  let state = [0, 0];
  let t = 0;
  let lastCtrl = -Infinity;
  let u = 0;
  const samples: Sample[] = [{ t: 0, e: REF, u: 0 }];
  const N = Math.ceil(T_MAX / DT_PLANT);
  for (let i = 0; i < N; i++) {
    if (t - lastCtrl >= DT_CTRL - 1e-9) {
      u = controller.step(REF, state[0], state[1], DT_CTRL).u;
      lastCtrl = t;
    }
    state = rk4Step(f, state, u + disturbance(t), t, DT_PLANT);
    t += DT_PLANT;
    if (i % 8 === 0) {
      samples.push({ t: r2(t), e: r2(REF - state[0]), u: r2(u) });
    }
  }
  return samples;
}

function computeMetrics(samples: Sample[]) {
  // ostatnia sekunda — sliding phase
  const tail = samples.filter((s) => s.t > T_MAX - 1);
  const meanAbsE =
    tail.reduce((a, s) => a + Math.abs(s.e), 0) / Math.max(1, tail.length);
  const us = tail.map((s) => s.u);
  const muU = us.reduce((a, x) => a + x, 0) / Math.max(1, us.length);
  const stdU = Math.sqrt(
    us.reduce((a, x) => a + (x - muU) ** 2, 0) / Math.max(1, us.length),
  );
  // czas wejścia w pasmo |e| < 0.05
  let tSettle: number | null = null;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (Math.abs(samples[i].e) > 0.05) {
      tSettle = i + 1 < samples.length ? samples[i + 1].t : null;
      break;
    }
  }
  return { meanAbsE, stdU, tSettle };
}

export function SMCComparison() {
  const sims = useMemo(() => {
    const classical = makeSMC(MSD_DEFAULTS, { lambda: LAMBDA, eta: 6 });
    const classicalAdapter = {
      step: (r: number, x: number, xd: number, _dt: number) => classical.step(r, x, xd),
      reset: () => {},
    };
    const boundary = makeSMC(MSD_DEFAULTS, {
      lambda: LAMBDA,
      eta: 6,
      boundaryLayer: 0.1,
    });
    const boundaryAdapter = {
      step: (r: number, x: number, xd: number, _dt: number) => boundary.step(r, x, xd),
      reset: () => {},
    };
    const st = makeSuperTwisting(MSD_DEFAULTS, {
      lambda: LAMBDA,
      k1: 4,
      k2: 8,
    });
    const term = makeTerminalSMC(MSD_DEFAULTS, {
      lambda: LAMBDA,
      alpha: 0.6,
      eta: 6,
    });
    return [
      {
        label: "klasyczny SMC (sgn)",
        color: "var(--c-error)",
        samples: simulate(classicalAdapter),
      },
      {
        label: "boundary layer (Φ=0.1)",
        color: "var(--c-control)",
        samples: simulate(boundaryAdapter),
      },
      {
        label: "super-twisting",
        color: "var(--c-measure)",
        samples: simulate(st),
      },
      {
        label: "terminal (α=0.6)",
        color: "var(--c-disturb)",
        samples: simulate(term),
      },
    ];
  }, []);

  const metrics = sims.map((s) => ({
    s,
    m: computeMetrics(s.samples),
  }));

  return (
    <div className="space-y-4">
      <TimeSeriesChart
        series={sims.map(({ label, color, samples }) => ({
          label,
          color,
          data: samples.map((s) => ({ t: s.t, y: s.e })),
        }))}
        xRange={[0, T_MAX]}
        yRange={[-0.1, 1.1]}
        xLabel="t [s]"
        yLabel="e (uchyb)"
        annotations={[
          {
            type: "hline",
            y: 0,
            color: "var(--c-reference)",
            dashed: false,
          },
          {
            type: "hband",
            y: [-0.05, 0.05],
            color: "var(--c-reference)",
          },
        ]}
        height={220}
      />
      <TimeSeriesChart
        series={sims.map(({ label, color, samples }) => ({
          label: `u — ${label}`,
          color,
          data: samples.map((s) => ({ t: s.t, y: s.u })),
        }))}
        xRange={[T_MAX - 1.2, T_MAX]}
        yRange={[-12, 12]}
        xLabel="t [s] (zoom — sliding phase)"
        yLabel="u"
        height={200}
      />

      <div className="overflow-x-auto rounded-lg border border-[var(--panel-border)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[var(--code-bg)] text-left">
              <th className="px-3 py-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)]">wariant</th>
              <th className="px-3 py-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)] text-right">⟨|e|⟩ w sliding</th>
              <th className="px-3 py-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)] text-right">σ(u)</th>
              <th className="px-3 py-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)] text-right">t (|e|&lt;0.05)</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map(({ s, m }) => (
              <tr key={s.label} className="border-t border-[var(--panel-border)]">
                <td className="px-3 py-2">
                  <span className="font-medium" style={{ color: s.color }}>
                    {s.label}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {m.meanAbsE.toFixed(4)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {m.stdU.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {m.tSettle !== null ? `${m.tSettle.toFixed(2)} s` : `> ${T_MAX} s`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm leading-relaxed">
        <strong>Co czytać z tabeli</strong>: <em>⟨|e|⟩</em> mówi o
        precyzji w fazie sliding — im mniej, tym lepiej. <em>σ(u)</em> mówi
        o chatteringu — im mniej, tym łagodniej dla aktuatora. Czas wejścia
        w pasmo <M tex="|e|<0.05" /> mówi o szybkości reaching phase.
        Klasyczny SMC ma najlepszą precyzję ale największy chattering.
        Boundary layer wymienia precyzję na gładkość. Super-twisting daje
        prawie najlepszą precyzję z bardzo niskim σ(u) — najlepszy
        kompromis dla większości zastosowań. Terminal ma szybką zbieżność
        ale wraca do problemu chatteringu (sgn(s) jest tam nadal w u).
      </div>
    </div>
  );
}
