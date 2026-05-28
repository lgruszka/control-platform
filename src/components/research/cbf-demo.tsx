"use client";

import { useMemo, useState } from "react";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const W = 480;
const H = 360;
const DT = 0.02;
const T_MAX = 10;

/**
 * CBF demo — point mass w 2D z bezpiecznym obszarem |x| < 1.5.
 * Nominalna polityka chce x → 2 (poza obszarem).
 * CBF modyfikuje sterowanie tak, by nie wyjść z obszaru.
 */

function simulate(x0: number, y0: number, useCBF: boolean) {
  let x = x0;
  let y = y0;
  const target = { x: 2.5, y: 0 };
  const obstacle = { cx: 0.5, cy: 0, r: 0.7 };
  const samples: { x: number; y: number; t: number }[] = [];
  let t = 0;
  for (let i = 0; i <= T_MAX / DT; i++) {
    samples.push({ x: r2(x), y: r2(y), t: r2(t) });
    // nominalna polityka: gradient descent do celu
    let ux = target.x - x;
    let uy = target.y - y;
    const speed = Math.sqrt(ux * ux + uy * uy);
    if (speed > 1) {
      ux /= speed;
      uy /= speed;
    }
    if (useCBF) {
      // CBF: h(x, y) = (x - cx)² + (y - cy)² - r² > 0 (poza przeszkodą)
      // dla bezpieczeństwa: ḣ + α·h ≥ 0
      const dx = x - obstacle.cx;
      const dy = y - obstacle.cy;
      const h = dx * dx + dy * dy - obstacle.r * obstacle.r;
      const grad_h_x = 2 * dx;
      const grad_h_y = 2 * dy;
      const alpha = 5;
      // ḣ = grad_h · u = grad_h_x · ux + grad_h_y · uy
      const hDot = grad_h_x * ux + grad_h_y * uy;
      const constraint = hDot + alpha * h;
      if (constraint < 0) {
        // popraw u przez projekcję QP: min ||u - u_nom||² s.t. grad_h · u + α h ≥ 0
        // analityczne rozwiązanie: u = u_nom + λ · grad_h, gdzie λ = -(grad_h·u_nom + αh)/||grad_h||²
        const gradNormSq = grad_h_x * grad_h_x + grad_h_y * grad_h_y;
        const lambda = -constraint / gradNormSq;
        ux += lambda * grad_h_x;
        uy += lambda * grad_h_y;
      }
    }
    x += ux * DT;
    y += uy * DT;
    t += DT;
  }
  return samples;
}

const PAD = 30;
function sx(v: number): number {
  return r2(W / 2 + v * ((W - 2 * PAD) / 6));
}
function sy(v: number): number {
  return r2(H / 2 - v * ((H - 2 * PAD) / 4.5));
}

export function CBFDemo() {
  const [useCBF, setUseCBF] = useState(true);
  const [x0, setX0] = useState(-2);

  const trajWith = useMemo(() => simulate(x0, 0, true), [x0]);
  const trajWithout = useMemo(() => simulate(x0, 0, false), [x0]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => setUseCBF(!useCBF)}
          className={`text-xs px-3 py-1 rounded font-mono ${
            useCBF
              ? "bg-[var(--c-reference)] text-white"
              : "bg-[var(--c-error)] text-white"
          }`}
        >
          {useCBF ? "✓ CBF aktywne" : "✗ CBF wyłączone"}
        </button>
        <ParameterSliders
          title=""
          params={[
            {
              name: "x0",
              label: "x_0 (start x)",
              min: -2.5,
              max: 2.5,
              step: 0.1,
              value: x0,
              onChange: setX0,
              precision: 1,
            },
          ]}
        />
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
        <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
          <rect
            x={0}
            y={0}
            width={W}
            height={H}
            fill="var(--code-bg)"
            stroke="var(--panel-border)"
          />
          {/* przeszkoda */}
          <circle
            cx={sx(0.5)}
            cy={sy(0)}
            r={(0.7 * (W - 2 * PAD)) / 6}
            fill="var(--c-error)"
            opacity={0.3}
            stroke="var(--c-error)"
            strokeDasharray="4 3"
          />
          <text
            x={sx(0.5)}
            y={sy(0)}
            fontSize="10"
            textAnchor="middle"
            fill="var(--c-error)"
            fontFamily="var(--font-geist-mono)"
          >
            UNSAFE
          </text>
          {/* cel */}
          <circle cx={sx(2.5)} cy={sy(0)} r={5} fill="var(--c-reference)" />
          <text
            x={sx(2.5) + 8}
            y={sy(0) + 4}
            fontSize="10"
            fill="var(--c-reference)"
            fontFamily="var(--font-geist-mono)"
          >
            cel
          </text>
          {/* trajektorie */}
          <polyline
            points={trajWithout
              .map((s) => `${sx(s.x)},${sy(s.y)}`)
              .join(" ")}
            fill="none"
            stroke="var(--c-error)"
            strokeWidth={2}
            strokeDasharray="3 3"
            opacity={0.7}
          />
          <polyline
            points={trajWith
              .map((s) => `${sx(s.x)},${sy(s.y)}`)
              .join(" ")}
            fill="none"
            stroke="var(--c-measure)"
            strokeWidth={2}
          />
          {/* start */}
          <circle cx={sx(x0)} cy={sy(0)} r={5} fill="var(--c-disturb)" />
          <text
            x={sx(x0) - 6}
            y={sy(0) - 8}
            fontSize="10"
            textAnchor="end"
            fill="var(--c-disturb)"
            fontFamily="var(--font-geist-mono)"
          >
            start
          </text>

          <text x={W - 8} y={H - 6} fontSize="9" textAnchor="end" fill="var(--muted)" fontFamily="var(--font-geist-mono)">
            <tspan fill="var(--c-error)">— — — bez CBF (przechodzi przez UNSAFE)</tspan>
            {"     "}
            <tspan fill="var(--c-measure)">— z CBF (omija)</tspan>
          </text>
        </svg>
      </div>
    </div>
  );
}
