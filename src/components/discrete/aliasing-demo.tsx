"use client";

import { useMemo, useState } from "react";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * Wizualizacja aliasingu — sygnał sinusoidalny o częstotliwości f_signal
 * próbkowany z częstotliwością f_s. Pokazujemy:
 *   - sygnał ciągły (gęsto, niemal continuous look)
 *   - próbki w chwilach t_k = k/f_s
 *   - sygnał „odzyskany" (rekonstrukcja jako sinusoida o najniższej
 *     częstotliwości pasującej do próbek)
 *
 * Gdy f_signal < f_s/2 (granica Nyquista) — rekonstrukcja jest poprawna.
 * Gdy f_signal > f_s/2 — pojawia się aliasing: rekonstrukcja jest fałszywą
 * sinusoidą o niższej częstotliwości.
 */

const W = 600;
const H = 240;
const PAD = { L: 40, R: 20, T: 14, B: 30 };
const T_VIEW = 2; // sekundy widoku

function aliasedFrequency(fSig: number, fS: number): number {
  // f_alias = |f_sig − round(f_sig / f_s) · f_s|
  if (fS <= 0) return fSig;
  const k = Math.round(fSig / fS);
  return Math.abs(fSig - k * fS);
}

function sx(t: number): number {
  return r2(PAD.L + (t / T_VIEW) * (W - PAD.L - PAD.R));
}
function sy(y: number): number {
  // y ∈ [-1.2, 1.2] → ekran pad..H-pad
  return r2(PAD.T + ((1.2 - y) / 2.4) * (H - PAD.T - PAD.B));
}

export function AliasingDemo() {
  const [fSignal, setFSignal] = useState(3.0);
  const [fSample, setFSample] = useState(4.0);

  const data = useMemo(() => {
    // Sygnał ciągły — gęsto próbkowany (200 Hz)
    const continuous: { t: number; y: number }[] = [];
    for (let i = 0; i <= 400; i++) {
      const t = (i / 400) * T_VIEW;
      continuous.push({
        t,
        y: Math.sin(2 * Math.PI * fSignal * t),
      });
    }
    // Próbki w f_s
    const samples: { t: number; y: number }[] = [];
    const N = Math.floor(T_VIEW * fSample);
    for (let k = 0; k <= N; k++) {
      const t = k / fSample;
      samples.push({
        t,
        y: Math.sin(2 * Math.PI * fSignal * t),
      });
    }
    // Sygnał „odzyskany" jako sinusoida o aliased frequency
    const fAlias = aliasedFrequency(fSignal, fSample);
    const aliased: { t: number; y: number }[] = [];
    for (let i = 0; i <= 400; i++) {
      const t = (i / 400) * T_VIEW;
      aliased.push({
        t,
        y: Math.sin(2 * Math.PI * fAlias * t),
      });
    }
    return { continuous, samples, aliased, fAlias };
  }, [fSignal, fSample]);

  const nyquistFreq = fSample / 2;
  const aliased = fSignal > nyquistFreq;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry"
            params={[
              {
                name: "fSignal",
                label: "f_signal (Hz)",
                min: 0.5,
                max: 15,
                step: 0.1,
                value: fSignal,
                onChange: setFSignal,
                precision: 1,
              },
              {
                name: "fSample",
                label: "f_s (próbkowanie, Hz)",
                min: 1,
                max: 30,
                step: 0.5,
                value: fSample,
                onChange: setFSample,
                precision: 1,
              },
            ]}
            onReset={() => {
              setFSignal(3);
              setFSample(4);
            }}
          />
          <div
            className={`rounded-lg border p-3 text-xs space-y-1.5 ${
              aliased
                ? "border-[var(--c-error)] bg-[var(--c-error)]/10"
                : "border-[var(--panel-border)] bg-[var(--code-bg)]"
            }`}
          >
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              diagnoza
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">f_Nyquist = f_s/2</span>
              <span className="text-right">{nyquistFreq.toFixed(2)} Hz</span>
              <span className="text-[var(--muted)]">f_aliased</span>
              <span className="text-right">
                {data.fAlias.toFixed(2)} Hz
              </span>
              <span className="text-[var(--muted)]">stan</span>
              <span
                className="text-right font-medium"
                style={{
                  color: aliased ? "var(--c-error)" : "var(--c-reference)",
                }}
              >
                {aliased ? "ALIASING" : "OK"}
              </span>
            </div>
            <p className="leading-snug pt-1 text-[11px] text-[var(--muted)]">
              {aliased ? (
                <>
                  Sygnał {fSignal} Hz przekracza granicę Nyquista{" "}
                  {nyquistFreq.toFixed(1)} Hz. Próbki pasują RÓWNIE
                  DOBRZE do fałszywej sinusoidy {data.fAlias.toFixed(1)}{" "}
                  Hz (czerwona linia). To samo zjawisko: koła samochodu
                  w filmie wyglądające na obracające się wstecz.
                </>
              ) : (
                <>
                  Sygnał {fSignal} Hz jest poniżej granicy Nyquista —
                  rekonstrukcja z próbek jest poprawna.
                </>
              )}
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
            {/* tło */}
            <rect
              x={PAD.L}
              y={PAD.T}
              width={W - PAD.L - PAD.R}
              height={H - PAD.T - PAD.B}
              fill="var(--code-bg)"
              stroke="var(--panel-border)"
            />
            {/* siatka */}
            <line
              x1={PAD.L}
              x2={W - PAD.R}
              y1={sy(0)}
              y2={sy(0)}
              stroke="var(--foreground)"
              strokeOpacity={0.3}
            />
            {[0, 0.5, 1.0, 1.5, 2.0].map((t) => (
              <g key={`gx-${t}`}>
                <line
                  x1={sx(t)}
                  x2={sx(t)}
                  y1={PAD.T}
                  y2={H - PAD.B}
                  stroke="var(--panel-border)"
                  strokeDasharray="2 3"
                />
                <text
                  x={sx(t)}
                  y={H - PAD.B + 14}
                  fontSize="9"
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontFamily="var(--font-geist-mono)"
                >
                  {t.toFixed(1)}
                </text>
              </g>
            ))}

            {/* sygnał ciągły */}
            <polyline
              points={data.continuous.map((p) => `${sx(p.t)},${sy(p.y)}`).join(" ")}
              fill="none"
              stroke="var(--c-measure)"
              strokeWidth={1.5}
              opacity={0.6}
            />

            {/* aliased sinusoid (gdy aliasing) */}
            {aliased && (
              <polyline
                points={data.aliased.map((p) => `${sx(p.t)},${sy(p.y)}`).join(" ")}
                fill="none"
                stroke="var(--c-error)"
                strokeWidth={2}
                strokeDasharray="4 3"
              />
            )}

            {/* próbki */}
            {data.samples.map((s, i) => (
              <g key={`s-${i}`}>
                <line
                  x1={sx(s.t)}
                  x2={sx(s.t)}
                  y1={sy(0)}
                  y2={sy(s.y)}
                  stroke="var(--c-control)"
                  strokeWidth={1.2}
                  opacity={0.5}
                />
                <circle
                  cx={sx(s.t)}
                  cy={sy(s.y)}
                  r={3.5}
                  fill="var(--c-control)"
                  stroke="var(--panel)"
                  strokeWidth={1}
                />
              </g>
            ))}

            {/* etykiety */}
            <text
              x={PAD.L + 4}
              y={PAD.T + 12}
              fontSize="10"
              fill="var(--c-measure)"
              fontFamily="var(--font-geist-mono)"
            >
              ciągły {fSignal} Hz
            </text>
            <text
              x={PAD.L + 4}
              y={PAD.T + 24}
              fontSize="10"
              fill="var(--c-control)"
              fontFamily="var(--font-geist-mono)"
            >
              próbki @ {fSample} Hz
            </text>
            {aliased && (
              <text
                x={PAD.L + 4}
                y={PAD.T + 36}
                fontSize="10"
                fill="var(--c-error)"
                fontFamily="var(--font-geist-mono)"
              >
                fałszywy alias {data.fAlias.toFixed(1)} Hz
              </text>
            )}
            <text
              x={W - PAD.R - 4}
              y={H - 4}
              fontSize="9"
              textAnchor="end"
              fill="var(--muted)"
              fontFamily="var(--font-geist-mono)"
            >
              t [s]
            </text>
          </svg>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Twierdzenie Shannona-Nyquista</strong>: aby sygnał o
          częstotliwości <M tex="f_{sig}" /> można było jednoznacznie
          odzyskać z próbek, częstotliwość próbkowania{" "}
          <M tex="f_s" /> musi spełnić:
        </p>
        <MathBlock tex="f_s > 2 f_{sig}." />
        <p>
          Granica <M tex="f_s/2" /> nazywa się <strong>częstotliwością
          Nyquista</strong>. Sygnały powyżej niej zostają „złożone" —{" "}
          <em>aliasing</em>:
        </p>
        <MathBlock tex="f_{alias} = |f_{sig} - k \cdot f_s|,\quad k = \mathrm{round}(f_{sig}/f_s)." />
        <p>
          Aliased sygnał {fSignal} Hz przy próbkowaniu {fSample} Hz to{" "}
          {data.fAlias.toFixed(1)} Hz — i NIE DA SIĘ ich rozróżnić tylko
          z próbek. Próbki czerwonej i niebieskiej krzywej są
          identyczne. To samo zjawisko obserwujemy w:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Koła samochodu w filmie</strong> — wydają się
            obracać wstecz lub stać; klatki filmu są próbkami obrazu.
          </li>
          <li>
            <strong>Moire</strong> w obrazach z ekranu rejestrowanych
            kamerą — kratka sensora i kratka pikseli interferują.
          </li>
          <li>
            <strong>Strobe effect</strong> — światło stroboskopu „zatrzymuje"
            obracający się wentylator.
          </li>
        </ul>
        <p>
          <strong>Konsekwencje w sterowaniu</strong>:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            Wysokie częstotliwości szumu pomiarowego (np. EMI 50 Hz)
            przy zbyt niskim T_s składa się do pasma roboczego
            regulatora — wygląda jak realne zaburzenie.
          </li>
          <li>
            <strong>Anti-aliasing filter</strong>: filtr dolnoprzepustowy
            <em> przed</em> próbkowaniem (analogowy, sprzętowy) tłumi
            częstotliwości powyżej f_s/2 zanim trafią do AD converter.
          </li>
          <li>
            <strong>Reguła kciuka</strong>: f_s ≥ 10× pasmo planta dla
            wystarczającej dokładności sterowania (dużo powyżej minimum
            Nyquista, które jest tylko dla wiernej rekonstrukcji
            sygnału).
          </li>
        </ul>
      </div>
    </div>
  );
}
