"use client";

import { useMemo, useState } from "react";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * Wizualizacja funkcji Lapunowa jako „energii" — kontury V(x) w 2D
 * z trajektorią schodzącą po nich w stronę środka (równowagi).
 *
 * Funkcja Lapunowa: V(x) = (1/2) (x₁² + α x₂²)
 * Plant: prosty układ 2D — masa-sprężyna-tłumik:
 *   ẋ₁ = x₂
 *   ẋ₂ = -k x₁ - c x₂
 *
 * Pochodna V wzdłuż trajektorii:
 *   V̇ = x₁ ẋ₁ + α x₂ ẋ₂ = x₁ x₂ + α x₂ (-k x₁ - c x₂)
 *      = x₂ (x₁ - α k x₁) - α c x₂²
 *
 * Dla α = 1/k: V̇ = -α c x₂² ≤ 0 → V monotonicznie maleje (Lyapunov ◯).
 */

const W = 460;
const H = 360;
const RANGE = 2;
const DT = 0.005;
const T_MAX = 8;

function sx(x: number): number {
  return r2(W / 2 + (x / RANGE) * (W / 2 - 30));
}
function sy(y: number): number {
  return r2(H / 2 - (y / RANGE) * (H / 2 - 30));
}

function simulate(k: number, c: number, x0: number, y0: number) {
  const samples: { x: number; y: number; V: number }[] = [];
  let x = x0,
    y = y0,
    t = 0;
  const alpha = 1 / Math.max(0.1, k);
  while (t < T_MAX) {
    const V = 0.5 * (x * x + alpha * y * y);
    samples.push({ x, y, V });
    const dx = y;
    const dy = -k * x - c * y;
    x += dx * DT;
    y += dy * DT;
    t += DT;
    if (Math.sqrt(x * x + y * y) < 0.02) break;
  }
  return samples;
}

export function LyapunovBowl() {
  const [k, setK] = useState(1.0);
  const [c, setC] = useState(0.5);
  const [x0, setX0] = useState(1.5);
  const [y0, setY0] = useState(1.0);

  const traj = useMemo(() => simulate(k, c, x0, y0), [k, c, x0, y0]);
  const alpha = 1 / Math.max(0.1, k);

  // Kontury V = const: V = 0.5 (x² + α y²) = c → x² + α y² = 2c
  // Czyli elipsy z półosiami √(2c) i √(2c/α)
  const contours = [0.1, 0.5, 1.5, 3.0, 5.0];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3 space-y-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              parametry układu
            </div>
            {[
              {
                label: "k (sztywność)",
                value: k,
                onChange: setK,
                min: 0.1,
                max: 4,
                step: 0.1,
              },
              {
                label: "c (tłumienie)",
                value: c,
                onChange: setC,
                min: 0,
                max: 2,
                step: 0.05,
              },
              {
                label: "x₀ (pozycja start)",
                value: x0,
                onChange: setX0,
                min: -1.8,
                max: 1.8,
                step: 0.1,
              },
              {
                label: "ẋ₀ (prędkość start)",
                value: y0,
                onChange: setY0,
                min: -1.8,
                max: 1.8,
                step: 0.1,
              },
            ].map((p) => (
              <div key={p.label}>
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[var(--muted)]">{p.label}</span>
                  <span>{p.value.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={p.step}
                  value={p.value}
                  onChange={(e) => p.onChange(parseFloat(e.target.value))}
                  className="w-full h-1.5 accent-[var(--accent)]"
                />
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-2 leading-relaxed">
            <p>
              <strong style={{ color: "var(--c-reference)" }}>Niebieskie elipsy</strong> —
              kontury (poziomice) funkcji Lapunowa{" "}
              <M tex="V(x) = \tfrac{1}{2}(x_1^2 + \alpha x_2^2)" />. Każda
              elipsa = stała wartość V (czyli stała „energia"). Większe
              elipsy = wyższa V.
            </p>
            <p>
              <strong style={{ color: "var(--c-measure)" }}>Niebieska linia</strong> —
              trajektoria układu z zadanego startu. <em>Przecina elipsy
              malejąco</em>: każda kolejna elipsa, którą przekracza,
              jest mniejsza. To znaczy <M tex="\dot V < 0" /> — stąd
              układ jest stabilny (Lapunow).
            </p>
            <p>
              Spróbuj <strong>c = 0</strong>: trajektoria krąży po stałej
              elipsie — to centrum, brak dyssypacji, V stałe. Spróbuj{" "}
              <strong>k ≈ 4</strong> z większym c — silne dyssypatywne
              ognisko, trajektoria szybko zbiega do środka.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
            <rect
              x={0}
              y={0}
              width={W}
              height={H}
              fill="var(--code-bg)"
              stroke="var(--panel-border)"
            />
            {/* osie */}
            <line
              x1={0}
              x2={W}
              y1={H / 2}
              y2={H / 2}
              stroke="var(--foreground)"
              strokeOpacity={0.25}
            />
            <line
              x1={W / 2}
              x2={W / 2}
              y1={0}
              y2={H}
              stroke="var(--foreground)"
              strokeOpacity={0.25}
            />

            {/* kontury V = const (elipsy) */}
            {contours.map((Vc) => {
              const a = Math.sqrt(2 * Vc); // półoś x
              const b = Math.sqrt((2 * Vc) / alpha); // półoś y
              if (a > RANGE && b > RANGE) return null;
              return (
                <ellipse
                  key={`c-${Vc}`}
                  cx={W / 2}
                  cy={H / 2}
                  rx={r2((a / RANGE) * (W / 2 - 30))}
                  ry={r2((b / RANGE) * (H / 2 - 30))}
                  fill="none"
                  stroke="var(--c-reference)"
                  strokeOpacity={0.4 + Math.min(0.5, Vc * 0.1)}
                  strokeWidth={1.2}
                  strokeDasharray="3 3"
                />
              );
            })}

            {/* trajektoria */}
            <polyline
              points={traj.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ")}
              fill="none"
              stroke="var(--c-measure)"
              strokeWidth={2}
            />

            {/* punkty start, końca */}
            {traj.length > 0 && (
              <>
                <circle
                  cx={sx(traj[0].x)}
                  cy={sy(traj[0].y)}
                  r={6}
                  fill="var(--c-disturb)"
                  stroke="var(--panel)"
                  strokeWidth={2}
                />
                <circle
                  cx={sx(traj[traj.length - 1].x)}
                  cy={sy(traj[traj.length - 1].y)}
                  r={5}
                  fill="var(--c-measure)"
                  stroke="var(--panel)"
                  strokeWidth={2}
                />
              </>
            )}
            <circle
              cx={W / 2}
              cy={H / 2}
              r={4}
              fill="var(--c-reference)"
              stroke="var(--panel)"
              strokeWidth={1.5}
            />
            <text
              x={W / 2 + 8}
              y={H / 2 - 4}
              fontSize="10"
              fill="var(--c-reference)"
              fontFamily="var(--font-geist-mono)"
            >
              x = 0 (równowaga)
            </text>
            <text
              x={W - 6}
              y={H / 2 - 6}
              fontSize="10"
              textAnchor="end"
              fill="var(--foreground)"
              fontFamily="var(--font-geist-mono)"
            >
              x₁
            </text>
            <text
              x={W / 2 + 6}
              y={14}
              fontSize="10"
              fill="var(--foreground)"
              fontFamily="var(--font-geist-mono)"
            >
              x₂ = ẋ₁
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
