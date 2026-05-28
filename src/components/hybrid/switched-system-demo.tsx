"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 6;
const DT = 0.005;

/**
 * Dwa tryby switched system:
 *   Tryb A: ẋ = -2 x   (stabilny, lewy biegun)
 *   Tryb B: ẋ = +1 x   (niestabilny, prawy biegun)
 *
 * Indywidualnie tryb A jest stabilny, tryb B niestabilny.
 * Switching może być:
 *   - Periodic: tryby A i B na zmianę co T_dwell
 *   - State-based: A gdy |x| < threshold, B gdy |x| > threshold
 *
 * Dla mieszanego trybu A+B stabilność zależy od dwell-time minimum.
 */

type SwitchMode = "periodic" | "state-based" | "always-A" | "always-B";

function simulate(mode: SwitchMode, tDwell: number, x0 = 1.0) {
  let x = x0;
  let t = 0;
  let mode_t = 0; // czas spędzony w aktualnym trybie
  let current: "A" | "B" = mode === "always-B" ? "B" : "A";
  const samples: { t: number; x: number; mode: "A" | "B" }[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    if (i % 4 === 0) {
      samples.push({ t: r2(t), x: r2(x), mode: current });
    }
    // dynamika
    const a = current === "A" ? -2 : 1;
    x += a * x * DT;
    // saturuj
    x = Math.max(-5, Math.min(5, x));
    t += DT;
    mode_t += DT;
    // switching logic
    if (mode === "periodic" && mode_t >= tDwell) {
      current = current === "A" ? "B" : "A";
      mode_t = 0;
    } else if (mode === "state-based") {
      // przełącz na A gdy daleko (żeby stabilizować), na B gdy blisko 0 (perturbować)
      if (Math.abs(x) > 0.5 && current === "B") {
        current = "A";
        mode_t = 0;
      } else if (Math.abs(x) < 0.1 && current === "A") {
        current = "B";
        mode_t = 0;
      }
    }
  }
  return samples;
}

export function SwitchedSystemDemo() {
  const [mode, setMode] = useState<SwitchMode>("periodic");
  const [tDwell, setTDwell] = useState(0.4);

  const samples = useMemo(
    () => simulate(mode, tDwell),
    [mode, tDwell],
  );

  // Dla periodic switching z dwell-time T:
  // Po jednym cyklu A+B: x_new = exp(-2 T) · exp(+1 T) · x = exp(-T) · x
  // Stabilne gdy exp(-T) < 1 → zawsze (każde T daje stabilność)
  // Hmm ale to nie jest naprawdę przypadek dwell-time. Powiedzmy że
  // mamy odwrotny problem: A unstable, B stable. Wtedy stable wymaga
  // wystarczająco długi pobyt w B.
  //
  // Tutaj: A stable (rate -2), B unstable (rate +1).
  // Per cykl: x ← exp((-2 + 1) T) = exp(-T) x. STABLE dla każdego T > 0.
  // Czyli switching tutaj jest „bezpieczny" — pokazuje, że stabilność
  // wszystkich trybów daje stabilność switched.

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              tryb switching
            </div>
            <div className="grid gap-1.5">
              {(
                [
                  { k: "always-A", label: "tylko A (stabilny, -2x)" },
                  { k: "always-B", label: "tylko B (niestabilny, +1x)" },
                  { k: "periodic", label: "okresowe A↔B" },
                  { k: "state-based", label: "warunkowe (od x)" },
                ] as const
              ).map((o) => (
                <button
                  key={o.k}
                  onClick={() => setMode(o.k as SwitchMode)}
                  className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                    mode === o.k
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          {mode === "periodic" && (
            <ParameterSliders
              title="dwell time"
              params={[
                {
                  name: "tDwell",
                  label: "T_dwell [s]",
                  min: 0.05,
                  max: 2,
                  step: 0.05,
                  value: tDwell,
                  onChange: setTDwell,
                  precision: 2,
                },
              ]}
              onReset={() => setTDwell(0.4)}
            />
          )}
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            Tryb A: <M tex="\dot x = -2 x" /> (stabilny). Tryb B:{" "}
            <M tex="\dot x = +1 x" /> (niestabilny). Plant startuje x₀ = 1.
            Sprawdź jak switching wpływa na stabilność trajektorii.
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "x(t)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x })),
              },
              {
                label: "tryb (A = +1, B = -1)",
                color: "var(--c-disturb)",
                data: samples.map((s) => ({ t: s.t, y: s.mode === "A" ? 1 : -1 })),
                dashed: true,
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-3, 3]}
            xLabel="t [s]"
            yLabel="x / tryb"
            height={260}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Switched system</strong> = układ z wieloma trybami
          dynamiki, przełączający między nimi w czasie:
        </p>
        <MathBlock tex="\dot x(t) = A_{\sigma(t)}\, x(t), \quad \sigma(t) \in \{1, 2, \ldots, M\}" />
        <p>
          gdzie <M tex="\sigma" /> to <em>sygnał przełączania</em>.
          Klasyczne pytanie: kiedy układ jest stabilny mimo
          przełączania?
        </p>

        <h3 className="font-semibold mt-2">Twierdzenia o stabilności</h3>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Wszystkie tryby stabilne ≠ switched stabilny</strong>.
            Klasyczny kontrprzykład: dwa tryby Hurwitza, ale switching
            destabilizuje. Wymagany dodatkowy warunek (common Lyapunov
            albo dwell time).
          </li>
          <li>
            <strong>Common Lyapunov function</strong> — jeśli istnieje{" "}
            <M tex="V" /> taka że <M tex="\dot V < 0" /> dla{" "}
            <em>każdego</em> trybu, switched jest stabilny niezależnie od
            σ. Mocne ale rzadko spełnione.
          </li>
          <li>
            <strong>Dwell-time minimum</strong> — jeśli każdy tryb jest
            stabilny i przełączanie nie częstsze niż co T_dwell, switched
            jest stabilny. <M tex="T_{dwell}^{min}" /> zależy od
            charakterystyk poszczególnych trybów.
          </li>
          <li>
            <strong>Average dwell time</strong> — uogólnienie: średnie
            T_dwell &gt; T_min, dopuszczające okazjonalne szybkie
            przełączenia.
          </li>
        </ul>

        <p>
          <strong>Spróbuj</strong>: „tylko B" pokazuje że tryb B sam
          niestabilizuje (x rośnie eksponencjalnie). „Okresowe A↔B" z T =
          0.4: x się stabilizuje, bo przeważa A. „State-based" pokazuje
          klasyczny przykład używania niestabilnego trybu kontrolowanie
          (gdy x mały → B aby „rozruszać" w stronę zmian, A gdy daleko).
        </p>
      </div>
    </div>
  );
}
