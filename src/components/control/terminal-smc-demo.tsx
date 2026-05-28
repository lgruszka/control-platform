"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makeSMC } from "@/lib/controllers/smc";
import { makeTerminalSMC } from "@/lib/controllers/smc-variants";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT_PLANT = 0.0005;
const DT_CTRL = 0.005;
const REF = 1.0;
const LAMBDA = 3;
const ETA = 6;

type Sample = { t: number; e: number; absE: number };

function disturbance(t: number) {
  return 0.3 * Math.sin(6 * t);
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
  const samples: Sample[] = [{ t: 0, e: REF, absE: REF }];
  const N = Math.ceil(T_MAX / DT_PLANT);
  for (let i = 0; i < N; i++) {
    if (t - lastCtrl >= DT_CTRL - 1e-9) {
      u = controller.step(REF, state[0], state[1], DT_CTRL).u;
      lastCtrl = t;
    }
    state = rk4Step(f, state, u + disturbance(t), t, DT_PLANT);
    t += DT_PLANT;
    if (i % 8 === 0) {
      const e = REF - state[0];
      samples.push({ t: r2(t), e: r2(e), absE: r2(Math.max(1e-6, Math.abs(e))) });
    }
  }
  return samples;
}

export function TerminalSMCDemo() {
  const [alpha, setAlpha] = useState(0.6);

  const sims = useMemo(() => {
    const linear = makeSMC(MSD_DEFAULTS, { lambda: LAMBDA, eta: ETA });
    const linearAdapter = {
      step: (r: number, x: number, xd: number, _dt: number) => linear.step(r, x, xd),
      reset: () => {},
    };
    const terminal = makeTerminalSMC(MSD_DEFAULTS, {
      lambda: LAMBDA,
      alpha,
      eta: ETA,
    });
    return [
      {
        label: "linear sliding (s = ė + λe)",
        color: "var(--c-error)",
        samples: simulate(linearAdapter),
      },
      {
        label: `terminal (s = ė + λ|e|^${alpha}·sgn(e))`,
        color: "var(--c-measure)",
        samples: simulate(terminal),
      },
    ];
  }, [alpha]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <ParameterSliders
            title="terminal SMC"
            params={[
              {
                name: "alpha",
                label: "α (wykładnik)",
                min: 0.3,
                max: 0.95,
                step: 0.05,
                value: alpha,
                onChange: setAlpha,
                precision: 2,
              },
            ]}
            onReset={() => setAlpha(0.6)}
          />
          <div className="mt-3 rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            Linear SMC zbiega do e=0{" "}
            <em>asymptotycznie</em>: e(t) ∝ exp(−λt), nigdy ostro do 0.
            Terminal SMC z α &lt; 1 zbiega <em>w czasie skończonym</em>:
            t_conv = |e₀|^(1−α) / (λ(1−α)). Dla α = 0.6, λ = 3: t_conv ≈
            0.83 s od start.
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
            yRange={[-0.1, 1.05]}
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
            series={sims.map(({ label, color, samples }) => ({
              label: `log|e| — ${label}`,
              color,
              data: samples.map((s) => ({
                t: s.t,
                y: Math.log10(Math.max(1e-6, s.absE)),
              })),
            }))}
            xRange={[0, T_MAX]}
            yRange={[-6, 0.5]}
            xLabel="t [s]"
            yLabel="log₁₀ |e|"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Terminal sliding mode</strong> używa krzywej powierzchni:
        </p>
        <MathBlock tex="s = \dot e + \lambda\,|e|^\alpha\,\mathrm{sgn}(e), \qquad 0 < \alpha < 1." />
        <p>
          Na <M tex="s = 0" />: <M tex="\dot e = -\lambda\,|e|^\alpha\mathrm{sgn}(e)" />.
          Rozwiązanie tego ODE w czasie:
        </p>
        <MathBlock tex="|e(t)|^{1-\alpha} = |e_0|^{1-\alpha} - \lambda(1-\alpha)\,t \;\Rightarrow\; e \to 0 \;\text{w czasie}\; t_c = \frac{|e_0|^{1-\alpha}}{\lambda(1-\alpha)}." />
        <p>
          Wykładnik <M tex="\alpha < 1" /> daje przyspieszenie zbieżności w
          okolicy zera — pochodna rośnie, gdy <M tex="|e|" /> spada (paradoksalnie).
          Dla <M tex="\alpha \to 1" /> odzyskujemy dynamikę liniową
          (asymptotyczna). Dla <M tex="\alpha \to 0" /> dostajemy bang-bang
          na samym e — chattering powraca.
        </p>
        <p>
          <strong>Singularity i NTSMC</strong>. Pochodna{" "}
          <M tex="\dot s" /> zawiera czynnik <M tex="\alpha\lambda|e|^{\alpha-1}" />,
          który dla <M tex="\alpha < 1" /> rozbiega się przy <M tex="e \to 0" />.
          To prowadzi do singularity w kontrolerze. Tutaj regularyzujemy{" "}
          <M tex="|e| \ge \epsilon = 10^{-2}" /> dla numerycznej stabilności;
          formalnie poprawne rozwiązanie to{" "}
          <em>Nonsingular Terminal SMC</em> (NTSMC) — używa{" "}
          <M tex="s = e + \lambda\,|\dot e|^\beta\mathrm{sgn}(\dot e)" />, gdzie{" "}
          <M tex="\beta > 1" />. Pomijamy szczegóły — pełna implementacja w
          literaturze (Feng, Yu, Man 2002).
        </p>
        <p>
          <strong>Wykres dolny (log|e|)</strong> pokazuje wprost różnicę:
          linear sliding to linia prosta na log scale (wykładniczy zanik),
          terminal sliding gwałtownie schodzi w dół po fazie reaching, sięgając
          floor numeryczny (~10⁻⁵ przez quantization plant) szybciej.
        </p>
      </div>
    </div>
  );
}
