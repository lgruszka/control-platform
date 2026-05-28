"use client";

import { useMemo, useState } from "react";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * Klasyfikator punktów równowagi dla układu 2D:  ẋ = A x.
 * Użytkownik manipuluje śladem (trace = a11 + a22) i wyznacznikiem
 * (det = a11·a22 − a12·a21) macierzy A. Pokazujemy:
 *   - punkt (trace, det) na płaszczyźnie z naniesionymi regionami klasyfikacji
 *   - wartości własne na płaszczyźnie zespolonej
 *   - phase portrait wynikowego układu
 *   - tekstową klasyfikację typu równowagi
 *
 * Macierz A konstruujemy z (trace, det) najprostszym sposobem:
 *   A = [[trace/2, 1], [det − (trace/2)², trace/2]]
 * (dowolna macierz 2×2 z zadanym trace i det — np. forma kompanionowa
 * polynomialu charakterystycznego s² − trace·s + det).
 *
 * Wartości własne: λ = trace/2 ± √(D/4),  D = trace² − 4 det.
 */

type EigenInfo = {
  real: [number, number];
  imag: [number, number];
  isComplex: boolean;
  label: string;
};

function classify(tr: number, det: number): EigenInfo {
  const disc = tr * tr - 4 * det;
  if (Math.abs(det) < 0.01 && Math.abs(tr) < 0.01) {
    return {
      real: [0, 0],
      imag: [0, 0],
      isComplex: false,
      label: "punkt zdegenerowany",
    };
  }
  if (Math.abs(det) < 0.01) {
    // det ≈ 0 — jedna wartość zerowa
    return {
      real: [0, tr],
      imag: [0, 0],
      isComplex: false,
      label: "linia stałych punktów (det = 0)",
    };
  }
  if (disc > 1e-6) {
    // rzeczywiste, różne
    const sqrtD = Math.sqrt(disc);
    const l1 = (tr + sqrtD) / 2;
    const l2 = (tr - sqrtD) / 2;
    if (l1 * l2 < 0) {
      return {
        real: [l1, l2],
        imag: [0, 0],
        isComplex: false,
        label: "siodło (saddle) — niestabilne",
      };
    }
    if (l1 < 0 && l2 < 0) {
      return {
        real: [l1, l2],
        imag: [0, 0],
        isComplex: false,
        label: "węzeł stabilny (stable node)",
      };
    }
    if (l1 > 0 && l2 > 0) {
      return {
        real: [l1, l2],
        imag: [0, 0],
        isComplex: false,
        label: "węzeł niestabilny (unstable node)",
      };
    }
  }
  if (Math.abs(disc) < 1e-6) {
    // podwójna wartość
    const l = tr / 2;
    if (l < 0) {
      return {
        real: [l, l],
        imag: [0, 0],
        isComplex: false,
        label: "węzeł zdegenerowany stabilny",
      };
    }
    return {
      real: [l, l],
      imag: [0, 0],
      isComplex: false,
      label: "węzeł zdegenerowany niestabilny",
    };
  }
  // zespolone
  const real = tr / 2;
  const imag = Math.sqrt(-disc) / 2;
  if (Math.abs(real) < 0.01) {
    return {
      real: [0, 0],
      imag: [imag, -imag],
      isComplex: true,
      label: "centrum (center) — orbity zamknięte",
    };
  }
  if (real < 0) {
    return {
      real: [real, real],
      imag: [imag, -imag],
      isComplex: true,
      label: "ognisko stabilne (stable focus) — spirala do środka",
    };
  }
  return {
    real: [real, real],
    imag: [imag, -imag],
    isComplex: true,
    label: "ognisko niestabilne (unstable focus) — spirala na zewnątrz",
  };
}

// ─── płaszczyzna trace-determinant ──────────────────────────────────────

const TD_W = 360;
const TD_H = 320;
const TD_PAD = 30;
const TR_MIN = -3,
  TR_MAX = 3;
const DET_MIN = -2,
  DET_MAX = 4;

function tdX(tr: number): number {
  return r2(
    TD_PAD + ((tr - TR_MIN) / (TR_MAX - TR_MIN)) * (TD_W - 2 * TD_PAD),
  );
}
function tdY(det: number): number {
  return r2(
    TD_H - TD_PAD - ((det - DET_MIN) / (DET_MAX - DET_MIN)) * (TD_H - 2 * TD_PAD),
  );
}

function TraceDetPlane({
  tr,
  det,
  onChange,
}: {
  tr: number;
  det: number;
  onChange: (tr: number, det: number) => void;
}) {
  // Krzywa parabolic disc = 0 ⇔ det = tr²/4 dzieli węzły od ognisk
  const paraPts: string[] = [];
  for (let t = TR_MIN; t <= TR_MAX; t += 0.1) {
    const d = (t * t) / 4;
    if (d >= DET_MIN && d <= DET_MAX) {
      paraPts.push(`${tdX(t)},${tdY(d)}`);
    }
  }

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * TD_W;
    const y = ((e.clientY - rect.top) / rect.height) * TD_H;
    const newTr =
      TR_MIN + ((x - TD_PAD) / (TD_W - 2 * TD_PAD)) * (TR_MAX - TR_MIN);
    const newDet =
      DET_MIN +
      ((TD_H - TD_PAD - y) / (TD_H - 2 * TD_PAD)) * (DET_MAX - DET_MIN);
    onChange(
      Math.max(TR_MIN, Math.min(TR_MAX, newTr)),
      Math.max(DET_MIN, Math.min(DET_MAX, newDet)),
    );
  };

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${TD_W} ${TD_H}`}
      onClick={handleClick}
      style={{ cursor: "crosshair" }}
      className="block"
    >
      {/* tło z kolorami regionów */}
      <defs>
        <clipPath id="td-plot">
          <rect
            x={TD_PAD}
            y={TD_PAD}
            width={TD_W - 2 * TD_PAD}
            height={TD_H - 2 * TD_PAD}
          />
        </clipPath>
      </defs>

      {/* obszar stabilny (det > 0 AND trace < 0) — lekko zielony */}
      <rect
        x={tdX(TR_MIN)}
        y={tdY(DET_MAX)}
        width={tdX(0) - tdX(TR_MIN)}
        height={tdY(0) - tdY(DET_MAX)}
        fill="#10b98115"
      />

      {/* obszar niestabilny lewy-dół — czerwony */}
      <rect
        x={tdX(TR_MIN)}
        y={tdY(0)}
        width={TD_W - 2 * TD_PAD}
        height={tdY(DET_MIN) - tdY(0)}
        fill="#ef444415"
      />

      {/* obszar niestabilny prawy-góra — czerwony */}
      <rect
        x={tdX(0)}
        y={tdY(DET_MAX)}
        width={tdX(TR_MAX) - tdX(0)}
        height={tdY(0) - tdY(DET_MAX)}
        fill="#ef444415"
      />

      {/* osie */}
      <line
        x1={TD_PAD}
        x2={TD_W - TD_PAD}
        y1={tdY(0)}
        y2={tdY(0)}
        stroke="var(--foreground)"
        strokeWidth={1}
      />
      <line
        x1={tdX(0)}
        x2={tdX(0)}
        y1={TD_PAD}
        y2={TD_H - TD_PAD}
        stroke="var(--foreground)"
        strokeWidth={1}
      />

      {/* parabola disc = 0 */}
      <polyline
        points={paraPts.join(" ")}
        fill="none"
        stroke="var(--c-disturb)"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <text
        x={tdX(2.2)}
        y={tdY(1.5)}
        fontSize="9"
        fill="var(--c-disturb)"
        fontFamily="var(--font-geist-mono)"
      >
        det = trace²/4
      </text>

      {/* etykiety regionów */}
      <text
        x={tdX(-1.5)}
        y={tdY(2.5)}
        fontSize="10"
        fill="var(--c-reference)"
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        stabilne
      </text>
      <text
        x={tdX(-2.2)}
        y={tdY(2.5) + 14}
        fontSize="9"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        węzeł / ognisko
      </text>
      <text
        x={tdX(1.5)}
        y={tdY(2.5)}
        fontSize="10"
        fill="var(--c-error)"
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        niestabilne
      </text>
      <text
        x={tdX(1.2)}
        y={tdY(2.5) + 14}
        fontSize="9"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        węzeł / ognisko
      </text>
      <text
        x={tdX(0.5)}
        y={tdY(-1)}
        fontSize="10"
        fill="var(--c-error)"
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        siodła
      </text>

      {/* aktualny punkt */}
      <circle
        cx={tdX(tr)}
        cy={tdY(det)}
        r={6}
        fill="var(--accent)"
        stroke="var(--panel)"
        strokeWidth={2}
      />

      {/* etykiety osi */}
      <text
        x={TD_W - TD_PAD + 4}
        y={tdY(0) + 3}
        fontSize="10"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
      >
        trace
      </text>
      <text
        x={tdX(0) - 4}
        y={TD_PAD - 4}
        fontSize="10"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
        textAnchor="end"
      >
        det
      </text>
    </svg>
  );
}

// ─── płaszczyzna wartości własnych ───────────────────────────────────────

const EV_W = 280;
const EV_H = 220;
const EV_RANGE = 2.5;

function evX(re: number): number {
  return r2(EV_W / 2 + (re / EV_RANGE) * (EV_W / 2 - 20));
}
function evY(im: number): number {
  return r2(EV_H / 2 - (im / EV_RANGE) * (EV_H / 2 - 20));
}

function EigenvaluePlane({ eigen }: { eigen: EigenInfo }) {
  return (
    <svg width="100%" viewBox={`0 0 ${EV_W} ${EV_H}`} className="block">
      {/* obszar stabilny — lewa półpłaszczyzna na zielono */}
      <rect
        x={0}
        y={0}
        width={EV_W / 2}
        height={EV_H}
        fill="#10b98115"
      />
      <rect
        x={EV_W / 2}
        y={0}
        width={EV_W / 2}
        height={EV_H}
        fill="#ef444415"
      />
      {/* osie */}
      <line
        x1={0}
        x2={EV_W}
        y1={EV_H / 2}
        y2={EV_H / 2}
        stroke="var(--foreground)"
        strokeWidth={1}
      />
      <line
        x1={EV_W / 2}
        x2={EV_W / 2}
        y1={0}
        y2={EV_H}
        stroke="var(--foreground)"
        strokeWidth={1.5}
      />

      {/* siatka */}
      {[-2, -1, 1, 2].map((v) => (
        <g key={`g-${v}`}>
          <line
            x1={evX(v)}
            x2={evX(v)}
            y1={EV_H / 2 - 4}
            y2={EV_H / 2 + 4}
            stroke="var(--foreground)"
            strokeWidth={1}
          />
          <line
            x1={EV_W / 2 - 4}
            x2={EV_W / 2 + 4}
            y1={evY(v)}
            y2={evY(v)}
            stroke="var(--foreground)"
            strokeWidth={1}
          />
        </g>
      ))}

      {/* wartości własne */}
      {[0, 1].map((i) => (
        <g key={`ev-${i}`}>
          <circle
            cx={evX(eigen.real[i])}
            cy={evY(eigen.imag[i])}
            r={6}
            fill={eigen.real[i] < 0 ? "var(--c-reference)" : "var(--c-error)"}
            stroke="var(--panel)"
            strokeWidth={1.5}
          />
        </g>
      ))}

      {/* etykiety osi */}
      <text
        x={EV_W - 4}
        y={EV_H / 2 - 4}
        fontSize="10"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
        textAnchor="end"
      >
        Re(λ)
      </text>
      <text
        x={EV_W / 2 + 4}
        y={10}
        fontSize="10"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
      >
        Im(λ)
      </text>
      <text
        x={EV_W / 4}
        y={EV_H - 6}
        fontSize="9"
        fill="var(--c-reference)"
        fontFamily="var(--font-geist-mono)"
        textAnchor="middle"
      >
        stabilne ◀
      </text>
      <text
        x={(3 * EV_W) / 4}
        y={EV_H - 6}
        fontSize="9"
        fill="var(--c-error)"
        fontFamily="var(--font-geist-mono)"
        textAnchor="middle"
      >
        ▶ niestabilne
      </text>
    </svg>
  );
}

// ─── phase portrait dla zadanej macierzy ────────────────────────────────

const PP_W = 320;
const PP_H = 320;
const PP_RANGE = 2;
const PP_T_MAX = 4;
const PP_DT = 0.02;

function ppX(x: number): number {
  return r2(PP_W / 2 + (x / PP_RANGE) * (PP_W / 2 - 10));
}
function ppY(y: number): number {
  return r2(PP_H / 2 - (y / PP_RANGE) * (PP_H / 2 - 10));
}

function PhasePortraitFromAB(tr: number, det: number) {
  // Macierz A z zadanym trace i det — forma kanoniczna kompanionowa
  // szeregowa: A = [[0, 1], [-det, trace]]. Wielomian char. = s² − tr·s + det.
  const a = 0,
    b = 1,
    c = -det,
    d = tr;

  // Symuluj trajektorie z różnych ICs
  const ics: [number, number][] = [
    [1.5, 1.5],
    [-1.5, 1.5],
    [1.5, -1.5],
    [-1.5, -1.5],
    [1.8, 0],
    [-1.8, 0],
    [0, 1.8],
    [0, -1.8],
    [0.5, 0.5],
    [-0.5, -0.5],
  ];

  return ics.map(([x0, y0]) => {
    const pts: string[] = [];
    let x = x0,
      y = y0;
    for (let i = 0; i < PP_T_MAX / PP_DT; i++) {
      pts.push(`${ppX(x)},${ppY(y)}`);
      const dx = a * x + b * y;
      const dy = c * x + d * y;
      x += dx * PP_DT;
      y += dy * PP_DT;
      // limit wybiegu poza obszar
      if (Math.abs(x) > PP_RANGE * 2 || Math.abs(y) > PP_RANGE * 2) break;
    }
    return pts.join(" ");
  });
}

function PhasePortrait({ tr, det }: { tr: number; det: number }) {
  const trajectories = useMemo(() => PhasePortraitFromAB(tr, det), [tr, det]);
  return (
    <svg width="100%" viewBox={`0 0 ${PP_W} ${PP_H}`} className="block">
      <rect
        x={0}
        y={0}
        width={PP_W}
        height={PP_H}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />
      {/* osie */}
      <line
        x1={0}
        x2={PP_W}
        y1={PP_H / 2}
        y2={PP_H / 2}
        stroke="var(--foreground)"
        strokeOpacity={0.3}
        strokeWidth={1}
      />
      <line
        x1={PP_W / 2}
        x2={PP_W / 2}
        y1={0}
        y2={PP_H}
        stroke="var(--foreground)"
        strokeOpacity={0.3}
        strokeWidth={1}
      />
      {/* trajektorie */}
      {trajectories.map((pts, i) => (
        <polyline
          key={`traj-${i}`}
          points={pts}
          fill="none"
          stroke="var(--c-measure)"
          strokeWidth={1.4}
          strokeOpacity={0.7}
        />
      ))}
      {/* punkt równowagi */}
      <circle
        cx={PP_W / 2}
        cy={PP_H / 2}
        r={5}
        fill="var(--accent)"
        stroke="var(--panel)"
        strokeWidth={2}
      />
      <text
        x={PP_W - 6}
        y={PP_H / 2 - 6}
        fontSize="10"
        fill="var(--foreground)"
        textAnchor="end"
        fontFamily="var(--font-geist-mono)"
      >
        x₁
      </text>
      <text
        x={PP_W / 2 + 6}
        y={12}
        fontSize="10"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
      >
        x₂
      </text>
    </svg>
  );
}

// ─── komponent główny ────────────────────────────────────────────────────

const PRESETS: { label: string; tr: number; det: number }[] = [
  { label: "węzeł stabilny", tr: -2, det: 0.7 },
  { label: "węzeł niestabilny", tr: 2, det: 0.7 },
  { label: "siodło", tr: 0, det: -1 },
  { label: "ognisko stabilne", tr: -1, det: 2 },
  { label: "ognisko niestabilne", tr: 1, det: 2 },
  { label: "centrum", tr: 0, det: 2 },
];

export function EquilibriumClassifier() {
  const [tr, setTr] = useState(-1);
  const [det, setDet] = useState(2);

  const eigen = useMemo(() => classify(tr, det), [tr, det]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              presety
            </div>
            <div className="grid gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setTr(p.tr);
                    setDet(p.det);
                  }}
                  className="text-left text-xs px-2.5 py-1.5 rounded font-mono bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              klasyfikacja
            </div>
            <div className="text-sm font-medium" style={{
              color: eigen.real.every((r) => r < 0)
                ? "var(--c-reference)"
                : eigen.real.some((r) => r > 0)
                  ? "var(--c-error)"
                  : "var(--c-disturb)",
            }}>
              {eigen.label}
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono text-xs pt-2 border-t border-[var(--panel-border)]">
              <span className="text-[var(--muted)]">trace</span>
              <span className="text-right">{tr.toFixed(2)}</span>
              <span className="text-[var(--muted)]">det</span>
              <span className="text-right">{det.toFixed(2)}</span>
              <span className="text-[var(--muted)]">disc</span>
              <span className="text-right">{(tr * tr - 4 * det).toFixed(2)}</span>
              <span className="text-[var(--muted)]">λ₁</span>
              <span className="text-right">
                {eigen.isComplex
                  ? `${eigen.real[0].toFixed(2)} + ${eigen.imag[0].toFixed(2)}i`
                  : eigen.real[0].toFixed(2)}
              </span>
              <span className="text-[var(--muted)]">λ₂</span>
              <span className="text-right">
                {eigen.isComplex
                  ? `${eigen.real[1].toFixed(2)} + ${eigen.imag[1].toFixed(2)}i`
                  : eigen.real[1].toFixed(2)}
              </span>
            </div>
          </div>
          <p className="text-xs text-[var(--muted)] leading-relaxed px-1">
            Klikaj w płaszczyznę trace-det powyżej (lub wybierz preset),
            żeby zmienić macierz A. Phase portrait i wartości własne
            aktualizują się w czasie rzeczywistym.
          </p>
        </div>
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1 px-2">
              płaszczyzna trace-det
            </div>
            <TraceDetPlane
              tr={tr}
              det={det}
              onChange={(t, d) => {
                setTr(t);
                setDet(d);
              }}
            />
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1 px-2">
              wartości własne — płaszczyzna zespolona
            </div>
            <EigenvaluePlane eigen={eigen} />
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-2 sm:col-span-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1 px-2">
              phase portrait — trajektorie w przestrzeni stanu
            </div>
            <PhasePortrait tr={tr} det={det} />
          </div>
        </div>
      </div>
    </div>
  );
}
