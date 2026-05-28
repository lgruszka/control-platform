"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 16;
const DT = 0.01;
const B = 1.0;
const POLE_DESIRED = 3.0; // pożądany biegun zamkniętej pętli

/**
 * Plant 1. rzędu z parametrem a(t) zależnym od czasu (np. zmieniająca się
 * temperatura cieczy w reaktorze, zmienna gęstość powietrza w samolocie):
 *
 *   ẋ = -a(t)·x + b·u
 *
 * Setpoint r jest sygnałem prostokątnym żeby wyraźnie pokazać
 * przejściowe odpowiedzi.
 */

function aOfT(t: number, aBase: number, aAmp: number, aFreq: number): number {
  return aBase + aAmp * Math.sin(aFreq * t);
}

function refOfT(t: number): number {
  return Math.floor(t / 4) % 2 === 0 ? 1 : -1;
}

/** Scheduled gain: K_p(a) = (p_desired - a)/b — daje stale pole = -p_desired. */
function scheduledKp(a: number): number {
  return (POLE_DESIRED - a) / B;
}

type Sample = {
  t: number;
  yFixed: number;
  ySched: number;
  a: number;
  kFixed: number;
  kSched: number;
  r: number;
};

function simulate(aBase: number, aAmp: number, aFreq: number) {
  // Fixed gain dobrany pod nominalne a = aBase
  const kFixed = scheduledKp(aBase);
  let yFixed = 0;
  let ySched = 0;
  const samples: Sample[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    const t = i * DT;
    const a = aOfT(t, aBase, aAmp, aFreq);
    const r = refOfT(t);
    const kSched = scheduledKp(a);
    const uFixed = kFixed * (r - yFixed);
    const uSched = kSched * (r - ySched);
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        yFixed: r2(yFixed),
        ySched: r2(ySched),
        a: r2(a),
        kFixed: r2(kFixed),
        kSched: r2(kSched),
        r,
      });
    }
    if (i < N) {
      yFixed += (-a * yFixed + B * uFixed) * DT;
      ySched += (-a * ySched + B * uSched) * DT;
    }
  }
  return samples;
}

export function GainSchedulingDemo() {
  const [aBase, setABase] = useState(1.0);
  const [aAmp, setAAmp] = useState(0.7);

  const samples = useMemo(
    () => simulate(aBase, aAmp, 0.5),
    [aBase, aAmp],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametr planta a(t) = a₀ + a₁·sin(0.5t)"
            params={[
              {
                name: "aBase",
                label: "a₀ (nominalne)",
                min: 0.5,
                max: 2.5,
                step: 0.1,
                value: aBase,
                onChange: setABase,
                precision: 1,
              },
              {
                name: "aAmp",
                label: "a₁ (amplituda zmiany)",
                min: 0,
                max: 1.5,
                step: 0.1,
                value: aAmp,
                onChange: setAAmp,
                precision: 1,
              },
            ]}
            onReset={() => {
              setABase(1.0);
              setAAmp(0.7);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed space-y-1.5">
            <p>
              <strong>Fixed</strong>: K_p liczony raz, dla nominalnego a₀ —
              zakłada że plant się nie zmienia.
            </p>
            <p>
              <strong>Scheduled</strong>: K_p(a) = (p − a)/b z aktualnym a(t)
              — gain modyfikowany w czasie wraz z parametrem.
            </p>
            <p className="pt-1">
              Pożądany biegun zamkniętej pętli: <M tex="-{POLE_DESIRED}" />.
              Schedulowany utrzymuje go na stałe; fixed osiąga go tylko
              w nominalnym punkcie.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "r (setpoint)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: s.r })),
                dashed: true,
              },
              {
                label: "y — fixed K_p",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.yFixed })),
              },
              {
                label: "y — scheduled K_p(a)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.ySched })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-1.4, 1.4]}
            xLabel="t [s]"
            yLabel="y"
            height={200}
          />
          <TimeSeriesChart
            series={[
              {
                label: "a(t) (parametr planta)",
                color: "var(--c-disturb)",
                data: samples.map((s) => ({ t: s.t, y: s.a })),
              },
              {
                label: "K_p scheduled",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.kSched })),
              },
              {
                label: "K_p fixed",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.kFixed })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.5, 4]}
            xLabel="t [s]"
            yLabel="a, K_p"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Gain scheduling</strong> to najprostsza forma sterowania
          adaptacyjnego: zamiast jednego stałego zestawu wzmocnień, mamy{" "}
          <em>tablicę</em> wzmocnień indeksowaną przez{" "}
          <em>scheduling variable</em> — obserwowalny parametr wpływający na
          dynamikę. Klasyczne zastosowania:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Autopiloty samolotów</strong>: wysokość, prędkość lotu i
            kąt natarcia zmieniają dynamikę. Gain scheduling — tablica gain
            indeksowana po (Mach, h).
          </li>
          <li>
            <strong>Procesy chemiczne</strong>: lepkość zależy od
            temperatury, gęstość od ciśnienia. K_p(T, p).
          </li>
          <li>
            <strong>Robotyka</strong>: dynamika manipulatora zależy od
            konfiguracji <M tex="\theta" />. Gainy programowane jako
            funkcja <M tex="\theta" />.
          </li>
        </ul>
        <p>
          Wzmocnienia w tablicy są <em>prekomputowane offline</em> z
          linearyzacji w wielu punktach roboczych. Online robi się tylko
          interpolację. Krytyczne założenie: <strong>scheduling variable
          jest obserwowalna</strong>. Dla autopilota — wysokość z barometru,
          prędkość z Pitota; dla procesu — temperatura z czujnika. Gdy{" "}
          <M tex="a" /> nie jest mierzalne wprost, schedulingu nie da się
          zastosować — przechodzi się do <strong>MRAC</strong> (sekcja 2),
          gdzie <em>plant sam estymuje</em> potrzebne parametry.
        </p>
      </div>
    </div>
  );
}
