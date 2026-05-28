"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT = 0.001;

/**
 * Wizualne porównanie zbieżności w czasie skończonym (SMC) vs asymptotycznej
 * (PID/proporcjonalne). Symulujemy bardzo prostą jednowymiarową dynamikę
 *   ṡ = u
 * dla dwóch praw sterowania:
 *   SMC:  u = -k_SMC · sgn(s)        →   s(t) = s_0 − k_SMC · t · sgn(s_0)
 *                                          dochodzi do 0 dokładnie w t = |s_0|/k_SMC
 *   prop: u = -k_PID · s              →   s(t) = s_0 · exp(−k_PID · t)
 *                                          dochodzi do 0 asymptotycznie
 *
 * Pokazujemy też |s|(t) na log-scale, żeby było widać, że PID nigdy nie
 * dochodzi do zera (linia prosta na log).
 */

function simulate(s0: number, kSMC: number, kPID: number) {
  const samples: { t: number; sSMC: number; sPID: number }[] = [];
  let sSMC = s0;
  let sPID = s0;
  let t = 0;
  let smcReachedAt: number | null = null;
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    if (i % 4 === 0) {
      samples.push({ t: r2(t), sSMC: r2(sSMC), sPID: r2(sPID) });
    }
    if (smcReachedAt === null && sSMC * s0 <= 0 && i > 0) {
      // SMC przekroczyło zero — od tego momentu trzymamy 0
      smcReachedAt = t;
      sSMC = 0;
    }
    if (i < N) {
      // SMC: stała siła w stronę zera (sgn). Po dotarciu — zatrzymujemy.
      if (smcReachedAt === null) {
        sSMC -= kSMC * Math.sign(s0) * DT;
      }
      // PID/P: siła proporcjonalna. Asymptotyczna ekspomensja.
      sPID -= kPID * sPID * DT;
      t += DT;
    }
  }
  return { samples, smcReachedAt };
}

export function SMCvsPIDRace() {
  const [s0, setS0] = useState(1.5);
  const [kSMC, setKSMC] = useState(1);
  const [kPID, setKPID] = useState(2);

  const { samples, smcReachedAt } = useMemo(
    () => simulate(s0, kSMC, kPID),
    [s0, kSMC, kPID],
  );

  // PID „praktyczna granica" — kiedy |s| spada poniżej 1 % wartości startowej
  const pidPracticalEnd = (() => {
    const target = Math.abs(s0) * 0.01;
    const found = samples.find((p) => Math.abs(p.sPID) < target);
    return found?.t ?? null;
  })();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry wyścigu"
            params={[
              {
                name: "s0",
                label: "s₀ (start)",
                min: 0.5,
                max: 3,
                step: 0.1,
                value: s0,
                onChange: setS0,
                precision: 1,
              },
              {
                name: "kSMC",
                label: "k_SMC (siła stała)",
                min: 0.5,
                max: 4,
                step: 0.1,
                value: kSMC,
                onChange: setKSMC,
                precision: 1,
              },
              {
                name: "kPID",
                label: "k_P (siła proporcjonalna)",
                min: 0.5,
                max: 6,
                step: 0.1,
                value: kPID,
                onChange: setKPID,
                precision: 1,
              },
            ]}
            onReset={() => {
              setS0(1.5);
              setKSMC(1);
              setKPID(2);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              wynik
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span style={{ color: "var(--c-measure)" }}>SMC dotarło do 0</span>
              <span className="text-right">
                {smcReachedAt !== null
                  ? `t = ${smcReachedAt.toFixed(3)} s`
                  : "—"}
              </span>
              <span style={{ color: "var(--c-error)" }}>PID na 1 % s₀</span>
              <span className="text-right">
                {pidPracticalEnd !== null
                  ? `t ≈ ${pidPracticalEnd.toFixed(2)} s`
                  : `> ${T_MAX} s`}
              </span>
              <span className="text-[var(--muted)]">analityczne T_SMC</span>
              <span className="text-right">
                {(Math.abs(s0) / kSMC).toFixed(3)} s
              </span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "SMC: u = −k·sgn(s)",
                color: "var(--c-measure)",
                data: samples.map((p) => ({ t: p.t, y: p.sSMC })),
              },
              {
                label: "PID/P: u = −k·s",
                color: "var(--c-error)",
                data: samples.map((p) => ({ t: p.t, y: p.sPID })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.3, Math.max(s0 * 1.1, 1.5)]}
            xLabel="t [s]"
            yLabel="s (uchyb)"
            annotations={[
              {
                type: "hline",
                y: 0,
                color: "var(--c-reference)",
                dashed: false,
              },
              ...(smcReachedAt !== null
                ? [
                    {
                      type: "vline" as const,
                      x: smcReachedAt,
                      label: "SMC = 0",
                      color: "var(--c-measure)",
                    },
                  ]
                : []),
            ]}
            height={200}
          />
          <TimeSeriesChart
            series={[
              {
                label: "log |s| — SMC",
                color: "var(--c-measure)",
                data: samples
                  .filter((p) => Math.abs(p.sSMC) > 1e-6 || smcReachedAt === null || p.t < smcReachedAt)
                  .map((p) => ({
                    t: p.t,
                    y: Math.log10(Math.max(1e-6, Math.abs(p.sSMC))),
                  })),
              },
              {
                label: "log |s| — PID",
                color: "var(--c-error)",
                data: samples.map((p) => ({
                  t: p.t,
                  y: Math.log10(Math.max(1e-6, Math.abs(p.sPID))),
                })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-6, 1]}
            xLabel="t [s]"
            yLabel="log₁₀ |s| (skala logarytmiczna)"
            height={180}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Analogia hamulca</strong>:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong style={{ color: "var(--c-error)" }}>PID</strong> jest jak
            hamulec elektryczny w pociągu — siła hamowania{" "}
            <em>proporcjonalna do prędkości</em>. Im wolniej jedziesz, tym
            mniej hamuje. Teoretycznie nigdy się nie zatrzymasz, tylko
            coraz wolniej. To jest właśnie <em>asymptotyczna zbieżność</em>:
            zmierzasz do celu, ale nigdy go nie osiągasz „dokładnie".
          </li>
          <li>
            <strong style={{ color: "var(--c-measure)" }}>SMC</strong> jest
            jak hamulec mechaniczny —{" "}
            <em>stała siła</em> niezależnie od prędkości. Hamujesz tak samo
            mocno przy 100 km/h jak przy 5 km/h. Zatrzymasz się{" "}
            <strong>dokładnie</strong> i to w przewidywalnym czasie.
          </li>
        </ul>
        <p>
          Dolny wykres (<em>log |s|</em>) pokazuje to formalnie. PID:{" "}
          <M tex="|s|(t) = |s_0|\,e^{-k_P t}" /> — w skali log to prosta
          opadająca w nieskończoność. SMC:{" "}
          <M tex="|s|(t) = \max(0,\, |s_0| - k_{SMC}\,t)" /> — w skali log
          krzywa się <em>rozbiega</em> w dół (logarytm zera = −∞), bo s
          dochodzi dokładnie do 0.
        </p>
        <p>
          <strong>Kompromis</strong>: SMC „kupuje" dokładność i predicable
          time za cenę nieciągłości w sterowaniu (chattering). PID ma gładkie
          sterowanie, ale nigdy nie domyka błędu.
        </p>
      </div>
    </div>
  );
}
