"use client";

import { useCallback, useRef, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { SimulationControls } from "./simulation-controls";
import {
  TANK_DEFAULTS,
  tankCoefficient,
  tankRhs,
} from "@/lib/plants/tank";
import { eulerStep } from "@/lib/numerics/euler";
import { useAnimationFrame } from "@/lib/hooks";
import { Math as M } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 30; // sekund
const H_TARGET = 0.5; // m
const H0 = 0.5; // m — start dokładnie na referencji
const TOL = 0.05; // ±5 cm
const HISTORY_DT = 0.05; // sub-sample co 50 ms żeby wykres nie miał 1800 punktów
const Q_MAX = 0.1; // maksymalny dopływ [m³/s]
/** Wartość referencyjna dobrze dostrojonego PID dla porównania (CLAUDE.md § 5). */
const PID_BASELINE_IAE = 0.21;

type Sample = { t: number; h: number; q: number; c: number };

type SimState = {
  t: number;
  h: number;
  iae: number;
  history: Sample[];
};

const initialState = (): SimState => ({
  t: 0,
  h: H0,
  iae: 0,
  history: [
    { t: 0, h: H0, q: 0.035, c: TANK_DEFAULTS.cBase },
  ],
});

export function ManualTank() {
  const [qIn, setQIn] = useState(0.035);
  const [running, setRunning] = useState(false);
  const [, force] = useState(0);

  const stateRef = useRef<SimState>(initialState());
  const qInRef = useRef(qIn);
  qInRef.current = qIn;

  const reset = useCallback(() => {
    stateRef.current = initialState();
    setQIn(0.035);
    setRunning(false);
    force((c) => c + 1);
  }, []);

  const tick = useCallback((dt: number) => {
    if (dt === 0) return;
    const s = stateRef.current;
    if (s.t >= T_MAX) {
      setRunning(false);
      return;
    }
    const stepDt = Math.min(dt, T_MAX - s.t);
    const f = tankRhs(TANK_DEFAULTS);
    const xNew = eulerStep(f, [s.h], qInRef.current, s.t, stepDt);
    s.h = Math.max(0, xNew[0]);
    s.iae += Math.abs(s.h - H_TARGET) * stepDt;
    s.t += stepDt;
    const last = s.history[s.history.length - 1];
    if (s.t - last.t >= HISTORY_DT || s.t >= T_MAX) {
      s.history.push({
        t: r2(s.t),
        h: s.h,
        q: qInRef.current,
        c: tankCoefficient(TANK_DEFAULTS, s.t),
      });
    }
    if (s.t >= T_MAX) {
      setRunning(false);
    }
    force((c) => c + 1);
  }, []);

  useAnimationFrame(tick, running);

  const s = stateRef.current;
  const finished = s.t >= T_MAX;
  const inTolerance = Math.abs(s.h - H_TARGET) < TOL;

  return (
    <div className="space-y-4">
      <SimulationControls
        running={running}
        finished={finished}
        onPlay={() => setRunning(true)}
        onPause={() => setRunning(false)}
        onReset={reset}
        t={s.t}
        tMax={T_MAX}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 flex flex-col gap-3">
          <TankVisual h={s.h} qIn={qIn} hTarget={H_TARGET} inTolerance={inTolerance} />
          <ParameterSliders
            title="sterowanie ręczne"
            params={[
              {
                name: "q_in",
                label: "q_in (dopływ)",
                unit: "m³/s",
                min: 0,
                max: Q_MAX,
                step: 0.001,
                precision: 3,
                value: qIn,
                onChange: setQIn,
              },
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "h (poziom)",
                color: "var(--c-measure)",
                data: s.history.map((p) => ({ t: p.t, y: p.h })),
              },
              {
                label: "q_in (sterowanie)",
                color: "var(--c-control)",
                data: s.history.map((p) => ({ t: p.t, y: p.q })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[0, 1]}
            xLabel="t [s]"
            yLabel="h [m]   ·   q_in [m³/s]"
            annotations={[
              {
                type: "hband",
                y: [H_TARGET - TOL, H_TARGET + TOL],
                color: "var(--c-reference)",
              },
              {
                type: "hline",
                y: H_TARGET,
                label: `r = ${H_TARGET}`,
                color: "var(--c-reference)",
              },
            ]}
          />
          <p className="mt-2 text-xs text-[var(--muted)] leading-relaxed">
            <strong>Cel:</strong> utrzymaj poziom <M tex="h" /> w paśmie{" "}
            <M tex="0.45 \le h \le 0.55" /> m przez{" "}
            <M tex="T = 30" /> s, regulując ręcznie dopływ <M tex="q_{in}" />.
            Wewnątrz zbiornika kryje się zaburzenie:{" "}
            <M tex="c(t) = c_0 + c_1\sin(\omega t)" /> — współczynnik wypływu
            zmienia się powoli, a Ty nie wiesz jak. Po 30 s ujawnimy{" "}
            <M tex="\mathrm{IAE} = \int_0^T |h - r|\, dt" /> i porównamy z
            wynikiem PID dostrojonego pod ten sam plant.
          </p>
        </div>
      </div>

      {finished && <Result iae={s.iae} />}
    </div>
  );
}

function Result({ iae }: { iae: number }) {
  const ratio = iae / PID_BASELINE_IAE;
  const winning = iae < PID_BASELINE_IAE * 1.5;
  return (
    <div
      className={`rounded-lg border px-4 py-3 ${
        winning
          ? "border-[var(--c-reference)] bg-[var(--c-reference)]/10"
          : "border-[var(--panel-border)] bg-[var(--accent-muted)]"
      }`}
    >
      <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
        Wynik
      </div>
      <p className="text-sm">
        Twoje <M tex="\mathrm{IAE} = \int_0^{T} |h(t) - r|\, dt" /> wynosi{" "}
        <strong>{iae.toFixed(3)}</strong> m·s. Referencja: regulator{" "}
        <strong>PID</strong> dostrojony ręcznie (Kp = 4, Ki = 1.2) na
        identycznym scenariuszu zaburzenia osiąga{" "}
        <strong>IAE ≈ {PID_BASELINE_IAE.toFixed(2)}</strong> m·s — czyli{" "}
        <strong>{ratio.toFixed(1)}×</strong> lepiej od ręki.
      </p>
      <p className="text-sm mt-2 text-[var(--muted)] leading-relaxed">
        Dlaczego student zawsze przegrywa? Człowiek ma pasmo decyzyjne
        rzędu 1–3 Hz, a zaburzenie ma częstotliwość 0.4 rad/s ≈ 0.06 Hz —
        teoretycznie powolne, ale niewidoczne (nie wiesz <em>jaki</em> jest
        wypływ, tylko widzisz skutek). PID widzi błąd <em>natychmiast</em>{" "}
        przy paśmie ograniczonym jedynie szybkością aktuatora i fazą próbnika.
        Ta różnica — informacja vs spóźnienie — jest tym, czego ten kurs
        uczy formalnie.
      </p>
    </div>
  );
}

function TankVisual({
  h,
  qIn,
  hTarget,
  inTolerance,
}: {
  h: number;
  qIn: number;
  hTarget: number;
  inTolerance: boolean;
}) {
  const W = 220;
  const H = 280;
  const tankX = 60;
  const tankY = 30;
  const tankW = 100;
  const tankH = 220;
  const waterH = Math.max(0, Math.min(tankH, h * tankH));
  const waterY = tankY + tankH - waterH;
  const targetY = tankY + tankH - hTarget * tankH;
  // animowany strumień dopływu — szerokość proporcjonalna do qIn
  const streamW = r2(2 + (qIn / Q_MAX) * 14);
  const streamX = tankX + tankW / 2;
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
        {/* dopływ */}
        <rect
          x={streamX - streamW / 2}
          y={4}
          width={streamW}
          height={tankY - 4}
          fill="var(--c-control)"
          opacity={0.7}
        />
        <text
          x={streamX + streamW / 2 + 6}
          y={18}
          fontSize="10"
          fill="var(--c-control)"
          fontFamily="var(--font-geist-mono)"
        >
          q_in
        </text>

        {/* zbiornik */}
        <rect
          x={tankX}
          y={tankY}
          width={tankW}
          height={tankH}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={2}
        />

        {/* woda */}
        <rect
          x={r2(tankX + 1)}
          y={r2(waterY)}
          width={tankW - 2}
          height={r2(waterH)}
          fill="var(--c-measure)"
          opacity={0.45}
        />
        <line
          x1={tankX}
          x2={tankX + tankW}
          y1={r2(waterY)}
          y2={r2(waterY)}
          stroke="var(--c-measure)"
          strokeWidth={2}
        />

        {/* referencja */}
        <line
          x1={tankX - 12}
          x2={tankX + tankW + 12}
          y1={r2(targetY)}
          y2={r2(targetY)}
          stroke="var(--c-reference)"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        <text
          x={tankX + tankW + 14}
          y={r2(targetY) + 4}
          fontSize="10"
          fill="var(--c-reference)"
          fontFamily="var(--font-geist-mono)"
        >
          r = {hTarget}
        </text>

        {/* wypływ */}
        <rect
          x={tankX + tankW - 4}
          y={tankY + tankH}
          width={28}
          height={6}
          fill="var(--foreground)"
          opacity={0.5}
        />

        {/* etykieta poziomu */}
        <text
          x={tankX + tankW / 2}
          y={tankY + tankH + 22}
          fontSize="11"
          textAnchor="middle"
          fill={inTolerance ? "var(--c-reference)" : "var(--foreground)"}
          fontFamily="var(--font-geist-mono)"
          fontWeight="600"
        >
          h = {h.toFixed(3)} m
        </text>
      </svg>
    </div>
  );
}
