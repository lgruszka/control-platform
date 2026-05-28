"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT = 0.0005;

/**
 * Predefined-time SMC dla układu pierwszego rzędu ṡ = u, dla różnych s_0.
 *
 * Wybieramy sterowanie dające zbieżność s → 0 w czasie ≤ T_c, niezależnie
 * od s_0. Klasyczna konstrukcja Aldana-López, Sánchez-Torres, Defoort,
 * Loukianov (Automatica 2019):
 *
 *   ṡ = -α/(p T_c) · |s|^(1-p)·sgn(s) - β/((1-p) T_c) · |s|^(1+p)·sgn(s)
 *
 * dla p ∈ (0, 1). Predefined-time bound: T_max = T_c (przy α = β = 1).
 *
 * Symulujemy dynamikę dla 4 różnych s_0, wszystkie z tym samym T_c.
 */

const P = 0.5;
const ALPHA = 1.0;
const BETA = 1.0;

function simulatePT(s0: number, Tc: number) {
  const samples: { t: number; s: number }[] = [{ t: 0, s: s0 }];
  let s = s0;
  let t = 0;
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const absS = Math.max(1e-9, Math.abs(s));
    const u =
      -(ALPHA / (P * Tc)) * Math.pow(absS, 1 - P) * Math.sign(s) -
      (BETA / ((1 - P) * Tc)) * Math.pow(absS, 1 + P) * Math.sign(s);
    s += u * DT;
    t += DT;
    if (Math.abs(s) < 1e-6) {
      s = 0; // numeryczne zamknięcie
    }
    if (i % 8 === 0) {
      samples.push({ t: r2(t), s: r2(s) });
    }
  }
  return samples;
}

/** Klasyczne SMC pierwszego rzędu: ṡ = -k·sgn(s). Czas zbieżności = |s_0|/k. */
function simulateClassic(s0: number, k: number) {
  const samples: { t: number; s: number }[] = [{ t: 0, s: s0 }];
  let s = s0;
  let t = 0;
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const u = -k * Math.sign(s);
    s += u * DT;
    t += DT;
    if (Math.abs(s) < 1e-6) {
      s = 0;
    }
    if (i % 8 === 0) {
      samples.push({ t: r2(t), s: r2(s) });
    }
  }
  return samples;
}

export function PredefinedTimeDemo() {
  const [Tc, setTc] = useState(1.5);

  const ICs = [-2, -0.5, 0.5, 2];
  const COLORS = [
    "var(--c-error)",
    "var(--c-control)",
    "var(--c-disturb)",
    "var(--c-measure)",
  ];

  const ptSims = useMemo(
    () => ICs.map((s0) => simulatePT(s0, Tc)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Tc],
  );
  const classicSims = useMemo(
    () => ICs.map((s0) => simulateClassic(s0, 1.0)),
    [],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametr predefined-time"
            params={[
              {
                name: "Tc",
                label: "T_c (zadany czas zbieżności)",
                unit: "s",
                min: 0.3,
                max: 3.0,
                step: 0.1,
                value: Tc,
                onChange: setTc,
                precision: 2,
              },
            ]}
            onReset={() => setTc(1.5)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            <p className="mb-2">
              Cztery różne <M tex="s_0" /> (od -2 do +2) — wszystkie zbiegają
              do <M tex="s = 0" /> najpóźniej w <M tex="T_c" />, niezależnie
              od wartości początkowej. To jest definicja predefined-time
              stability.
            </p>
            <p>
              Klasyczne SMC z <M tex="\dot s = -k\,\mathrm{sgn}(s)" /> daje
              czas zbieżności <M tex="|s_0|/k" /> — proporcjonalny do{" "}
              <M tex="|s_0|" />, więc dla dużych <M tex="s_0" /> długi.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={ICs.map((s0, i) => ({
              label: `s_0 = ${s0}`,
              color: COLORS[i],
              data: ptSims[i].map((p) => ({ t: p.t, y: p.s })),
            }))}
            xRange={[0, T_MAX]}
            yRange={[-2.5, 2.5]}
            xLabel="t [s]"
            yLabel="s (predefined-time)"
            annotations={[
              {
                type: "vline",
                x: Tc,
                label: `T_c = ${Tc.toFixed(2)} s`,
                color: "var(--c-disturb)",
              },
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
            series={ICs.map((s0, i) => ({
              label: `s_0 = ${s0}`,
              color: COLORS[i],
              data: classicSims[i].map((p) => ({ t: p.t, y: p.s })),
            }))}
            xRange={[0, T_MAX]}
            yRange={[-2.5, 2.5]}
            xLabel="t [s]"
            yLabel="s (klasyczne SMC, k = 1)"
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
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Predefined-time SMC</strong> (Polyakov 2012, Aldana-López
          et al. 2019). Trzy hierarchie własności zbieżności:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Asymptotyczna</strong> (PID, LQR):{" "}
            <M tex="x \to 0" /> przy <M tex="t \to \infty" />, brak
            konkretnego czasu.
          </li>
          <li>
            <strong>Skończony czas</strong> (klasyczne SMC, terminal):{" "}
            <M tex="x \to 0" /> w czasie <M tex="T(x_0)" /> — skończonym
            ale <em>zależnym</em> od warunku początkowego.
          </li>
          <li>
            <strong>Stały czas (fixed-time)</strong>: <M tex="x \to 0" />{" "}
            w czasie <M tex="\le T_{max}" />, ograniczonym dla{" "}
            <em>wszystkich</em> <M tex="x_0" />, ale wartość{" "}
            <M tex="T_{max}" /> wynika z parametrów algorytmu — nie jest
            wprost projektowana.
          </li>
          <li>
            <strong>Predefined time</strong>: <M tex="x \to 0" /> w czasie{" "}
            <M tex="\le T_c" />, gdzie <M tex="T_c" /> jest{" "}
            <em>parametrem projektowym</em>. Najsilniejsza forma.
          </li>
        </ul>
        <p>
          Konstrukcja PT-SMC dla dynamiki <M tex="\dot s = u + d" />, gdzie{" "}
          <M tex="|d| \le D" />:
        </p>
        <MathBlock tex="u = -\frac{\alpha}{p\,T_c}\,|s|^{1-p}\mathrm{sgn}(s) - \frac{\beta}{(1-p)\,T_c}\,|s|^{1+p}\mathrm{sgn}(s) - K\,\mathrm{sgn}(s)" />
        <p>
          gdzie <M tex="p \in (0, 1)" />, <M tex="\alpha, \beta > 0" />,{" "}
          <M tex="K > D" />. Dwie składowe potęgowe (z różnymi
          wykładnikami) dają fixed-time. Mnożnik <M tex="1/T_c" /> w
          wzmocnieniu daje predefined-time.
        </p>
        <p>
          Górne ograniczenie czasu zbieżności:
        </p>
        <MathBlock tex="T_{conv} \le \frac{1}{\alpha} \cdot \frac{1}{1-p} \cdot T_c \cdot \frac{1}{p} + \frac{1}{\beta} \cdot \frac{1}{p} \cdot T_c \cdot \frac{1}{1-p} = \frac{T_c}{\alpha\,p(1-p)} + \frac{T_c}{\beta\,p(1-p)}." />
        <p>
          Dla <M tex="\alpha = \beta = 1" /> i <M tex="p = 1/2" />:{" "}
          <M tex="T_{conv} \le 8\,T_c" />. Standardowe konstrukcje
          dostraja się tak, by współczynnik przed <M tex="T_c" /> był
          jak najbliżej 1.
        </p>
        <p>
          <strong>Zastosowania</strong>: misje czasowe (drony bojowe,
          rakiety), gdzie wymagany jest deterministyczny czas zakończenia
          fazy (np. „dotrzeć do celu w 4 s"); robotyka kooperacyjna z
          wymogami synchronizacji wielu robotów; sterowanie z ograniczeniem
          czasowym (constraint-time control) w systemach czasu rzeczywistego.
        </p>
        <p className="text-[var(--muted)]">
          Lektura: Polyakov A. „Nonlinear Feedback Design for Fixed-Time
          Stabilization of Linear Control Systems" (IEEE TAC 2012);
          Aldana-López et al. „On the design of new classes of
          fixed-time stable systems with predefined upper bound for
          the settling time" (Automatica 2019).
        </p>
      </div>
    </div>
  );
}
