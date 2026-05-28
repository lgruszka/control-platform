"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makeSMC } from "@/lib/controllers/smc";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 3;
const REF = 1.0;
const ETA = 8;
const LAMBDA = 2;

type Sample = { t: number; x: number; u: number; s: number };

/**
 * Symulacja z dyskretnym kontrolerem. Plant całkowany RK4 w fine'ach
 * (DT_PLANT), kontroler odświeżany co Ts (DT_CTRL).
 */
function simulate(dtCtrl: number) {
  const dtPlant = Math.min(0.0005, dtCtrl / 4);
  const f = msdRhs(MSD_DEFAULTS);
  const ctrl = makeSMC(MSD_DEFAULTS, { lambda: LAMBDA, eta: ETA });
  let state = [0, 0];
  let t = 0;
  let lastCtrlT = -Infinity;
  let u = 0;
  let s = 0;
  const samples: Sample[] = [{ t: 0, x: 0, u: 0, s: 0 }];
  const N = Math.ceil(T_MAX / dtPlant);
  for (let i = 0; i < N; i++) {
    if (t - lastCtrlT >= dtCtrl - 1e-9) {
      const result = ctrl.step(REF, state[0], state[1]);
      u = result.u;
      s = result.s;
      lastCtrlT = t;
    }
    state = rk4Step(f, state, u, t, dtPlant);
    t += dtPlant;
    if (i % Math.max(1, Math.floor(0.005 / dtPlant)) === 0) {
      samples.push({ t: r2(t), x: r2(state[0]), u: r2(u), s: r2(s) });
    }
  }
  return samples;
}

const PRESETS = [
  { dt: 0.001, label: "1 ms (≈ ciągły)", color: "var(--c-measure)" },
  { dt: 0.01, label: "10 ms", color: "var(--c-control)" },
  { dt: 0.05, label: "50 ms", color: "var(--c-disturb)" },
  { dt: 0.1, label: "100 ms", color: "var(--c-error)" },
];

export function ChatteringDiscretization() {
  const [zoomTab, setZoomTab] = useState<"full" | "zoom">("zoom");

  const sims = useMemo(
    () => PRESETS.map((p) => ({ p, samples: simulate(p.dt) })),
    [],
  );

  // Dla zoom-in: pokazuj wąski przedział czasu, gdy układ jest na manifoldzie
  // (po reaching phase). Wybieramy okno [1.5, 2.0] s.
  const range: [number, number] =
    zoomTab === "zoom" ? [1.5, 2.0] : [0, T_MAX];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
          widok:
        </span>
        {(["full", "zoom"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setZoomTab(m)}
            className={`text-xs px-3 py-1 rounded font-mono transition-colors ${
              zoomTab === m
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {m === "full" ? "pełna trajektoria" : "zoom — sliding phase"}
          </button>
        ))}
      </div>

      <TimeSeriesChart
        series={sims.map(({ p, samples }) => ({
          label: `T_s = ${p.label}`,
          color: p.color,
          data: samples.map((s) => ({ t: s.t, y: s.x })),
        }))}
        xRange={range}
        yRange={zoomTab === "zoom" ? [0.96, 1.04] : [-0.05, 1.4]}
        xLabel="t [s]"
        yLabel="x (pozycja)"
        annotations={[
          {
            type: "hline",
            y: REF,
            label: "r = 1",
            color: "var(--c-reference)",
          },
        ]}
        height={200}
      />
      <TimeSeriesChart
        series={sims.map(({ p, samples }) => ({
          label: `u — T_s = ${p.label}`,
          color: p.color,
          data: samples.map((s) => ({ t: s.t, y: s.u })),
        }))}
        xRange={range}
        yRange={[-12, 12]}
        xLabel="t [s]"
        yLabel="u (sterowanie)"
        height={200}
      />
      <TimeSeriesChart
        series={sims.map(({ p, samples }) => ({
          label: `s — T_s = ${p.label}`,
          color: p.color,
          data: samples.map((s) => ({ t: s.t, y: s.s })),
        }))}
        xRange={range}
        yRange={zoomTab === "zoom" ? [-0.5, 0.5] : [-2, 4]}
        xLabel="t [s]"
        yLabel="s (zmienna ślizgowa)"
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

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Chattering</strong> to nieuchronna konsekwencja{" "}
          <M tex="\mathrm{sgn}(s)" />: w idealnej teorii ciągłej, gdy{" "}
          <M tex="s" /> ślizga się po manifoldzie, sterowanie przełącza się{" "}
          <em>nieskończenie szybko</em> z <M tex="+\eta" /> na <M tex="-\eta" />,
          żeby utrzymać <M tex="s = 0" />. W rzeczywistości:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)] space-y-1">
          <li>
            kontroler jest <strong>cyfrowy</strong> — przełącza się tylko co{" "}
            <M tex="T_s" /> (okres próbkowania)
          </li>
          <li>
            aktuator ma <strong>skończone pasmo</strong> — nie może natychmiast
            zmienić siły z <M tex="+8" /> na <M tex="-8" /> N
          </li>
          <li>
            pomiar ma <strong>opóźnienie i szum</strong>
          </li>
        </ul>
        <p>
          Konsekwencja: <M tex="s" /> oscyluje w pasie wokół zera o szerokości
          proporcjonalnej do <M tex="T_s" />. Sterowanie <M tex="u(t)" />{" "}
          przełącza się prostokątnie z amplitudą <M tex="2\eta" /> — z punktu
          widzenia silnika to katastrofalna jakość mocowania, dla zaworu —
          szybkie zużycie. Zoom-in pokazuje wprost: dla{" "}
          <M tex="T_s = 100" /> ms widać wyraźne oscylacje pozycji rzędu kilku
          procent referencji.
        </p>
        <MathBlock tex="\Delta s_{chatter} \sim \frac{\eta}{m}\,T_s, \qquad \Delta x_{chatter} \sim \frac{\eta}{m\,\lambda}\,T_s." />
        <p>
          Skala chatteringu jest <strong>liniowa</strong> w <M tex="T_s" /> i w{" "}
          <M tex="\eta" />. Stąd dwa typowe ataki na problem: szybsze
          próbkowanie (drogie sprzętowo), albo zmiana algorytmu (boundary
          layer, super-twisting — następny moduł).
        </p>
      </div>
    </div>
  );
}
