"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import {
  CARTPOLE_DEFAULTS,
  cartPoleLinearRhs,
  cartPoleNonlinearRhs,
} from "@/lib/plants/cart-pole";
import { rk4Step } from "@/lib/numerics/rk4";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 4;
const DT = 0.005;

type Sample = {
  t: number;
  thNL: number;
  thLin: number;
  /** Linearyzowany model „uciekł" — wartość przekroczyła ±10 rad. */
  linDiverged: boolean;
};

/** Górne ograniczenie wykresu — fizyczne wahadło bez tarcia oscyluje
 *  w zakresie ~[θ₀, 2π − θ₀], czyli max ~6.3 rad dla małego θ₀. */
const Y_DISPLAY_BOUND = 7;
/** Powyżej tej wartości ogłaszamy linearyzowany jako „rozbieżny". */
const LIN_DIVERGE_BOUND = 7;

function simulate(theta0: number) {
  const fNL = cartPoleNonlinearRhs(CARTPOLE_DEFAULTS);
  const fLin = cartPoleLinearRhs(CARTPOLE_DEFAULTS);
  let sNL = [0, 0, theta0, 0];
  let sLin = [0, 0, theta0, 0];
  let t = 0;
  const samples: Sample[] = [
    { t: 0, thNL: theta0, thLin: theta0, linDiverged: false },
  ];
  const N = Math.ceil(T_MAX / DT);
  let linHasDiverged = false;
  for (let i = 0; i < N; i++) {
    sNL = rk4Step(fNL, sNL, 0, t, DT);
    sLin = rk4Step(fLin, sLin, 0, t, DT);
    t += DT;
    const thNL = sNL[2];
    const linRaw = sLin[2];
    if (linRaw > LIN_DIVERGE_BOUND) linHasDiverged = true;
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        thNL: r2(thNL),
        // Po przebiciu skali zwracamy NaN — komponent rysujący wykluczy
        // te punkty z polilinii, dzięki czemu czerwona linia się URYWA
        // (zamiast leżeć płasko na granicy).
        thLin: linHasDiverged ? Number.NaN : r2(linRaw),
        linDiverged: linHasDiverged,
      });
    }
  }
  return samples;
}

export function CartPoleExplorer() {
  const [theta0Deg, setTheta0Deg] = useState(15);
  const theta0 = (theta0Deg * Math.PI) / 180;

  const samples = useMemo(() => simulate(theta0), [theta0]);

  // Czy linearyzowany rozjechał się poza skalę i kiedy
  const linDivergedAt = samples.find((s) => s.linDiverged)?.t ?? null;
  // Maksymalna różnica między modelami w czasie zanim linearyzowany odjechał
  const maxDiff = samples
    .filter((s) => !s.linDiverged)
    .reduce((acc, s) => Math.max(acc, Math.abs(s.thNL - s.thLin)), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="warunek początkowy"
            params={[
              {
                name: "theta0",
                label: "θ₀ (kąt początkowy)",
                unit: "°",
                min: 1,
                max: 90,
                step: 1,
                value: theta0Deg,
                onChange: setTheta0Deg,
                precision: 0,
              },
            ]}
            onReset={() => setTheta0Deg(15)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              porównanie modeli
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">θ₀</span>
              <span className="text-right">
                {theta0.toFixed(3)} rad ({theta0Deg}°)
              </span>
              <span className="text-[var(--muted)]">max |Δθ|</span>
              <span className="text-right">{maxDiff.toFixed(3)} rad</span>
              <span className="text-[var(--muted)]">sin(θ₀) − θ₀</span>
              <span className="text-right">
                {(Math.sin(theta0) - theta0).toFixed(4)}
              </span>
              <span className="text-[var(--muted)]">linearyzacja → ∞</span>
              <span className="text-right">
                {linDivergedAt !== null
                  ? `t ≈ ${linDivergedAt.toFixed(2)} s`
                  : "—"}
              </span>
            </div>
            <div className="text-[var(--muted)] text-[11px] leading-snug pt-1">
              {theta0Deg < 10
                ? "linearizacja praktycznie identyczna z pełnym modelem"
                : theta0Deg < 30
                  ? "linearizacja akceptowalna do projektu kontrolera"
                  : "linearizacja zawodzi — potrzebny model nieliniowy"}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "θ — pełny nieliniowy (oscylacja wokół π)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.thNL })),
              },
              {
                label: "θ — linearyzacja (rośnie eksponencjalnie do ∞)",
                color: "var(--c-error)",
                data: samples
                  .filter((s) => Number.isFinite(s.thLin))
                  .map((s) => ({ t: s.t, y: s.thLin })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.5, Y_DISPLAY_BOUND]}
            xLabel="t [s]"
            yLabel="θ [rad]"
            annotations={[
              {
                type: "hline",
                y: 0,
                label: "0 — pion w górę",
                color: "var(--c-reference)",
                dashed: false,
              },
              {
                type: "hline",
                y: Math.PI,
                label: "π — pion w dół (równowaga stabilna)",
                color: "var(--c-disturb)",
              },
              {
                type: "hline",
                y: 2 * Math.PI,
                label: "2π — pełny obrót",
                color: "var(--c-reference)",
                dashed: false,
              },
              ...(linDivergedAt !== null
                ? [
                    {
                      type: "vline" as const,
                      x: linDivergedAt,
                      label: "lin. → ∞",
                      color: "var(--c-error)",
                    },
                  ]
                : []),
            ]}
            height={280}
          />
          <p className="mt-2 text-xs text-[var(--muted)] leading-relaxed">
            Symulacja swobodnego upadku przy <M tex="u = 0" />.{" "}
            <strong style={{ color: "var(--c-measure)" }}>Niebieska</strong>{" "}
            — pełny model: wahadło fizycznie spada od <M tex="\theta_0" /> przez{" "}
            <M tex="\pi/2" /> (poziom) do <M tex="\pi" /> (zwisa w dół),
            nabiera prędkości, leci dalej w górę po drugiej stronie do{" "}
            <M tex="2\pi - \theta_0" />, zawraca, oscyluje wokół π. Bez
            tarcia w modelu — wieczne wahania.{" "}
            <strong style={{ color: "var(--c-error)" }}>Czerwona</strong> —
            linearyzacja <M tex="\sin\theta \approx \theta" /> daje równanie{" "}
            <M tex="\ddot\theta = \frac{(M+m)g}{M\ell}\,\theta" />: dodatni
            biegun → θ rośnie eksponencjalnie do nieskończoności. Linia się{" "}
            <strong>urywa</strong>, gdy θ przekroczy 7 rad — od tego momentu
            wartości fizyczne to setki rad i wyżej, są poza skalą. Pionowa
            kreska zaznacza moment urwania. To czysto matematyczny artefakt
            przybliżenia, nie zachowanie fizyczne.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2">
        <p>
          <strong>Pełne równania ruchu</strong> (z lagrangianu, bez tarcia,{" "}
          <M tex="u = 0" />
          ):
        </p>
        <MathBlock tex="\ddot\theta = \frac{(M+m)g\sin\theta - u\cos\theta - m\ell\dot\theta^2 \sin\theta\cos\theta}{\ell\,(M + m\sin^2\theta)}" />
        <p>
          <strong>Linearyzacja</strong> wokół <M tex="\theta = 0" /> (przybliżenie{" "}
          <M tex="\sin\theta \approx \theta" />, <M tex="\cos\theta \approx 1" />,{" "}
          <M tex="\dot\theta^2 \approx 0" />
          ):
        </p>
        <MathBlock tex="\ddot\theta \approx \frac{(M+m)g\,\theta - u}{M\ell}" />
        <p className="text-[var(--muted)] leading-relaxed">
          Symulacja powyżej pokazuje upadek wahadła z położenia <M tex="\theta_0" />
          {" "}przy <M tex="u = 0" />. Dla małych kątów krzywe pokrywają się; dla 30°
          rozjazd staje się widoczny w okolicy <M tex="t \approx 0.5" /> s; dla
          90° (poziomo) linearyzacja przewiduje wykładniczo rosnący kąt, podczas
          gdy pełny model utrzymuje go w przedziale <M tex="\pm \pi" /> przez
          obrót.
        </p>
      </div>
    </div>
  );
}
