"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT_PLANT = 0.0005;
const REF = 1.0;

/**
 * Porównanie 3 metod dyskretyzacji PID przy danym T_s:
 *   - "ciągły" — Euler bardzo gęsty (referencja)
 *   - Euler forward: I_k+1 = I_k + e_k · T_s,  D_k = (e_k - e_{k-1})/T_s
 *   - Tustin (bilinear): I_k+1 = I_k + (e_k + e_{k-1})/2 · T_s
 *
 * Plant MSD, regulator PID, śledzenie skoku referencji.
 */

type Sample = { t: number; y: number; u: number };

function simulate(
  Ts: number,
  method: "euler" | "tustin" | "continuous",
  Kp: number,
  Ki: number,
  Kd: number,
) {
  const f = msdRhs(MSD_DEFAULTS);
  let state = [0, 0];
  let integ = 0;
  let prevE = 0;
  let initialized = false;
  let u = 0;
  let t = 0;
  let lastCtrl = -Infinity;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0 }];
  const N = Math.ceil(T_MAX / DT_PLANT);
  const updateEvery = method === "continuous" ? DT_PLANT : Ts;
  for (let i = 0; i < N; i++) {
    if (t - lastCtrl >= updateEvery - 1e-9) {
      const e = REF - state[0];
      if (method === "euler") {
        integ += e * updateEvery;
      } else if (method === "tustin") {
        integ += (initialized ? (e + prevE) / 2 : e) * updateEvery;
      } else {
        // continuous (very fine Euler — reference)
        integ += e * updateEvery;
      }
      const dEdt = initialized ? (e - prevE) / updateEvery : 0;
      u = Kp * e + Ki * integ + Kd * dEdt + MSD_DEFAULTS.k * REF;
      prevE = e;
      initialized = true;
      lastCtrl = t;
    }
    state = rk4Step(f, state, u, t, DT_PLANT);
    t += DT_PLANT;
    if (i % 10 === 0) {
      samples.push({ t: r2(t), y: r2(state[0]), u: r2(u) });
    }
  }
  return samples;
}

export function DiscretizationCompare() {
  const [Ts, setTs] = useState(0.05);
  const [Kp] = useState(8);
  const [Ki] = useState(4);
  const [Kd] = useState(2);

  const sims = useMemo(
    () => ({
      cont: simulate(0.001, "continuous", Kp, Ki, Kd),
      euler: simulate(Ts, "euler", Kp, Ki, Kd),
      tustin: simulate(Ts, "tustin", Kp, Ki, Kd),
    }),
    [Ts, Kp, Ki, Kd],
  );

  // Błąd RMS względem ciągłej referencji w fazie sliding (t > 2 s)
  const rmsErr = (s: Sample[]) => {
    const tail = s.filter((p) => p.t > 2);
    const ref = sims.cont.filter((p) => p.t > 2);
    const len = Math.min(tail.length, ref.length);
    let sumSq = 0;
    for (let i = 0; i < len; i++) {
      sumSq += (tail[i].y - ref[i].y) ** 2;
    }
    return Math.sqrt(sumSq / Math.max(1, len));
  };
  const errEuler = rmsErr(sims.euler);
  const errTustin = rmsErr(sims.tustin);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="T_s — okres próbkowania"
            params={[
              {
                name: "Ts",
                label: "T_s [s]",
                min: 0.005,
                max: 0.3,
                step: 0.005,
                value: Ts,
                onChange: setTs,
                precision: 3,
              },
            ]}
            onReset={() => setTs(0.05)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              błąd RMS względem ciągłego
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span style={{ color: "var(--c-error)" }}>Euler forward</span>
              <span className="text-right">{errEuler.toFixed(4)}</span>
              <span style={{ color: "var(--c-control)" }}>Tustin (bilinear)</span>
              <span className="text-right">{errTustin.toFixed(4)}</span>
            </div>
            <p className="leading-snug pt-1 text-[var(--muted)] text-[11px]">
              Plant: MSD (m=1, c=2, k=4). PID: Kp={Kp}, Ki={Ki}, Kd={Kd}.
              Skok r=1, czas T={T_MAX}s. Błąd liczony jako odchylenie od
              ciągłej implementacji (T_s = 1 ms).
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "ciągły (T_s = 1 ms)",
                color: "var(--c-reference)",
                data: sims.cont.map((s) => ({ t: s.t, y: s.y })),
                dashed: true,
              },
              {
                label: `Euler @ T_s = ${Ts.toFixed(3)}s`,
                color: "var(--c-error)",
                data: sims.euler.map((s) => ({ t: s.t, y: s.y })),
              },
              {
                label: `Tustin @ T_s = ${Ts.toFixed(3)}s`,
                color: "var(--c-control)",
                data: sims.tustin.map((s) => ({ t: s.t, y: s.y })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.2, 1.6]}
            xLabel="t [s]"
            yLabel="y"
            height={200}
          />
          <TimeSeriesChart
            series={[
              {
                label: "u — Euler",
                color: "var(--c-error)",
                data: sims.euler.map((s) => ({ t: s.t, y: s.u })),
              },
              {
                label: "u — Tustin",
                color: "var(--c-control)",
                data: sims.tustin.map((s) => ({ t: s.t, y: s.u })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-5, 25]}
            xLabel="t [s]"
            yLabel="u"
            height={150}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          Trzy klasyczne sposoby dyskretyzacji członów PID:
        </p>
        <MathBlock tex="\textbf{Euler forward:}\quad I_{k+1} = I_k + e_k\cdot T_s, \quad D_k = \frac{e_k - e_{k-1}}{T_s}" />
        <MathBlock tex="\textbf{Tustin (bilinear):}\quad I_{k+1} = I_k + \tfrac{e_k + e_{k-1}}{2}\cdot T_s" />
        <MathBlock tex="\textbf{ZOH (Zero-Order Hold):}\;\; G_d(z) = (1 - z^{-1})\,\mathcal{Z}\!\left\{\frac{G(s)}{s}\right\}" />
        <p>
          <strong>Euler</strong> jest najprostszy ale niedokładny — jego
          mapa s-plane → z-plane to <M tex="z = 1 + s T_s" />, która{" "}
          <em>nie zachowuje</em> stabilności (bieguny stabilne ciągłe mogą
          wpaść na zewnątrz koła jednostkowego dla dużych <M tex="T_s" />
          ).
        </p>
        <p>
          <strong>Tustin</strong> (bilinear/trapezoidal) używa mapy{" "}
          <M tex="z = (1 + sT_s/2)/(1 - sT_s/2)" /> — zachowuje
          stabilność i jest dokładniejszy 2. rzędu w T_s. Najczęściej
          stosowany w praktyce.
        </p>
        <p>
          <strong>ZOH</strong> jest dokładnym ekwiwalentem dla planta
          sterowanego ZOH-em (czyli „typowego" embedded). Dla regulatora
          obliczeniowo droższy bo wymaga transformaty Z całego planta.
        </p>
        <p>
          <strong>Spróbuj</strong>: T_s = 0.005 s — wszystkie 3 metody
          praktycznie identyczne. T_s = 0.1 s — Euler już widocznie
          odbiega. T_s = 0.2 s — Euler może wręcz destabilizować pętlę.
          Tustin trzyma się znacznie lepiej.
        </p>
      </div>
    </div>
  );
}
