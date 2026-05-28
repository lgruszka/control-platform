"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { discretize } from "@/lib/controllers/mpc";
import {
  kalmanInit,
  kalmanPredict,
  kalmanUpdate,
  type KalmanState,
} from "@/lib/numerics/kalman";
import { createRNG, gaussianNoise } from "@/lib/numerics/random";
import { matVec2, type Mat2, type Vec2 } from "@/lib/numerics/linalg2";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 6;
const DT = 0.05;
const SEED = 42;

// Plant ciągły
const A_CONT: Mat2 = [
  [0, 1],
  [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
];
const B_CONT: Vec2 = [0, 1 / MSD_DEFAULTS.m];
const C: Vec2 = [1, 0]; // mierzymy tylko x₁

type Sample = {
  t: number;
  x1: number;
  x2: number;
  y: number;
  xh1: number;
  xh2: number;
  // elipsa kowariancji: parametry przekształconej elipsy
  ellipse: { rx: number; ry: number; angle: number };
};

/** Wyciąga parametry elipsy z macierzy kowariancji 2D (poziomice gaussowskiej). */
function covarianceEllipse(P: Mat2, scale: number) {
  const a = P[0][0],
    b = P[0][1],
    c = P[1][1];
  const trace = a + c;
  const det = a * c - b * b;
  const disc = Math.sqrt(Math.max(0, (trace / 2) * (trace / 2) - det));
  const lam1 = trace / 2 + disc;
  const lam2 = trace / 2 - disc;
  const rx = scale * Math.sqrt(Math.max(0, lam1));
  const ry = scale * Math.sqrt(Math.max(0, lam2));
  const angle = (Math.atan2(2 * b, a - c) / 2) * (180 / Math.PI);
  return { rx, ry, angle };
}

function simulate(qScale: number, rNoise: number, P0Scale: number) {
  const { Ad, Bd } = discretize(A_CONT, B_CONT, DT);
  // Q i R dla filtra
  const Q: Mat2 = [
    [qScale * 0.001, 0],
    [0, qScale],
  ];
  const R = rNoise * rNoise; // wariancja szumu pomiaru
  const P0: Mat2 = [
    [P0Scale, 0],
    [0, P0Scale],
  ];
  // Plant: prawdziwy stan startuje od [1, 0]; estymata: [0, 0]
  let state: Vec2 = [1, 0];
  let kf: KalmanState = kalmanInit([0, 0], P0);
  const rng = createRNG(SEED);
  const samples: Sample[] = [];
  let t = 0;
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    // pomiar z szumem
    const y = state[0] + gaussianNoise(rng, rNoise);
    // KF: najpierw predict (z u=0), potem update
    let kfP = kalmanPredict(kf, Ad, Bd, 0, Q);
    const upd = kalmanUpdate(kfP, C, y, R);
    kf = { x: upd.x, P: upd.P };
    samples.push({
      t: r2(t),
      x1: r2(state[0]),
      x2: r2(state[1]),
      y: r2(y),
      xh1: r2(kf.x[0]),
      xh2: r2(kf.x[1]),
      ellipse: covarianceEllipse(kf.P, 2), // 2-sigma elipsa
    });
    // plant step (dyskretny, bez szumu procesowego — model nominalny)
    const next = matVec2(Ad, state);
    state = [next[0] + Bd[0] * 0, next[1] + Bd[1] * 0];
    t += DT;
  }
  return samples;
}

const PHASE_W = 360;
const PHASE_H = 280;
const PHASE_X_RANGE: [number, number] = [-1.5, 1.5];
const PHASE_Y_RANGE: [number, number] = [-3, 3];

function phaseX(x: number): number {
  return r2(
    20 +
      ((x - PHASE_X_RANGE[0]) / (PHASE_X_RANGE[1] - PHASE_X_RANGE[0])) *
        (PHASE_W - 40),
  );
}
function phaseY(y: number): number {
  return r2(
    PHASE_H -
      20 -
      ((y - PHASE_Y_RANGE[0]) / (PHASE_Y_RANGE[1] - PHASE_Y_RANGE[0])) *
        (PHASE_H - 40),
  );
}

function PhaseSpaceWithCov({ samples }: { samples: Sample[] }) {
  // Wybieramy 6 momentów do narysowania elips
  const snapshotIdxs = [0, 3, 8, 20, 50, samples.length - 1].filter(
    (i) => i < samples.length,
  );

  const trueTraj = samples.map((s) => `${phaseX(s.x1)},${phaseY(s.x2)}`).join(" ");
  const estTraj = samples.map((s) => `${phaseX(s.xh1)},${phaseY(s.xh2)}`).join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${PHASE_W} ${PHASE_H}`} className="block">
      <rect
        x={0}
        y={0}
        width={PHASE_W}
        height={PHASE_H}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />
      {/* osie */}
      <line
        x1={phaseX(0)}
        x2={phaseX(0)}
        y1={20}
        y2={PHASE_H - 20}
        stroke="var(--foreground)"
        strokeOpacity={0.25}
      />
      <line
        x1={20}
        x2={PHASE_W - 20}
        y1={phaseY(0)}
        y2={phaseY(0)}
        stroke="var(--foreground)"
        strokeOpacity={0.25}
      />
      {/* trajektoria rzeczywista */}
      <polyline
        points={trueTraj}
        fill="none"
        stroke="var(--c-measure)"
        strokeWidth={2}
      />
      {/* trajektoria estymowana */}
      <polyline
        points={estTraj}
        fill="none"
        stroke="var(--c-error)"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {/* elipsy kowariancji w wybranych momentach */}
      {snapshotIdxs.map((idx) => {
        const s = samples[idx];
        const cx = phaseX(s.xh1);
        const cy = phaseY(s.xh2);
        // rx i ry w jednostkach stanu — trzeba przeskalować do pikseli
        const rxPx =
          (s.ellipse.rx / (PHASE_X_RANGE[1] - PHASE_X_RANGE[0])) *
          (PHASE_W - 40);
        const ryPx =
          (s.ellipse.ry / (PHASE_Y_RANGE[1] - PHASE_Y_RANGE[0])) *
          (PHASE_H - 40);
        return (
          <g key={`ell-${idx}`} transform={`rotate(${s.ellipse.angle}, ${cx}, ${cy})`}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={r2(rxPx)}
              ry={r2(ryPx)}
              fill="var(--c-error)"
              fillOpacity={0.08}
              stroke="var(--c-error)"
              strokeWidth={1}
              strokeOpacity={0.5}
            />
          </g>
        );
      })}
      {/* etykiety osi */}
      <text x={PHASE_W - 4} y={phaseY(0) - 4} fontSize="10" textAnchor="end" fill="var(--muted)" fontFamily="var(--font-geist-mono)">
        x₁
      </text>
      <text x={phaseX(0) + 6} y={28} fontSize="10" fill="var(--muted)" fontFamily="var(--font-geist-mono)">
        x₂
      </text>
    </svg>
  );
}

export function KalmanDemo() {
  const [qScale, setQScale] = useState(0.01);
  const [rNoise, setRNoise] = useState(0.1);
  const [P0Scale, setP0Scale] = useState(1);

  const samples = useMemo(
    () => simulate(qScale, rNoise, P0Scale),
    [qScale, rNoise, P0Scale],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry filtra"
            params={[
              {
                name: "qScale",
                label: "Q (zaufanie do modelu)",
                min: 0.001,
                max: 0.5,
                step: 0.005,
                value: qScale,
                onChange: setQScale,
                precision: 3,
              },
              {
                name: "rNoise",
                label: "σ pomiaru (szum)",
                min: 0.01,
                max: 0.5,
                step: 0.01,
                value: rNoise,
                onChange: setRNoise,
                precision: 2,
              },
              {
                name: "P0Scale",
                label: "P₀ (początkowa niepewność)",
                min: 0.1,
                max: 5,
                step: 0.1,
                value: P0Scale,
                onChange: setP0Scale,
                precision: 1,
              },
            ]}
            onReset={() => {
              setQScale(0.01);
              setRNoise(0.1);
              setP0Scale(1);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            <p>
              <strong>Q</strong> = wariancja szumu procesowego.{" "}
              <em>Małe Q</em> → filtr ufa modelowi, ignoruje pomiary z dużym
              opóźnieniem. <em>Duże Q</em> → filtr ufa pomiarom, szybko reaguje
              ale jest hałaśliwy.
            </p>
            <p className="mt-2">
              <strong>σ_y</strong> = standardowe odchylenie szumu pomiaru.
              Wpływa na <M tex="R" /> i decyduje, jak bardzo filtr „ucina"
              każdy pomiar.
            </p>
            <p className="mt-2">
              <strong>P₀</strong> = początkowa pewność estymacji. Duże =
              filtr „nie wie" gdzie jesteśmy, agresywnie korzysta z
              pierwszych pomiarów.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "x₁ (rzeczywista)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: s.x1 })),
              },
              {
                label: "y (pomiar z szumem)",
                color: "var(--c-disturb)",
                data: samples.map((s) => ({ t: s.t, y: s.y })),
              },
              {
                label: "x̂₁ (Kalman)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.xh1 })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-1.5, 1.8]}
            xLabel="t [s]"
            yLabel="x₁ (pozycja)"
            height={180}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1">
              przestrzeń stanu z elipsami kowariancji 2σ
            </div>
            <PhaseSpaceWithCov samples={samples} />
            <div className="text-[10px] text-[var(--muted)] mt-1 leading-snug">
              <span style={{ color: "var(--c-measure)" }}>■</span> trajektoria
              rzeczywista, <span style={{ color: "var(--c-error)" }}>■</span>{" "}
              estymata Kalmana, <span style={{ color: "var(--c-error)" }}>○</span>{" "}
              elipsy kowariancji w wybranych chwilach — kurczą się w czasie
              jak filtr „uczy się" pomiarów.
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Filtr Kalmana</strong> = obserwator z formalną gwarancją
          optymalności pod szumem gaussowskim. Utrzymuje nie tylko
          estymatę średnią <M tex="\hat x" />, ale też{" "}
          <strong>kowariancję</strong> <M tex="P" /> — miarę pewności
          estymaty. Elipsy w przestrzeni stanu to poziomice rozkładu
          gaussa <M tex="N(\hat x, P)" />.
        </p>
        <MathBlock tex="\underbrace{\hat x \leftarrow A\hat x + Bu, \;\; P \leftarrow APA^T + Q}_{\text{predict}}, \qquad \underbrace{K = PC^T(CPC^T + R)^{-1}, \;\; \hat x \leftarrow \hat x + K(y - C\hat x), \;\; P \leftarrow (I - KC)P}_{\text{update}}" />
        <p>
          Wzmocnienie Kalmana <M tex="K" /> jest <em>optymalnym
          kompromisem</em> między zaufaniem do modelu (Q) a pomiarów (R).
          Jeśli pomiary są bardzo dokładne (R małe), <M tex="K" /> rośnie i
          estymata szybko trafia w pomiary. Jeśli pomiary szumowe (R duże),{" "}
          <M tex="K" /> maleje i filtr „ignoruje" hałas.
        </p>
        <p>
          <strong>Elipsy kurczą się w czasie</strong> = pewność rośnie. Po
          kilku pomiarach filtr „odkrył" prawdziwy stan i jego rozkład jest
          bardzo zlokalizowany. Dla układu stabilnego (jak nasz MSD)
          kowariancja P osiąga stan ustalony — to jest tzw.{" "}
          <em>steady-state Kalman filter</em>, z gainem K przedrobionym
          offline.
        </p>
      </div>
    </div>
  );
}
