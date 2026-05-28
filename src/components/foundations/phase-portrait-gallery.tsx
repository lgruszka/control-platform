"use client";

import { r2 } from "@/lib/utils";

/**
 * Galeria 6 klasycznych typów punktów równowagi 2D: dla każdego pokazujemy
 * trajektorie i etykiety. Statyczne, generowane na module load.
 */

type System = {
  key: string;
  name: string;
  tr: number;
  det: number;
  // macierz A = [[a, b], [c, d]]
  A: [[number, number], [number, number]];
  color: string;
  desc: string;
};

const SYSTEMS: System[] = [
  {
    key: "stable-node",
    name: "węzeł stabilny",
    tr: -3,
    det: 2,
    A: [
      [-1, 0],
      [0, -2],
    ],
    color: "var(--c-reference)",
    desc: "λ₁, λ₂ < 0 (rzeczywiste). Trajektorie zbiegają wprost do origin.",
  },
  {
    key: "stable-focus",
    name: "ognisko stabilne",
    tr: -1,
    det: 2,
    A: [
      [-0.5, -1.3],
      [1, -0.5],
    ],
    color: "var(--c-reference)",
    desc: "λ = α ± βi, α < 0. Spirala do środka — oscylacje wygasające.",
  },
  {
    key: "center",
    name: "centrum",
    tr: 0,
    det: 2,
    A: [
      [0, -1.4],
      [1, 0],
    ],
    color: "var(--c-disturb)",
    desc: "λ = ±βi. Orbity zamknięte — wahania bez tłumienia.",
  },
  {
    key: "unstable-node",
    name: "węzeł niestabilny",
    tr: 3,
    det: 2,
    A: [
      [1, 0],
      [0, 2],
    ],
    color: "var(--c-error)",
    desc: "λ₁, λ₂ > 0. Trajektorie uciekają wprost od origin.",
  },
  {
    key: "unstable-focus",
    name: "ognisko niestabilne",
    tr: 1,
    det: 2,
    A: [
      [0.5, -1.3],
      [1, 0.5],
    ],
    color: "var(--c-error)",
    desc: "λ = α ± βi, α > 0. Spirala na zewnątrz — oscylacje narastające.",
  },
  {
    key: "saddle",
    name: "siodło (saddle)",
    tr: 0,
    det: -1,
    A: [
      [1, 0],
      [0, -1],
    ],
    color: "var(--c-error)",
    desc: "λ₁ > 0, λ₂ < 0. Niestabilne — wzdłuż jednej osi przyciąga, wzdłuż drugiej odpycha.",
  },
];

const W = 220;
const H = 200;
const RANGE = 2;

function sx(x: number): number {
  return r2(W / 2 + (x / RANGE) * (W / 2 - 8));
}
function sy(y: number): number {
  return r2(H / 2 - (y / RANGE) * (H / 2 - 8));
}

function simulateTrajectory(
  A: [[number, number], [number, number]],
  x0: number,
  y0: number,
  T_MAX = 3,
  DT = 0.02,
): string {
  const pts: string[] = [];
  let x = x0,
    y = y0;
  const steps = T_MAX / DT;
  for (let i = 0; i < steps; i++) {
    pts.push(`${sx(x)},${sy(y)}`);
    const dx = A[0][0] * x + A[0][1] * y;
    const dy = A[1][0] * x + A[1][1] * y;
    x += dx * DT;
    y += dy * DT;
    if (Math.abs(x) > RANGE * 1.5 || Math.abs(y) > RANGE * 1.5) break;
  }
  return pts.join(" ");
}

function simulateBackward(
  A: [[number, number], [number, number]],
  x0: number,
  y0: number,
  T_MAX = 1.5,
  DT = 0.02,
): string {
  // dla węzła/ogniska niestabilnego — symulujemy „do tyłu" żeby zobaczyć
  // jak trajektoria wchodzi w okolicę origin
  const pts: string[] = [];
  let x = x0,
    y = y0;
  const steps = T_MAX / DT;
  for (let i = 0; i < steps; i++) {
    pts.push(`${sx(x)},${sy(y)}`);
    const dx = A[0][0] * x + A[0][1] * y;
    const dy = A[1][0] * x + A[1][1] * y;
    x -= dx * DT;
    y -= dy * DT;
    if (Math.abs(x) > RANGE * 1.5 || Math.abs(y) > RANGE * 1.5) break;
  }
  return pts.join(" ");
}

function MiniPhasePortrait({ s }: { s: System }) {
  // Generuj trajektorie z siatki ICs
  const ICs: [number, number][] = [
    [1.5, 1.5],
    [-1.5, 1.5],
    [1.5, -1.5],
    [-1.5, -1.5],
    [1.8, 0],
    [-1.8, 0],
    [0, 1.8],
    [0, -1.8],
    [0.8, 0.4],
    [-0.8, -0.4],
    [0.4, 0.8],
    [-0.4, -0.8],
  ];

  // dla niestabilnych — używamy forward i też backward żeby zobaczyć wokół 0
  const isUnstable =
    s.A[0][0] + s.A[1][1] > 0 ||
    s.A[0][0] * s.A[1][1] - s.A[0][1] * s.A[1][0] < 0;
  const isCenter = s.tr === 0 && s.det > 0;

  const trajectories = ICs.map((ic) => simulateTrajectory(s.A, ic[0], ic[1]));
  const backward =
    isUnstable && !isCenter
      ? ICs.map((ic) => simulateBackward(s.A, ic[0] * 0.5, ic[1] * 0.5))
      : [];

  return (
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
      {/* trajektorie forward */}
      {trajectories.map((t, i) => (
        <polyline
          key={`tf-${i}`}
          points={t}
          fill="none"
          stroke={s.color}
          strokeWidth={1.2}
          strokeOpacity={0.75}
        />
      ))}
      {/* trajektorie backward (dla niestabilnych — pokazują „skąd przyszło") */}
      {backward.map((t, i) => (
        <polyline
          key={`tb-${i}`}
          points={t}
          fill="none"
          stroke={s.color}
          strokeWidth={1.0}
          strokeOpacity={0.35}
          strokeDasharray="2 2"
        />
      ))}
      {/* punkt równowagi */}
      <circle
        cx={W / 2}
        cy={H / 2}
        r={4}
        fill="var(--accent)"
        stroke="var(--panel)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

export function PhasePortraitGallery() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {SYSTEMS.map((s) => (
        <div
          key={s.key}
          className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-[var(--panel-border)]">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xs" style={{ color: s.color }}>
                {s.name}
              </span>
            </div>
            <div className="text-[10px] font-mono text-[var(--muted)] mt-0.5">
              trace = {s.tr.toFixed(1)} · det = {s.det.toFixed(1)}
            </div>
          </div>
          <div className="p-2">
            <MiniPhasePortrait s={s} />
          </div>
          <div className="px-3 pb-3 text-xs text-[var(--muted)] leading-snug">
            {s.desc}
          </div>
        </div>
      ))}
    </div>
  );
}
