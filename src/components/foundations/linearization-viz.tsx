"use client";

import { useMemo, useState } from "react";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * Wizualizacja linearyzacji f(x) ≈ f(x₀) + f'(x₀)(x − x₀).
 * Pokazujemy nieliniową funkcję (np. sin x), styczną w wybranym punkcie x₀,
 * i błąd przybliżenia liniowego jako kolorowe pasmo różnicy.
 */

const W = 520;
const H = 320;
const PAD = 30;
const X_MIN = -Math.PI;
const X_MAX = Math.PI;
const Y_MIN = -1.5;
const Y_MAX = 1.5;

function sx(x: number): number {
  return r2(PAD + ((x - X_MIN) / (X_MAX - X_MIN)) * (W - 2 * PAD));
}
function sy(y: number): number {
  return r2(H - PAD - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (H - 2 * PAD));
}

type FunctionChoice = "sin" | "square" | "exp" | "cubic";

const FUNCS: Record<
  FunctionChoice,
  { f: (x: number) => number; df: (x: number) => number; label: string; tex: string }
> = {
  sin: {
    f: (x) => Math.sin(x),
    df: (x) => Math.cos(x),
    label: "f(x) = sin x",
    tex: "f(x) = \\sin x",
  },
  square: {
    f: (x) => 0.4 * x * x - 1,
    df: (x) => 0.8 * x,
    label: "f(x) = 0.4 x² − 1",
    tex: "f(x) = 0.4\\, x^2 - 1",
  },
  exp: {
    f: (x) => Math.exp(0.5 * x) - 1,
    df: (x) => 0.5 * Math.exp(0.5 * x),
    label: "f(x) = e^(x/2) − 1",
    tex: "f(x) = e^{x/2} - 1",
  },
  cubic: {
    f: (x) => 0.2 * x * x * x - 0.5 * x,
    df: (x) => 0.6 * x * x - 0.5,
    label: "f(x) = 0.2 x³ − 0.5 x",
    tex: "f(x) = 0.2\\, x^3 - 0.5\\, x",
  },
};

export function LinearizationViz() {
  const [funcKey, setFuncKey] = useState<FunctionChoice>("sin");
  const [x0, setX0] = useState(0.5);
  const { f, df, label, tex } = FUNCS[funcKey];

  // próbki funkcji nieliniowej
  const fSamples = useMemo(() => {
    const pts: string[] = [];
    for (let x = X_MIN; x <= X_MAX; x += 0.02) {
      const y = f(x);
      if (y >= Y_MIN && y <= Y_MAX) pts.push(`${sx(x)},${sy(y)}`);
    }
    return pts.join(" ");
  }, [f]);

  // styczna y = f(x₀) + f'(x₀)(x − x₀)
  const y0 = f(x0);
  const slope = df(x0);
  const tangentPts = useMemo(() => {
    const pts: string[] = [];
    for (let x = X_MIN; x <= X_MAX; x += 0.05) {
      const yLin = y0 + slope * (x - x0);
      if (yLin >= Y_MIN - 0.5 && yLin <= Y_MAX + 0.5) {
        const yClamped = Math.max(Y_MIN, Math.min(Y_MAX, yLin));
        pts.push(`${sx(x)},${sy(yClamped)}`);
      }
    }
    return pts.join(" ");
  }, [x0, y0, slope]);

  // Maksymalny błąd przybliżenia w okolicy (|f(x) − tangent(x)| dla x ∈ [x₀−1, x₀+1])
  const maxError = useMemo(() => {
    let maxErr = 0;
    for (let dx = -1; dx <= 1; dx += 0.05) {
      const x = x0 + dx;
      const err = Math.abs(f(x) - (y0 + slope * dx));
      if (err > maxErr) maxErr = err;
    }
    return maxErr;
  }, [x0, y0, slope, f]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              funkcja
            </div>
            <div className="grid gap-1.5">
              {(Object.keys(FUNCS) as FunctionChoice[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setFuncKey(k)}
                  className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                    funcKey === k
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {FUNCS[k].label}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              punkt linearyzacji x₀
            </div>
            <div className="flex justify-between text-xs font-mono">
              <span className="text-[var(--muted)]">x₀</span>
              <span>{x0.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={X_MIN}
              max={X_MAX}
              step={0.05}
              value={x0}
              onChange={(e) => setX0(parseFloat(e.target.value))}
              className="w-full h-1.5 accent-[var(--accent)]"
            />
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)]">
              wartości
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">f(x₀)</span>
              <span className="text-right">{y0.toFixed(3)}</span>
              <span className="text-[var(--muted)]">f&apos;(x₀) (nachylenie)</span>
              <span className="text-right">{slope.toFixed(3)}</span>
              <span className="text-[var(--muted)]">max |błąd| ±1</span>
              <span
                className="text-right"
                style={{
                  color:
                    maxError < 0.1
                      ? "var(--c-reference)"
                      : maxError < 0.5
                        ? "var(--c-disturb)"
                        : "var(--c-error)",
                }}
              >
                {maxError.toFixed(3)}
              </span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
            <rect
              x={PAD}
              y={PAD}
              width={W - 2 * PAD}
              height={H - 2 * PAD}
              fill="var(--code-bg)"
              stroke="var(--panel-border)"
            />
            {/* siatka */}
            {[-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI].map((v) => (
              <g key={`gx-${v}`}>
                <line
                  x1={sx(v)}
                  x2={sx(v)}
                  y1={PAD}
                  y2={H - PAD}
                  stroke="var(--panel-border)"
                  strokeDasharray="2 3"
                />
                <text
                  x={sx(v)}
                  y={H - PAD + 14}
                  fontSize="9"
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontFamily="var(--font-geist-mono)"
                >
                  {v.toFixed(2)}
                </text>
              </g>
            ))}
            {[-1, 0, 1].map((v) => (
              <g key={`gy-${v}`}>
                <line
                  x1={PAD}
                  x2={W - PAD}
                  y1={sy(v)}
                  y2={sy(v)}
                  stroke="var(--panel-border)"
                  strokeDasharray="2 3"
                />
                <text
                  x={PAD - 4}
                  y={sy(v) + 3}
                  fontSize="9"
                  textAnchor="end"
                  fill="var(--muted)"
                  fontFamily="var(--font-geist-mono)"
                >
                  {v}
                </text>
              </g>
            ))}

            {/* pasmo dobrej linearyzacji wokół x₀ (±1) — lekkie zielone tło */}
            <rect
              x={sx(Math.max(X_MIN, x0 - 1))}
              y={PAD}
              width={
                sx(Math.min(X_MAX, x0 + 1)) - sx(Math.max(X_MIN, x0 - 1))
              }
              height={H - 2 * PAD}
              fill="var(--c-reference)"
              opacity={0.08}
            />

            {/* funkcja nieliniowa */}
            <polyline
              points={fSamples}
              fill="none"
              stroke="var(--c-measure)"
              strokeWidth={2}
            />

            {/* styczna */}
            <polyline
              points={tangentPts}
              fill="none"
              stroke="var(--c-error)"
              strokeWidth={1.8}
              strokeDasharray="5 3"
            />

            {/* punkt x₀ */}
            <circle
              cx={sx(x0)}
              cy={sy(y0)}
              r={5}
              fill="var(--accent)"
              stroke="var(--panel)"
              strokeWidth={2}
            />

            {/* etykiety */}
            <text
              x={W - PAD - 4}
              y={PAD + 12}
              fontSize="10"
              textAnchor="end"
              fill="var(--c-measure)"
              fontFamily="var(--font-geist-mono)"
            >
              {label}
            </text>
            <text
              x={W - PAD - 4}
              y={PAD + 26}
              fontSize="10"
              textAnchor="end"
              fill="var(--c-error)"
              fontFamily="var(--font-geist-mono)"
            >
              styczna w x₀
            </text>
          </svg>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm leading-relaxed">
        <p>
          <strong>Linearyzacja</strong> = zastąpienie krzywej{" "}
          <em>styczną</em> w wybranym punkcie. W otoczeniu <M tex="x_0" />{" "}
          styczna dobrze przybliża funkcję; im dalej, tym gorzej. Formalnie:
        </p>
        <MathBlock tex={`f(x) \\approx f(x_0) + f'(x_0)(x - x_0) + O\\big((x - x_0)^2\\big).`} />
        <p>
          Dla <M tex={tex} /> w <M tex="x_0" /> ={" "}
          <strong>{x0.toFixed(2)}</strong>: styczna ma nachylenie{" "}
          <strong>{slope.toFixed(3)}</strong>. Zielone pasmo to obszar{" "}
          <M tex="\pm 1" /> wokół <M tex="x_0" /> — w nim błąd
          przybliżenia jest maksymalnie <strong>{maxError.toFixed(3)}</strong>.
          Daleko od pasma styczna jest bezużyteczna.
        </p>
        <p>
          <strong>Po co to w sterowaniu?</strong> Nieliniowy plant
          (cart-pole, manipulator, dron) ma równania z <M tex="\sin, \cos" />,
          mnożeniem stanów itp. — żadnej klasycznej teorii (LQR, MPC,
          Bode, Nyquist) nie da się do tego bezpośrednio użyć. Linearyzacja{" "}
          <em>wokół punktu pracy</em> (np. wahadło w pionie) daje liniowe
          równania, dla których cała maszyneria działa. Pułapka:
          gwarancje są <em>lokalne</em> — kontroler dostrojony pod
          linearyzację może się wywalić, gdy stan oddali się od punktu
          pracy. Pokazaliśmy to w module 1 §2 (cart-pole nieliniowy vs
          zlinearyzowany).
        </p>
      </div>
    </div>
  );
}
