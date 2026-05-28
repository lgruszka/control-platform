"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { Math as M } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 6;
const DT = 0.005;
const REF = 1.0;

/**
 * Zadanie laboratoryjne #1: dostrajenie PID dla MSD.
 *
 * Cel: minimalizuj IAE (∫|e|dt) jednocześnie spełniając:
 *   - przeregulowanie M_p < 10%
 *   - czas ustalania t_s < 2s
 *
 * Próg zaliczeniowy: IAE < 0.3 + wszystkie ograniczenia
 *
 * Score = 100 - 100·IAE/0.5 (czyli IAE=0 daje 100, IAE=0.5 daje 0)
 */

const SCORING = {
  ideal_iae: 0.0,
  fail_iae: 0.5,
  pass_iae: 0.3,
  overshoot_limit: 10, // %
  settle_limit: 2.0, // s
};

function simulate(Kp: number, Ki: number, Kd: number) {
  const ctrl = makePID({ Kp, Ki, Kd });
  const f = msdRhs(MSD_DEFAULTS);
  let state = [0, 0];
  let t = 0;
  let iae = 0;
  let uPeak = 0;
  let peak = 0;
  let lastInTol = -Infinity;
  const TOL = 0.02;
  const samples: { t: number; y: number; u: number }[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    const e = REF - state[0];
    const u = ctrl.step(REF, state[0], DT).u + MSD_DEFAULTS.k * REF;
    iae += Math.abs(e) * DT;
    if (Math.abs(u) > uPeak) uPeak = Math.abs(u);
    if (state[0] > peak) peak = state[0];
    if (Math.abs(state[0] - REF) > TOL) lastInTol = t;
    if (i % 4 === 0) {
      samples.push({ t: r2(t), y: r2(state[0]), u: r2(u) });
    }
    if (i < N) {
      state = rk4Step(f, state, u, t, DT);
      t += DT;
    }
  }
  const overshoot = peak > REF ? ((peak - REF) / REF) * 100 : 0;
  const settle = lastInTol === -Infinity ? 0 : lastInTol;
  return { samples, iae, overshoot, settle, uPeak };
}

function computeScore(iae: number, overshoot: number, settle: number) {
  const baseScore = Math.max(
    0,
    100 - (iae / SCORING.fail_iae) * 100,
  );
  // kary za naruszenie ograniczeń
  const overshootPenalty =
    overshoot > SCORING.overshoot_limit
      ? 30 + Math.min(30, (overshoot - SCORING.overshoot_limit) * 2)
      : 0;
  const settlePenalty =
    settle > SCORING.settle_limit
      ? 30 + Math.min(30, (settle - SCORING.settle_limit) * 15)
      : 0;
  return Math.max(0, baseScore - overshootPenalty - settlePenalty);
}

export function LabTunePID() {
  const [Kp, setKp] = useState(1);
  const [Ki, setKi] = useState(0);
  const [Kd, setKd] = useState(0);

  const { samples, iae, overshoot, settle, uPeak } = useMemo(
    () => simulate(Kp, Ki, Kd),
    [Kp, Ki, Kd],
  );

  const score = computeScore(iae, overshoot, settle);
  const passes =
    iae < SCORING.pass_iae &&
    overshoot <= SCORING.overshoot_limit &&
    settle <= SCORING.settle_limit;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border-2 border-[var(--accent)] bg-[var(--accent-muted)] px-5 py-4">
        <div className="font-mono uppercase tracking-[0.15em] text-xs text-[var(--accent)] mb-2">
          Zadanie laboratoryjne #1
        </div>
        <h3 className="text-lg font-semibold mb-2">
          Dostroić PID dla mass-spring-damper
        </h3>
        <p className="text-sm leading-relaxed mb-3">
          Plant: <M tex="m = 1, c = 2, k = 4" /> z modułu 1. Cel: skok
          <M tex="r = 1" /> w <M tex="t = 0" />. Dobierz Kp, Ki, Kd tak by{" "}
          <strong>minimalizować IAE</strong> jednocześnie spełniając:
        </p>
        <ul className="ml-5 list-disc text-sm space-y-0.5">
          <li>
            Przeregulowanie <M tex="M_p < 10\%" />
          </li>
          <li>
            Czas ustalania (±2%) <M tex="t_s < 2" /> s
          </li>
          <li>
            Próg zaliczeniowy: <M tex="\mathrm{IAE} < 0.3" />
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="Twoje parametry PID"
            params={[
              {
                name: "Kp",
                label: "K_p",
                min: 0,
                max: 30,
                step: 0.5,
                value: Kp,
                onChange: setKp,
                precision: 1,
              },
              {
                name: "Ki",
                label: "K_i",
                min: 0,
                max: 20,
                step: 0.25,
                value: Ki,
                onChange: setKi,
                precision: 2,
              },
              {
                name: "Kd",
                label: "K_d",
                min: 0,
                max: 10,
                step: 0.1,
                value: Kd,
                onChange: setKd,
                precision: 2,
              },
            ]}
            onReset={() => {
              setKp(1);
              setKi(0);
              setKd(0);
            }}
          />
          <div className="rounded-lg border-2 p-3 text-xs space-y-1.5"
               style={{
                 borderColor: passes ? "var(--c-reference)" : "var(--c-error)",
                 background: passes ? "#10b98110" : "#ef444410",
               }}>
            <div className="flex items-baseline justify-between mb-2">
              <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)]">
                ocena
              </div>
              <div
                className="text-3xl font-bold tabular-nums"
                style={{ color: passes ? "var(--c-reference)" : "var(--c-error)" }}
              >
                {score.toFixed(0)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">IAE</span>
              <span
                className="text-right"
                style={{
                  color: iae < SCORING.pass_iae ? "var(--c-reference)" : "var(--c-error)",
                }}
              >
                {iae.toFixed(4)} {iae < SCORING.pass_iae ? "✓" : "✗"}
              </span>
              <span className="text-[var(--muted)]">M_p</span>
              <span
                className="text-right"
                style={{
                  color: overshoot <= SCORING.overshoot_limit ? "var(--c-reference)" : "var(--c-error)",
                }}
              >
                {overshoot.toFixed(1)}% {overshoot <= SCORING.overshoot_limit ? "✓" : "✗"}
              </span>
              <span className="text-[var(--muted)]">t_s</span>
              <span
                className="text-right"
                style={{
                  color: settle <= SCORING.settle_limit ? "var(--c-reference)" : "var(--c-error)",
                }}
              >
                {settle.toFixed(2)}s {settle <= SCORING.settle_limit ? "✓" : "✗"}
              </span>
              <span className="text-[var(--muted)]">peak |u|</span>
              <span className="text-right">{uPeak.toFixed(2)} N</span>
            </div>
            <div
              className="mt-2 pt-2 border-t border-[var(--panel-border)] text-center font-bold"
              style={{
                color: passes ? "var(--c-reference)" : "var(--c-error)",
              }}
            >
              {passes ? "✓ ZALICZONO" : "✗ JESZCZE NIE"}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "r (cel)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: REF })),
                dashed: true,
              },
              {
                label: "y (odpowiedź)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.y })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[0, 1.6]}
            xLabel="t [s]"
            yLabel="y"
            annotations={[
              { type: "hband", y: [REF * 0.98, REF * 1.02], color: "var(--c-reference)" },
              { type: "hline", y: REF * 1.1, label: "limit M_p", color: "var(--c-error)" },
            ]}
            height={200}
          />
          <TimeSeriesChart
            series={[
              {
                label: "u (sterowanie)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.u })),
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

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-4 py-3 text-sm leading-relaxed text-[var(--muted)]">
        <strong>Wskazówki</strong>: zacznij od Kp = 8, Ki = 4, Kd = 2 (to
        nominalny tuning z modułu 2). Dostrajaj iteracyjnie. Jeśli M_p za
        duże → zwiększ Kd lub zmniejsz Kp. Jeśli t_s za duży → zwiększ Kp
        lub Ki. Jeśli IAE wysokie ale ograniczenia spełnione → poszukaj
        ostrzejszego Kp z większym Kd jako kompensata.
      </div>
    </div>
  );
}
