"use client";

import { useCallback, useRef, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { SimulationControls } from "./simulation-controls";
import { MSD_DEFAULTS, msdRhs } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { useAnimationFrame } from "@/lib/hooks";
import { r2 } from "@/lib/utils";
import { Math as M } from "@/components/ui/math";

const T_MAX = 12; // s
const REF = 1.0; // m
const KP = 8; // wzmocnienie regulatora P
const D_AMPLITUDE = 3.0; // N — wielkość zaburzenia skokowego
const HISTORY_DT = 0.04;
const SUBSTEP = 0.005; // s — krok RK4 (niezależny od częstotliwości rAF)

type Sample = {
  t: number;
  xOl: number;
  xCl: number;
  uOl: number;
  uCl: number;
};

type SimState = {
  t: number;
  xOl: number;
  xdotOl: number;
  uOl: number;
  xCl: number;
  xdotCl: number;
  uCl: number;
  /** Czas wstrzyknięcia zaburzenia (null = brak). */
  disturbAt: number | null;
  history: Sample[];
};

const initialState = (): SimState => ({
  t: 0,
  xOl: 0,
  xdotOl: 0,
  uOl: MSD_DEFAULTS.k * REF,
  xCl: 0,
  xdotCl: 0,
  uCl: KP * REF + MSD_DEFAULTS.k * REF,
  disturbAt: null,
  history: [
    { t: 0, xOl: 0, xCl: 0, uOl: MSD_DEFAULTS.k * REF, uCl: KP * REF + MSD_DEFAULTS.k * REF },
  ],
});

const dOf = (state: SimState, t: number): number =>
  state.disturbAt !== null && t >= state.disturbAt ? D_AMPLITUDE : 0;

export function OpenVsClosed() {
  const [running, setRunning] = useState(false);
  const [, force] = useState(0);
  const stateRef = useRef<SimState>(initialState());

  const reset = useCallback(() => {
    stateRef.current = initialState();
    setRunning(false);
    force((c) => c + 1);
  }, []);

  const disturb = useCallback(() => {
    const s = stateRef.current;
    if (s.disturbAt !== null || s.t >= T_MAX) return;
    s.disturbAt = s.t;
    force((c) => c + 1);
  }, []);

  const tick = useCallback((dt: number) => {
    if (dt === 0) return;
    const s = stateRef.current;
    if (s.t >= T_MAX) {
      setRunning(false);
      return;
    }
    let remaining = Math.min(dt, T_MAX - s.t);
    const f = msdRhs(MSD_DEFAULTS);
    while (remaining > 0) {
      const sd = Math.min(remaining, SUBSTEP);
      const d = dOf(s, s.t);

      // Open-loop — feedforward dla nominalnego planta, BEZ korekty na podstawie y.
      s.uOl = MSD_DEFAULTS.k * REF;
      const olNew = rk4Step(
        f,
        [s.xOl, s.xdotOl],
        s.uOl + d, // zaburzenie wchodzi razem z u w równaniu plant
        s.t,
        sd,
      );
      s.xOl = olNew[0];
      s.xdotOl = olNew[1];

      // Closed-loop — feedforward + P na bieżącym błędzie y.
      s.uCl = KP * (REF - s.xCl) + MSD_DEFAULTS.k * REF;
      const clNew = rk4Step(
        f,
        [s.xCl, s.xdotCl],
        s.uCl + d,
        s.t,
        sd,
      );
      s.xCl = clNew[0];
      s.xdotCl = clNew[1];

      s.t += sd;
      remaining -= sd;
    }
    const last = s.history[s.history.length - 1];
    if (s.t - last.t >= HISTORY_DT || s.t >= T_MAX) {
      s.history.push({
        t: r2(s.t),
        xOl: s.xOl,
        xCl: s.xCl,
        uOl: s.uOl,
        uCl: s.uCl,
      });
    }
    if (s.t >= T_MAX) setRunning(false);
    force((c) => c + 1);
  }, []);

  useAnimationFrame(tick, running);

  const s = stateRef.current;
  const finished = s.t >= T_MAX;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-stretch">
        <div className="flex-1 min-w-[280px]">
          <SimulationControls
            running={running}
            finished={finished}
            onPlay={() => setRunning(true)}
            onPause={() => setRunning(false)}
            onReset={reset}
            t={s.t}
            tMax={T_MAX}
          />
        </div>
        <button
          onClick={disturb}
          disabled={s.disturbAt !== null || s.t === 0 || finished}
          className="px-4 py-2 rounded text-white text-sm font-mono transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--c-disturb)" }}
        >
          ⚡ wstrzyknij zaburzenie d = {D_AMPLITUDE} N
        </button>
      </div>

      <MSDVisual xOl={s.xOl} xCl={s.xCl} uOl={s.uOl} uCl={s.uCl} />

      <TimeSeriesChart
        series={[
          {
            label: "r (cel)",
            color: "var(--c-reference)",
            data: s.history.map((p) => ({ t: p.t, y: REF })),
            dashed: true,
          },
          {
            label: "x — open-loop",
            color: "var(--c-error)",
            data: s.history.map((p) => ({ t: p.t, y: p.xOl })),
          },
          {
            label: "x — closed-loop (P + ff)",
            color: "var(--c-measure)",
            data: s.history.map((p) => ({ t: p.t, y: p.xCl })),
          },
        ]}
        xRange={[0, T_MAX]}
        yRange={[-0.4, 2.5]}
        xLabel="t [s]"
        yLabel="x [m]"
        annotations={
          s.disturbAt !== null
            ? [
                {
                  type: "vline",
                  x: s.disturbAt,
                  label: `d = ${D_AMPLITUDE} N`,
                  color: "var(--c-disturb)",
                },
              ]
            : []
        }
        height={260}
      />

      <TimeSeriesChart
        series={[
          {
            label: "u — open-loop",
            color: "var(--c-error)",
            data: s.history.map((p) => ({ t: p.t, y: p.uOl })),
          },
          {
            label: "u — closed-loop",
            color: "var(--c-measure)",
            data: s.history.map((p) => ({ t: p.t, y: p.uCl })),
          },
        ]}
        xRange={[0, T_MAX]}
        yRange={[-2, 14]}
        xLabel="t [s]"
        yLabel="u [N]"
        annotations={
          s.disturbAt !== null
            ? [
                {
                  type: "vline",
                  x: s.disturbAt,
                  color: "var(--c-disturb)",
                },
              ]
            : []
        }
        height={180}
      />

      {finished && <Summary s={s} />}
    </div>
  );
}

function Summary({ s }: { s: SimState }) {
  const errOl = REF - s.xOl;
  const errCl = REF - s.xCl;
  const ratio = Math.abs(errOl) / Math.max(1e-6, Math.abs(errCl));
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 space-y-3">
      <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)]">
        Wynik po {T_MAX} s
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs font-mono text-[var(--muted)]">
            <th className="font-normal pb-1">strategia</th>
            <th className="font-normal pb-1 text-right">x(T)</th>
            <th className="font-normal pb-1 text-right">e = r − x</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="py-1">
              <span className="font-medium" style={{ color: "var(--c-error)" }}>
                open-loop
              </span>{" "}
              <span className="text-[var(--muted)] text-xs">(ff bez korekty)</span>
            </td>
            <td className="text-right font-mono">{s.xOl.toFixed(3)} m</td>
            <td className="text-right font-mono">{errOl.toFixed(3)} m</td>
          </tr>
          <tr>
            <td className="py-1">
              <span className="font-medium" style={{ color: "var(--c-measure)" }}>
                closed-loop
              </span>{" "}
              <span className="text-[var(--muted)] text-xs">(ff + P, K_p = {KP})</span>
            </td>
            <td className="text-right font-mono">{s.xCl.toFixed(3)} m</td>
            <td className="text-right font-mono">{errCl.toFixed(3)} m</td>
          </tr>
        </tbody>
      </table>
      <p className="text-sm text-[var(--muted)] leading-relaxed">
        {s.disturbAt === null ? (
          <>
            Bez zaburzenia obie strategie trafiają w cel — feedforward{" "}
            <M tex="u = k r" /> wystarcza, gdy model jest dokładny. Naciśnij{" "}
            „zaburz" w trakcie kolejnego biegu i zobacz, co się stanie.
          </>
        ) : (
          <>
            Po zaburzeniu open-loop dryfuje permanentnie do{" "}
            <M tex={`x_{ss} = (k r + d)/k = ${(REF + D_AMPLITUDE / MSD_DEFAULTS.k).toFixed(2)}`} />{" "}
            — sterowanie nie wie, że <M tex="d" /> w ogóle istnieje. Closed-loop
            ze sprzężeniem P utrzymuje błąd na poziomie{" "}
            <M tex={`e_{ss} = d/(k + K_p) = ${(D_AMPLITUDE / (MSD_DEFAULTS.k + KP)).toFixed(2)}`} />{" "}
            — <strong>{ratio.toFixed(1)}×</strong> mniej. Człon całkujący (PID)
            wyzeruje go całkowicie — to motywacja dla modułu 2.
          </>
        )}
      </p>
    </div>
  );
}

// ─── mini-wizualizacja: dwie ścieżki masa-sprężyna obok siebie ─────────────

const VIS_W = 460;
const VIS_H = 130;
const X_WALL = 24;
const X_MIN = -0.4;
const X_MAX = 2.5;
const SCALE = (VIS_W - X_WALL - 30) / (X_MAX - X_MIN);

function msdX(xVal: number): number {
  return r2(X_WALL + (xVal - X_MIN) * SCALE);
}

function MSDVisual({
  xOl,
  xCl,
  uOl,
  uCl,
}: {
  xOl: number;
  xCl: number;
  uOl: number;
  uCl: number;
}) {
  const yOl = 36;
  const yCl = 92;
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
      <svg width="100%" viewBox={`0 0 ${VIS_W} ${VIS_H}`} className="block">
        {/* tor 1: open-loop */}
        <Track
          y={yOl}
          x={xOl}
          u={uOl}
          label="open-loop"
          color="var(--c-error)"
        />
        {/* tor 2: closed-loop */}
        <Track
          y={yCl}
          x={xCl}
          u={uCl}
          label="closed-loop"
          color="var(--c-measure)"
        />

        {/* znacznik referencji — pionowa linia w x=1 */}
        <line
          x1={msdX(REF)}
          x2={msdX(REF)}
          y1={10}
          y2={VIS_H - 4}
          stroke="var(--c-reference)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text
          x={msdX(REF) + 4}
          y={VIS_H - 6}
          fontSize="9"
          fill="var(--c-reference)"
          fontFamily="var(--font-geist-mono)"
        >
          r = {REF}
        </text>
      </svg>
    </div>
  );
}

function Track({
  y,
  x,
  u,
  label,
  color,
}: {
  y: number;
  x: number;
  u: number;
  label: string;
  color: string;
}) {
  const xMass = msdX(Math.max(X_MIN, Math.min(X_MAX, x)));
  const xWallTop = y - 16;
  const xWallBot = y + 16;

  // sprężyna jako zygzak SVG
  const segs = 10;
  const start = X_WALL + 4;
  const end = xMass - 10;
  const span = Math.max(0, end - start);
  const seg = span / segs;
  const path: string[] = [`M ${start} ${y}`];
  for (let i = 0; i < segs; i++) {
    const xs = start + (i + 0.5) * seg;
    const ys = i % 2 === 0 ? y - 6 : y + 6;
    path.push(`L ${r2(xs)} ${ys}`);
  }
  path.push(`L ${r2(end)} ${y}`);

  // strzałka siły u — długość proporcjonalna do u, w skali ograniczonej
  const arrowLen = Math.max(-32, Math.min(32, u * 2.5));
  const arrowX1 = xMass + (u >= 0 ? 8 : -8);
  const arrowX2 = arrowX1 + arrowLen;
  const arrowDir = arrowLen >= 0 ? 1 : -1;

  return (
    <g>
      {/* ściana */}
      <line
        x1={X_WALL}
        x2={X_WALL}
        y1={xWallTop}
        y2={xWallBot}
        stroke="var(--foreground)"
        strokeWidth={2.5}
      />
      {/* hatching */}
      {[0, 1, 2, 3].map((i) => (
        <line
          key={`hatch-${i}`}
          x1={X_WALL - 6}
          x2={X_WALL}
          y1={xWallTop + i * 8 + 4}
          y2={xWallTop + i * 8 - 2}
          stroke="var(--foreground)"
          strokeWidth={1}
        />
      ))}

      {/* belka podłogi */}
      <line
        x1={X_WALL}
        x2={msdX(X_MAX)}
        y1={y + 16}
        y2={y + 16}
        stroke="var(--panel-border)"
        strokeWidth={1.5}
      />

      {/* sprężyna */}
      <path d={path.join(" ")} fill="none" stroke="var(--foreground)" strokeWidth={1.4} />

      {/* masa */}
      <rect
        x={r2(xMass - 10)}
        y={y - 12}
        width={20}
        height={24}
        fill={color}
        opacity={0.85}
        stroke="var(--foreground)"
        strokeWidth={1.2}
      />

      {/* strzałka siły */}
      {Math.abs(u) > 0.05 && (
        <g>
          <line
            x1={r2(arrowX1)}
            x2={r2(arrowX2)}
            y1={y}
            y2={y}
            stroke="var(--c-control)"
            strokeWidth={2}
          />
          <polygon
            points={`${r2(arrowX2)},${y} ${r2(arrowX2 - 5 * arrowDir)},${y - 3} ${r2(arrowX2 - 5 * arrowDir)},${y + 3}`}
            fill="var(--c-control)"
          />
        </g>
      )}

      {/* etykieta */}
      <text
        x={X_WALL - 4}
        y={y - 22}
        fontSize="10"
        fill={color}
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        {label}
      </text>
      <text
        x={msdX(X_MAX) - 4}
        y={y - 22}
        fontSize="10"
        textAnchor="end"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        x = {x.toFixed(3)} m
      </text>
    </g>
  );
}
