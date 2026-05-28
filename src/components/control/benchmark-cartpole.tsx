"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { CARTPOLE_DEFAULTS, cartPoleLinearRhs } from "@/lib/plants/cart-pole";
import { rk4Step } from "@/lib/numerics/rk4";
import {
  makeLQR,
  makeMPC,
  makePID,
  makeSMCClassical,
  makeSMCSuperTwisting,
  type Controller,
  type LQRGains,
} from "@/lib/controllers/stabilizing";
import { r2 } from "@/lib/utils";

// ─── scenariusz benchmark ────────────────────────────────────────────────

const T_MAX = 8;
const DT = 0.002;
const SAMPLE_DT = 0.02;
const X0: readonly number[] = [0, 0, 0.3, 0];
const T_DISTURB = 2.0;
const DISTURB_THETA_DOT = 0.6;
/** Tolerancja settling — |θ| < 0.02 rad ≈ 1.15°. */
const SETTLE_TOL = 0.02;

const K: LQRGains = [2.0, 3.59, 37.49, 8.65];

// SMC z boundary layer to dodatek względem M0 — używa sat(s/Φ) zamiast sgn.
function makeSMCBoundary(K: LQRGains, phi: number): Controller {
  return {
    name: "SMC boundary layer",
    shortName: "SMC-BL",
    description: "SMC z saturacją wewnątrz pasma — kompromis chattering/precyzja.",
    flavor: "smooth",
    step: (state) => {
      const lambda = 0.3;
      const s = state[2] + lambda * state[3];
      const sat = Math.max(-1, Math.min(1, s / phi));
      return K[0] * state[0] + K[1] * state[1] + K[2] * state[2] + K[3] * state[3] + 3 * sat;
    },
    reset: () => {},
  };
}

const CONTROLLERS: { ctrl: Controller; href: string; color: string }[] = [
  {
    ctrl: makePID(K, { Ki: 1.0 }),
    href: "/modules/2-pid",
    color: "var(--c-error)",
  },
  {
    ctrl: makePID(K, { Ki: 6, uMax: 7, antiWindup: true }),
    href: "/modules/2-pid",
    color: "#ef4444aa",
  },
  {
    ctrl: makeSMCClassical(K, { lambda: 0.3, K: 3 }),
    href: "/modules/3-smc-classical",
    color: "var(--c-disturb)",
  },
  {
    ctrl: makeSMCBoundary(K, 0.05),
    href: "/modules/4-smc-smooth",
    color: "#f59e0baa",
  },
  {
    ctrl: makeSMCSuperTwisting(K, { lambda: 0.3, k1: 3, k2: 5 }),
    href: "/modules/4-smc-smooth",
    color: "var(--c-control)",
  },
  {
    ctrl: makeLQR(K),
    href: "/modules/5-mpc",
    color: "var(--c-measure)",
  },
  {
    ctrl: makeMPC(K, 7),
    href: "/modules/5-mpc",
    color: "#a855f7",
  },
];

// ─── symulacja + metryki ─────────────────────────────────────────────────

type Sample = { t: number; x: number; theta: number; u: number };
type Metrics = {
  settle: number | null;
  thetaMax: number;
  xMax: number;
  iae: number;
  itae: number;
  energy: number;
  uMax: number;
};

function simulate(c: Controller): { samples: Sample[]; metrics: Metrics } {
  c.reset();
  const f = cartPoleLinearRhs(CARTPOLE_DEFAULTS);
  let state = [...X0];
  let t = 0;
  const samples: Sample[] = [];
  let lastSample = -Infinity;
  let disturbApplied = false;
  let thetaMax = Math.abs(state[2]);
  let xMax = Math.abs(state[0]);
  let uMax = 0;
  let iae = 0;
  let itae = 0;
  let energy = 0;
  let lastInTol = -Infinity;

  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    if (!disturbApplied && t >= T_DISTURB) {
      state[3] += DISTURB_THETA_DOT;
      disturbApplied = true;
    }
    const u = c.step(state, DT, t);
    if (Math.abs(u) > uMax) uMax = Math.abs(u);
    if (Math.abs(state[2]) > thetaMax) thetaMax = Math.abs(state[2]);
    if (Math.abs(state[0]) > xMax) xMax = Math.abs(state[0]);
    iae += Math.abs(state[2]) * DT;
    itae += t * Math.abs(state[2]) * DT;
    energy += u * u * DT;
    if (Math.abs(state[2]) > SETTLE_TOL) {
      lastInTol = t;
    }
    if (t - lastSample >= SAMPLE_DT) {
      samples.push({
        t: r2(t),
        x: r2(state[0]),
        theta: r2(state[2]),
        u: r2(u),
      });
      lastSample = t;
    }
    if (Math.abs(state[2]) > 2 || Math.abs(state[0]) > 15) break;
    if (i < N) {
      state = rk4Step(f, state, u, t, DT);
      t += DT;
    }
  }
  // settling: ostatni moment |θ| > tol, +1 sample
  const settle = lastInTol < t - 0.05 ? lastInTol : null;

  return {
    samples,
    metrics: { settle, thetaMax, xMax, iae, itae, energy, uMax },
  };
}

const RESULTS = CONTROLLERS.map((c) => ({
  ctrl: c.ctrl,
  href: c.href,
  color: c.color,
  ...simulate(c.ctrl),
}));

// ─── komponenty UI ───────────────────────────────────────────────────────

type SortKey = keyof Metrics | "name";
type SortDir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; format: (v: number | null) => string }[] = [
  { key: "name", label: "kontroler", format: () => "" },
  { key: "settle", label: "t_settle", format: (v) => (v === null ? "—" : `${v.toFixed(2)} s`) },
  { key: "thetaMax", label: "max |θ|", format: (v) => `${(v ?? 0).toFixed(3)} rad` },
  { key: "xMax", label: "max |x|", format: (v) => `${(v ?? 0).toFixed(3)} m` },
  { key: "iae", label: "IAE θ", format: (v) => (v ?? 0).toFixed(3) },
  { key: "itae", label: "ITAE θ", format: (v) => (v ?? 0).toFixed(3) },
  { key: "energy", label: "∫u² dt", format: (v) => (v ?? 0).toFixed(2) },
  { key: "uMax", label: "max |u|", format: (v) => `${(v ?? 0).toFixed(2)} N` },
];

export function BenchmarkCartPole() {
  const [sortKey, setSortKey] = useState<SortKey>("iae");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sorted = useMemo(() => {
    const arr = [...RESULTS];
    arr.sort((a, b) => {
      let va: number | string;
      let vb: number | string;
      if (sortKey === "name") {
        va = a.ctrl.shortName;
        vb = b.ctrl.shortName;
      } else {
        const k = sortKey as keyof Metrics;
        va = a.metrics[k] ?? Infinity;
        vb = b.metrics[k] ?? Infinity;
      }
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [sortKey, sortDir]);

  const setSort = (k: SortKey) => {
    if (sortKey === k) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(k);
      setSortDir("asc");
    }
  };

  return (
    <div className="space-y-4">
      <TimeSeriesChart
        series={RESULTS.map((r) => ({
          label: r.ctrl.shortName,
          color: r.color,
          data: r.samples.map((s) => ({ t: s.t, y: s.theta })),
        }))}
        xRange={[0, T_MAX]}
        yRange={[-0.5, 0.5]}
        xLabel="t [s]"
        yLabel="θ (kąt) [rad]"
        annotations={[
          {
            type: "vline",
            x: T_DISTURB,
            label: "Δθ̇",
            color: "var(--c-disturb)",
          },
          {
            type: "hband",
            y: [-SETTLE_TOL, SETTLE_TOL],
            color: "var(--c-reference)",
          },
          {
            type: "hline",
            y: 0,
            color: "var(--c-reference)",
            dashed: false,
          },
        ]}
        height={260}
      />
      <TimeSeriesChart
        series={RESULTS.map((r) => ({
          label: `u — ${r.ctrl.shortName}`,
          color: r.color,
          data: r.samples.map((s) => ({ t: s.t, y: s.u })),
        }))}
        xRange={[0, T_MAX]}
        yRange={[-15, 15]}
        xLabel="t [s]"
        yLabel="u (sterowanie) [N]"
        height={200}
      />

      <div className="overflow-x-auto rounded-lg border border-[var(--panel-border)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[var(--code-bg)] text-left">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  onClick={() => setSort(col.key)}
                  className="px-3 py-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)] cursor-pointer hover:text-[var(--foreground)] select-none"
                >
                  {col.label}
                  {sortKey === col.key && (
                    <span className="ml-1 text-[var(--accent)]">
                      {sortDir === "asc" ? "▲" : "▼"}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr
                key={r.ctrl.shortName}
                className="border-t border-[var(--panel-border)]"
              >
                <td className="px-3 py-2">
                  <a
                    href={r.href}
                    className="font-medium hover:underline"
                    style={{ color: r.color }}
                  >
                    {r.ctrl.shortName}
                  </a>
                  <div className="text-[10px] text-[var(--muted)] font-mono">
                    {r.ctrl.name}
                  </div>
                </td>
                {COLUMNS.slice(1).map((col) => {
                  const k = col.key as keyof Metrics;
                  const v = r.metrics[k];
                  return (
                    <td
                      key={col.key}
                      className="px-3 py-2 font-mono text-right"
                    >
                      {col.format(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-[var(--muted)] leading-relaxed px-1">
        <strong>Klikaj nagłówki</strong> żeby sortować. Kontroler bez wpisu w
        kolumnie t_settle nie wszedł w pasmo |θ|&lt;{SETTLE_TOL} rad do końca
        symulacji. Energia <code>∫u² dt</code> w jednostkach N²·s. Wszystkie
        kontrolery używają tej samej bazy LQR z modułu 5 (gainów obliczonych
        z DARE) — różnice biorą się z dodatków rodzinowych: PID dodaje
        I·∫θ, SMC dodaje sgn/sat/ST, MPC saturuje. Pełne implementacje w
        odpowiednich modułach (klikalne nazwy).
      </div>
    </div>
  );
}
