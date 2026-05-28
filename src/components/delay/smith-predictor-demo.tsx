"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 15;
const DT = 0.01;
const REF = 1.0;

/**
 * Plant pierwszego rzędu z opóźnieniem:
 *   ẏ + y/τ = u(t − L) / τ
 *
 * Porównujemy:
 *   - PID bez świadomości opóźnienia (klasyczny)
 *   - Predyktor Smitha (kompensuje opóźnienie modelowane)
 */

function simulate(L: number, Kp: number, Ki: number, smith: boolean) {
  const tau = 1.0;
  let y = 0;
  let integ = 0;
  let t = 0;
  // bufor opóźnienia dla u
  const bufferLen = Math.max(1, Math.ceil(L / DT));
  const uBuffer: number[] = new Array(bufferLen).fill(0);
  // dla Smitha — model planta bez opóźnienia
  let yHat = 0; // predykcja "tu i teraz" gdyby nie było opóźnienia
  let yHatDelayed = 0; // predykcja z opóźnieniem L (porównywalna z y)
  const yHatBuffer: number[] = new Array(bufferLen).fill(0);
  const samples: { t: number; y: number; r: number; u: number; yHat: number }[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    const r = t > 1 ? REF : 0;
    // sterowanie
    let e: number;
    if (smith) {
      // Smith: regulator widzi „efektywny błąd" = r − (y + yHat − yHatDelayed)
      const yEff = y + yHat - yHatDelayed;
      e = r - yEff;
    } else {
      e = r - y;
    }
    integ += e * DT;
    const u = Kp * e + Ki * integ;
    if (i % 5 === 0) {
      samples.push({ t: r2(t), y: r2(y), r, u: r2(u), yHat: r2(yHat) });
    }
    // plant: u opóźnione o L
    const uDelayed = uBuffer[0];
    uBuffer.shift();
    uBuffer.push(u);
    y += (-y + uDelayed) * DT / tau;
    // model Smith — bez opóźnienia
    if (smith) {
      yHat += (-yHat + u) * DT / tau;
      // przybliżamy model_delay przez ten sam bufor
      yHatDelayed = yHatBuffer[0];
      yHatBuffer.shift();
      yHatBuffer.push(yHat);
    }
    t += DT;
  }
  return samples;
}

export function SmithPredictorDemo() {
  const [L, setL] = useState(1.0);
  const [Kp, setKp] = useState(2);
  const [Ki, setKi] = useState(0.5);

  const sims = useMemo(
    () => ({
      noPred: simulate(L, Kp, Ki, false),
      smith: simulate(L, Kp, Ki, true),
    }),
    [L, Kp, Ki],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="opóźnienie i regulator"
            params={[
              {
                name: "L",
                label: "L (opóźnienie transportowe)",
                unit: "s",
                min: 0,
                max: 3,
                step: 0.1,
                value: L,
                onChange: setL,
                precision: 1,
              },
              {
                name: "Kp",
                label: "K_p",
                min: 0.1,
                max: 10,
                step: 0.1,
                value: Kp,
                onChange: setKp,
                precision: 1,
              },
              {
                name: "Ki",
                label: "K_i",
                min: 0,
                max: 5,
                step: 0.1,
                value: Ki,
                onChange: setKi,
                precision: 2,
              },
            ]}
            onReset={() => {
              setL(1);
              setKp(2);
              setKi(0.5);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            Plant 1. rzędu z τ = 1 s i opóźnieniem L. Skok referencji w
            t=1s. Porównujemy PID który <em>nie wie</em> o opóźnieniu z{" "}
            predyktorem Smitha który <em>kompensuje</em> opóźnienie z
            modelu.
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "r (cel)",
                color: "var(--c-reference)",
                data: sims.noPred.map((s) => ({ t: s.t, y: s.r })),
                dashed: true,
              },
              {
                label: "PID bez predyktora",
                color: "var(--c-error)",
                data: sims.noPred.map((s) => ({ t: s.t, y: s.y })),
              },
              {
                label: "PID + Smith predictor",
                color: "var(--c-measure)",
                data: sims.smith.map((s) => ({ t: s.t, y: s.y })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.3, 2]}
            xLabel="t [s]"
            yLabel="y"
            height={260}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Predyktor Smitha</strong> (Smith 1957): klasyczna
          struktura kompensująca opóźnienie transportowe w pętli
          sterowania. Konstrukcja: równolegle do rzeczywistego planta
          uruchamiamy <em>model</em> planta — jeden bez opóźnienia,
          jeden z opóźnieniem L. Regulator widzi „efektywny" błąd:
        </p>
        <MathBlock tex="e_{eff} = r - y_{meas} - \big(\hat y - \hat y_{delayed}\big)" />
        <p>
          Co znaczy: kompensujemy z modelu różnicę „gdyby nie było
          opóźnienia minus opóźnione przewidywanie". Regulator
          efektywnie steruje plantem <em>bez opóźnienia</em>.
        </p>
        <p>
          <strong>Pułapka</strong>: predyktor wymaga{" "}
          <em>dokładnego modelu</em> i opóźnienia. Mismatch L (rzeczywiste
          ≠ modelowane) destabilizuje pętlę. W praktyce stosuje się
          robustowe warianty (Internal Model Control, predyktor z filtrem).
        </p>
        <p>
          <strong>Spróbuj</strong>: L = 2 s + Kp = 5: bez predyktora pętla
          oscyluje dziko, ze Smithem — stabilna. L = 0 s: oba identyczne
          (predyktor degenerate). Większe L = większa korzyść z predyktora.
        </p>
      </div>
    </div>
  );
}
