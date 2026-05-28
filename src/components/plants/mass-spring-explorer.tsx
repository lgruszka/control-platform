"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { Math as M } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 8;
const DT = 0.005;
const U_STEP = 1.0;

function simulate(m: number, c: number, k: number) {
  const f = msdRhs({ m, c, k });
  let x = 0,
    xdot = 0,
    t = 0;
  const samples: { t: number; x: number }[] = [{ t: 0, x: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const next = rk4Step(f, [x, xdot], U_STEP, t, DT);
    x = next[0];
    xdot = next[1];
    t += DT;
    if (i % 4 === 0) samples.push({ t: r2(t), x: r2(x) });
  }
  return samples;
}

export function MassSpringExplorer() {
  const [m, setM] = useState(MSD_DEFAULTS.m);
  const [c, setC] = useState(MSD_DEFAULTS.c);
  const [k, setK] = useState(MSD_DEFAULTS.k);

  const samples = useMemo(() => simulate(m, c, k), [m, c, k]);

  // Wskaźniki teorii liniowej
  const wn = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(m * k));
  const xss = U_STEP / k;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry plant"
            params={[
              {
                name: "m",
                label: "m (masa)",
                unit: "kg",
                min: 0.2,
                max: 5,
                step: 0.1,
                value: m,
                onChange: setM,
                precision: 2,
              },
              {
                name: "c",
                label: "c (tłumienie)",
                unit: "Ns/m",
                min: 0.1,
                max: 10,
                step: 0.1,
                value: c,
                onChange: setC,
                precision: 2,
              },
              {
                name: "k",
                label: "k (sztywność)",
                unit: "N/m",
                min: 1,
                max: 50,
                step: 0.5,
                value: k,
                onChange: setK,
                precision: 1,
              },
            ]}
            onReset={() => {
              setM(MSD_DEFAULTS.m);
              setC(MSD_DEFAULTS.c);
              setK(MSD_DEFAULTS.k);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              charakterystyka
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">ω_n = √(k/m)</span>
              <span className="text-right">{wn.toFixed(3)} rad/s</span>
              <span className="text-[var(--muted)]">ζ = c/(2√(mk))</span>
              <span className="text-right">{zeta.toFixed(3)}</span>
              <span className="text-[var(--muted)]">x_ss = u/k</span>
              <span className="text-right">{xss.toFixed(3)} m</span>
            </div>
            <div className="text-[var(--muted)] text-[11px] leading-snug pt-1">
              {zeta < 1
                ? "niedotłumiony — odpowiedź oscylująca"
                : zeta > 1
                  ? "nadtłumiony — bez oscylacji"
                  : "krytyczne tłumienie"}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "u (skok jednostkowy)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: U_STEP })),
                dashed: true,
              },
              {
                label: "x (odpowiedź)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.3, Math.max(1.5, xss * 2)]}
            xLabel="t [s]"
            yLabel="x [m] · u [N]"
            annotations={[
              {
                type: "hline",
                y: xss,
                label: `x_ss = ${xss.toFixed(2)}`,
                color: "var(--c-reference)",
              },
            ]}
            height={280}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm">
        <strong>Transmitancja</strong> (od siły <M tex="u" /> do pozycji{" "}
        <M tex="x" />
        ):
        <div className="mt-2 ml-4 font-mono text-[var(--foreground)]">
          G(s) = 1 / (m·s² + c·s + k) ={" "}
          <span className="text-[var(--accent)]">
            1 / ({m.toFixed(2)}·s² + {c.toFixed(2)}·s + {k.toFixed(1)})
          </span>
        </div>
        <p className="mt-2 text-[var(--muted)] leading-relaxed">
          Zmieniając <M tex="m" />, <M tex="c" />, <M tex="k" /> obserwuj{" "}
          ω_n (częstość naturalna) i ζ (tłumienie). Skokowo zwiększ{" "}
          <M tex="m" /> i widać, że ω_n maleje (powolniejszy układ),
          jednocześnie ζ maleje (bardziej oscylacyjny). Pojedynczy parametr
          steruje dwoma metrykami — to typowe dla układów drugiego rzędu.
        </p>
      </div>
    </div>
  );
}
