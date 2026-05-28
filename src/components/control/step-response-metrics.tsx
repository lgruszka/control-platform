"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart, type Annotation } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { MSD_DEFAULTS, msdRhs } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { r2 } from "@/lib/utils";
import { Math as M } from "@/components/ui/math";

const T_MAX = 6; // s
const DT = 0.005; // s — krok RK4
const REF = 1.0; // m
/** ±2 % referencji — pasmo tolerancji dla czasu ustalania. */
const TOL = 0.02;

type Sample = { t: number; x: number; e: number; u: number };

type Metrics = {
  riseTime: number | null;
  t10: number | null;
  t90: number | null;
  settlingTime: number | null;
  overshootPct: number;
  peak: { t: number; x: number };
  iae: number;
  ess: number;
  uMax: number;
};

/**
 * Symulacja deterministyczna — pełna trajektoria liczy się od zera przy
 * każdej zmianie parametru. ~1200 kroków RK4, ~3 ms na call w typowej
 * przeglądarce, więc slider działa płynnie.
 */
function simulate(Kp: number, c: number): {
  samples: Sample[];
  metrics: Metrics;
} {
  const params = { ...MSD_DEFAULTS, c };
  const f = msdRhs(params);
  const samples: Sample[] = [];
  let x = 0;
  let xdot = 0;
  let t = 0;
  let iae = 0;
  let uMax = 0;

  const steps = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= steps; i++) {
    const e = REF - x;
    const u = Kp * e + params.k * REF;
    samples.push({ t: r2(t), x: r2(x), e: r2(e), u: r2(u) });
    iae += Math.abs(e) * DT;
    if (Math.abs(u) > uMax) uMax = Math.abs(u);
    if (i < steps) {
      const next = rk4Step(f, [x, xdot], u, t, DT);
      x = next[0];
      xdot = next[1];
      t += DT;
    }
  }

  // Rise time: pierwszy moment przekroczenia 90 % po pierwszym 10 %.
  let t10: number | null = null;
  let t90: number | null = null;
  let peak = { t: 0, x: 0 };
  for (const s of samples) {
    if (t10 === null && s.x >= 0.1 * REF) t10 = s.t;
    if (t10 !== null && t90 === null && s.x >= 0.9 * REF) t90 = s.t;
    if (s.x > peak.x) peak = { t: s.t, x: s.x };
  }
  const riseTime =
    t10 !== null && t90 !== null ? t90 - t10 : null;

  // Settling time: ostatni moment, w którym |e| przekraczał próg, +1 krok.
  let settlingTime: number | null = null;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (Math.abs(samples[i].e) > TOL * REF) {
      settlingTime = i + 1 < samples.length ? samples[i + 1].t : null;
      break;
    }
  }
  // Edge case: trajektoria nigdy nie wyszła z tolerancji (np. K_p ogromne).
  if (
    settlingTime === null &&
    samples.length > 0 &&
    Math.abs(samples[samples.length - 1].e) <= TOL * REF
  ) {
    settlingTime = 0;
  }

  const overshootPct =
    peak.x > REF ? ((peak.x - REF) / REF) * 100 : 0;
  const ess = REF - samples[samples.length - 1].x;

  return {
    samples,
    metrics: {
      riseTime,
      t10,
      t90,
      settlingTime,
      overshootPct,
      peak,
      iae,
      ess,
      uMax,
    },
  };
}

export function StepResponseMetrics() {
  const [Kp, setKp] = useState(8);
  const [c, setC] = useState(MSD_DEFAULTS.c);

  const { samples, metrics } = useMemo(() => simulate(Kp, c), [Kp, c]);

  const reset = () => {
    setKp(8);
    setC(MSD_DEFAULTS.c);
  };

  const annotations: Annotation[] = [
    {
      type: "hband",
      y: [REF * (1 - TOL), REF * (1 + TOL)],
      color: "var(--c-reference)",
    },
  ];
  if (metrics.t90 !== null) {
    annotations.push({
      type: "vline",
      x: metrics.t90,
      label: "t_r (90%)",
      color: "var(--c-measure)",
    });
  }
  if (metrics.settlingTime !== null && metrics.settlingTime > 0.1) {
    annotations.push({
      type: "vline",
      x: metrics.settlingTime,
      label: "t_s",
      color: "var(--c-control)",
    });
  }
  if (metrics.overshootPct > 0.5) {
    annotations.push({
      type: "vline",
      x: metrics.peak.t,
      label: `M_p = ${metrics.overshootPct.toFixed(1)}%`,
      color: "var(--c-error)",
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry regulatora i plant"
            params={[
              {
                name: "Kp",
                label: "K_p (wzmocnienie)",
                min: 0.5,
                max: 30,
                step: 0.5,
                value: Kp,
                onChange: setKp,
                precision: 1,
              },
              {
                name: "c",
                label: "c (tłumienie)",
                unit: "Ns/m",
                min: 0.2,
                max: 8,
                step: 0.2,
                value: c,
                onChange: setC,
                precision: 1,
              },
            ]}
            onReset={reset}
          />
          <ZetaIndicator c={c} kEff={MSD_DEFAULTS.k + Kp} m={MSD_DEFAULTS.m} />
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "r (cel)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: REF })),
                dashed: true,
              },
              {
                label: "x (odpowiedź)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[0, 2.0]}
            xLabel="t [s]"
            yLabel="x [m]"
            annotations={annotations}
            height={300}
          />
        </div>
      </div>

      <MetricsRow metrics={metrics} />
    </div>
  );
}

function MetricsRow({ metrics }: { metrics: Metrics }) {
  const tile = (label: string, value: string, hint?: string, color?: string) => (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2.5">
      <div
        className="text-[10px] font-mono uppercase tracking-wider"
        style={{ color: color ?? "var(--muted)" }}
      >
        {label}
      </div>
      <div className="text-lg font-mono text-[var(--foreground)] mt-0.5">
        {value}
      </div>
      {hint && (
        <div className="text-[10px] text-[var(--muted)] mt-0.5">{hint}</div>
      )}
    </div>
  );
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {tile(
        "t_r (rise 10→90%)",
        metrics.riseTime !== null
          ? `${metrics.riseTime.toFixed(3)} s`
          : "—",
        "czas wzrostu z 10% do 90% r",
        "var(--c-measure)",
      )}
      {tile(
        "t_s (settling ±2%)",
        metrics.settlingTime !== null
          ? `${metrics.settlingTime.toFixed(3)} s`
          : `> ${T_MAX} s`,
        "wejście w pasmo tolerancji",
        "var(--c-control)",
      )}
      {tile(
        "M_p (overshoot)",
        `${metrics.overshootPct.toFixed(1)} %`,
        "(x_max − r) / r",
        "var(--c-error)",
      )}
      {tile(
        "IAE",
        `${metrics.iae.toFixed(3)} m·s`,
        "∫ |e| dt — łączny wskaźnik",
      )}
    </div>
  );
}

function ZetaIndicator({
  c,
  kEff,
  m,
}: {
  c: number;
  kEff: number;
  m: number;
}) {
  // Współczynnik tłumienia układu zamkniętego (z feedforwardem):
  //   m·ẍ + c·ẋ + (k + K_p)·x = (K_p + k)·r
  //   ω_n = sqrt((k+K_p)/m), ζ = c / (2·sqrt(m·(k+K_p)))
  const wn = Math.sqrt(kEff / m);
  const zeta = c / (2 * Math.sqrt(m * kEff));
  const regime =
    zeta < 0.7
      ? "niedotłumiony — będzie oscylować"
      : zeta < 1
        ? "niedotłumiony — łagodne oscylacje"
        : zeta === 1
          ? "krytycznie tłumiony"
          : "nadtłumiony — powolny";
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-3 py-2.5 text-xs">
      <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
        zlinearyzowany reżim (układ zamknięty)
      </div>
      <div className="grid grid-cols-2 gap-y-0.5 font-mono">
        <span className="text-[var(--muted)]">ω_n</span>
        <span className="text-right">{wn.toFixed(2)} rad/s</span>
        <span className="text-[var(--muted)]">ζ (tłumienie)</span>
        <span className="text-right">{zeta.toFixed(3)}</span>
      </div>
      <div className="mt-1.5 text-[var(--muted)] leading-snug text-[11px]">
        {regime}
      </div>
    </div>
  );
}
