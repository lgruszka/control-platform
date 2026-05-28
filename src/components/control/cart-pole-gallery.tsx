"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CARTPOLE_DEFAULTS, cartPoleLinearRhs } from "@/lib/plants/cart-pole";
import { rk4Step } from "@/lib/numerics/rk4";
import {
  makeLQR,
  makeMPC,
  makePID,
  makeSMCClassical,
  makeSMCSuperTwisting,
  type Controller,
} from "@/lib/controllers/stabilizing";
import { r2 } from "@/lib/utils";

// ─── scenariusz wspólny dla wszystkich 6 kontrolerów ─────────────────────

const T_MAX = 5; // s
const DT = 0.002; // s — krok RK4
const SAMPLE_DT = 0.02; // s — sub-sample dla wykresu i wizualizacji
const X0: readonly number[] = [0, 0, 0.3, 0]; // θ_0 = 0.3 rad ≈ 17°
const T_DISTURB = 2.0; // moment impulsu zaburzenia
const DISTURB_THETA_DOT = 0.6; // skok θ̇ — modeluje uderzenie z zewnątrz

type Trajectory = {
  ctrl: Controller;
  href: string;
  samples: { t: number; x: number; theta: number; u: number }[];
  thetaMax: number;
  uMax: number;
  uPeak: number;
  diverged: boolean;
};

// Sześciu kandydatów. Wagi dobrane ręcznie tak, żeby wszyscy stabilizowali
// system, ale z różnym charakterem trajektorii (chattering vs smooth,
// saturacja vs nie, drift cart vs anchor).
function buildControllers(): { ctrl: Controller; href: string }[] {
  // LQR gains z proper Riccatiego dla M=1, m=0.1, ℓ=0.5 z wagami
  // Q = diag(2, 1, 30, 5), R = 0.5. Wszystkie kontrolery używają tej
  // samej bazy K dla porównywalności.
  const K = [2.0, 3.59, 37.49, 8.65] as const;
  return [
    {
      ctrl: makePID(K, { Ki: 1.0 }),
      href: "/modules/2-pid",
    },
    {
      ctrl: makePID(K, { Ki: 6, uMax: 7, antiWindup: true }),
      href: "/modules/2-pid",
    },
    {
      ctrl: makeSMCClassical(K, { lambda: 0.3, K: 3 }),
      href: "/modules/3-smc-classical",
    },
    {
      ctrl: makeSMCSuperTwisting(K, { lambda: 0.3, k1: 3, k2: 5 }),
      href: "/modules/4-smc-smooth",
    },
    {
      ctrl: makeLQR(K),
      href: "/modules/5-mpc",
    },
    {
      ctrl: makeMPC(K, 7),
      href: "/modules/5-mpc",
    },
  ];
}

function simulate(c: Controller): Trajectory {
  const f = cartPoleLinearRhs(CARTPOLE_DEFAULTS);
  const samples: Trajectory["samples"] = [];
  let state = [...X0];
  let t = 0;
  let thetaMax = Math.abs(state[2]);
  let uMax = 0;
  let uPeak = 0;
  let lastSample = -Infinity;
  let disturbApplied = false;
  let diverged = false;
  c.reset();

  const totalSteps = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= totalSteps; i++) {
    if (!disturbApplied && t >= T_DISTURB) {
      state[3] += DISTURB_THETA_DOT;
      disturbApplied = true;
    }
    const u = c.step(state, DT, t);
    if (Math.abs(u) > uMax) {
      uMax = Math.abs(u);
      uPeak = u;
    }
    if (Math.abs(state[2]) > thetaMax) thetaMax = Math.abs(state[2]);
    if (Math.abs(state[2]) > 2.0 || Math.abs(state[0]) > 15) {
      diverged = true;
      break;
    }
    if (t - lastSample >= SAMPLE_DT || i === 0 || i === totalSteps) {
      samples.push({ t: r2(t), x: r2(state[0]), theta: r2(state[2]), u: r2(u) });
      lastSample = t;
    }
    if (i < totalSteps) {
      const next = rk4Step(f, state, u, t, DT);
      state = next;
      t += DT;
    }
  }
  return { ctrl: c, href: "", samples, thetaMax, uMax, uPeak, diverged };
}

// Module-level precomputation. Deterministyczne, bez DOM, bezpieczne na SSR.
const TRAJECTORIES: Trajectory[] = (() => {
  const result: Trajectory[] = [];
  for (const { ctrl, href } of buildControllers()) {
    const traj = simulate(ctrl);
    traj.href = href;
    result.push(traj);
  }
  return result;
})();

// ─── komponenty ──────────────────────────────────────────────────────────

export function CartPoleGallery() {
  const [idx, setIdx] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {TRAJECTORIES.map((t, i) => (
          <Panel
            key={t.ctrl.shortName}
            traj={t}
            highlighted={idx === i}
            onMouseEnter={() => setIdx(i)}
            onMouseLeave={() => setIdx(null)}
          />
        ))}
      </div>
      <p className="text-xs text-[var(--muted)] leading-relaxed">
        Wszystkie panele: identyczny scenariusz —{" "}
        <span className="font-mono">θ₀ = 0.3 rad</span>, impuls{" "}
        <span className="font-mono">Δθ̇ = +0.6</span> w{" "}
        <span className="font-mono">t = {T_DISTURB} s</span>, model
        zlinearyzowany wokół pionu. Galeria pokazuje{" "}
        <em>charakter</em> zachowania — pełne implementacje (z nieliniowym
        modelem, prawdziwym QP dla MPC, dowodem Lapunowa dla SMC) trafiają
        do modułów 2–5.
      </p>
    </div>
  );
}

function Panel({
  traj,
  highlighted,
  onMouseEnter,
  onMouseLeave,
}: {
  traj: Trajectory;
  highlighted: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const flavorColor =
    traj.ctrl.flavor === "switching"
      ? "var(--c-error)"
      : traj.ctrl.flavor === "saturated"
        ? "var(--c-disturb)"
        : "var(--c-measure)";
  const flavorLabel =
    traj.ctrl.flavor === "switching"
      ? "przełączające"
      : traj.ctrl.flavor === "saturated"
        ? "z saturacją"
        : "ciągłe";
  return (
    <Link
      href={traj.href}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`block rounded-lg border bg-[var(--panel)] overflow-hidden transition-colors ${
        highlighted
          ? "border-[var(--accent)]"
          : "border-[var(--panel-border)] hover:border-[var(--accent)]"
      }`}
    >
      <div className="px-3 py-2 border-b border-[var(--panel-border)] flex items-baseline gap-2">
        <span
          className="font-mono text-xs"
          style={{ color: flavorColor }}
        >
          {traj.ctrl.shortName}
        </span>
        <span className="text-sm font-semibold flex-1">{traj.ctrl.name}</span>
        <span
          className="text-[10px] font-mono uppercase tracking-wider"
          style={{ color: flavorColor }}
        >
          {flavorLabel}
        </span>
      </div>

      <div className="px-3 pt-3 pb-2">
        <CartPoleVisual traj={traj} />
        <ThetaUChart traj={traj} flavorColor={flavorColor} />
      </div>

      <div className="px-3 pb-3 text-xs text-[var(--muted)] leading-snug">
        {traj.ctrl.description}
        {traj.diverged && (
          <div className="mt-1 text-[var(--c-error)] font-mono text-[10px]">
            ⚠ rozbieżność — kontroler zawiódł w tym scenariuszu
          </div>
        )}
      </div>

      <div className="px-3 pb-3 grid grid-cols-2 gap-x-3 text-[10px] font-mono text-[var(--muted)]">
        <div>
          peak |θ|:{" "}
          <span className="text-[var(--foreground)]">
            {traj.thetaMax.toFixed(3)} rad
          </span>
        </div>
        <div>
          peak |u|:{" "}
          <span className="text-[var(--foreground)]">
            {traj.uMax.toFixed(2)} N
          </span>
        </div>
      </div>
    </Link>
  );
}

// ─── mini cart-pole z animacją trajektorii ──────────────────────────────

const CV_W = 280;
const CV_H = 110;
const CART_Y = 78;

function CartPoleVisual({ traj }: { traj: Trajectory }) {
  // Pokazujemy stan w "peak θ" — najbardziej pouczające zatrzymanie ramki.
  const peak = traj.samples.reduce(
    (a, s) => (Math.abs(s.theta) > Math.abs(a.theta) ? s : a),
    traj.samples[0],
  );
  const cartXNorm = Math.max(-1.5, Math.min(1.5, peak.x));
  const scale = CV_W / 4;
  const cartCx = r2(CV_W / 2 + cartXNorm * scale);
  const poleLen = 50;
  const poleEndX = r2(cartCx + Math.sin(peak.theta) * poleLen);
  const poleEndY = r2(CART_Y - 6 - Math.cos(peak.theta) * poleLen);

  // Smużka trajektorii końcówki — daje "ślad ruchu" pomocny do oceny.
  const tip = traj.samples.map((s) => {
    const cx = CV_W / 2 + Math.max(-1.5, Math.min(1.5, s.x)) * scale;
    return {
      x: r2(cx + Math.sin(s.theta) * poleLen),
      y: r2(CART_Y - 6 - Math.cos(s.theta) * poleLen),
    };
  });
  const trail = tip.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${CV_W} ${CV_H}`}
      className="block mb-2"
      aria-label="cart-pole snapshot przy peak θ"
    >
      {/* tor wózka */}
      <line
        x1={4}
        x2={CV_W - 4}
        y1={CART_Y + 8}
        y2={CART_Y + 8}
        stroke="var(--panel-border)"
        strokeWidth={1.5}
      />
      <line
        x1={CV_W / 2}
        x2={CV_W / 2}
        y1={CART_Y - 14}
        y2={CART_Y + 14}
        stroke="var(--panel-border)"
        strokeDasharray="2 3"
      />

      {/* ślad końcówki wahadła */}
      <polyline
        points={trail}
        fill="none"
        stroke="var(--accent)"
        strokeOpacity={0.35}
        strokeWidth={1.2}
      />

      {/* wózek */}
      <rect
        x={r2(cartCx - 18)}
        y={CART_Y - 6}
        width={36}
        height={14}
        fill="var(--code-bg)"
        stroke="var(--foreground)"
        strokeWidth={1.4}
      />
      <circle
        cx={r2(cartCx - 12)}
        cy={CART_Y + 9}
        r={3}
        fill="var(--foreground)"
      />
      <circle
        cx={r2(cartCx + 12)}
        cy={CART_Y + 9}
        r={3}
        fill="var(--foreground)"
      />

      {/* wahadło */}
      <line
        x1={cartCx}
        x2={poleEndX}
        y1={CART_Y - 6}
        y2={poleEndY}
        stroke="var(--foreground)"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={poleEndX} cy={poleEndY} r={5} fill="var(--c-measure)" />
    </svg>
  );
}

// ─── mini wykres θ(t) i u(t) ─────────────────────────────────────────────

const CH_W = 280;
const CH_H = 70;
const CH_PAD_L = 22;
const CH_PAD_R = 4;
const CH_PAD_T = 4;
const CH_PAD_B = 12;

function ThetaUChart({
  traj,
  flavorColor,
}: {
  traj: Trajectory;
  flavorColor: string;
}) {
  const inner = CH_W - CH_PAD_L - CH_PAD_R;
  const innerH = CH_H - CH_PAD_T - CH_PAD_B;

  // Y-skala θ z dynamiczną granicą (min 0.4 rad, max do peak)
  const thetaBound = Math.max(0.4, traj.thetaMax * 1.05);
  const sx = (t: number) => r2(CH_PAD_L + (t / T_MAX) * inner);
  const syTheta = (theta: number) =>
    r2(CH_PAD_T + innerH / 2 - (theta / thetaBound) * (innerH / 2));

  const path = traj.samples
    .map((s, i) => `${i === 0 ? "M" : "L"} ${sx(s.t)} ${syTheta(s.theta)}`)
    .join(" ");

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${CH_W} ${CH_H}`}
      className="block"
      aria-label="θ(t)"
    >
      {/* tło */}
      <rect
        x={CH_PAD_L}
        y={CH_PAD_T}
        width={inner}
        height={innerH}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />
      {/* zerowa linia */}
      <line
        x1={CH_PAD_L}
        x2={CH_PAD_L + inner}
        y1={CH_PAD_T + innerH / 2}
        y2={CH_PAD_T + innerH / 2}
        stroke="var(--c-reference)"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {/* moment zaburzenia */}
      <line
        x1={sx(T_DISTURB)}
        x2={sx(T_DISTURB)}
        y1={CH_PAD_T}
        y2={CH_PAD_T + innerH}
        stroke="var(--c-disturb)"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {/* trajektoria θ */}
      <path d={path} fill="none" stroke={flavorColor} strokeWidth={1.4} />
      {/* etykiety */}
      <text
        x={CH_PAD_L - 3}
        y={CH_PAD_T + 8}
        fontSize="8"
        textAnchor="end"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        +{thetaBound.toFixed(2)}
      </text>
      <text
        x={CH_PAD_L - 3}
        y={CH_PAD_T + innerH - 1}
        fontSize="8"
        textAnchor="end"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        −{thetaBound.toFixed(2)}
      </text>
      <text
        x={CH_PAD_L + inner - 2}
        y={CH_H - 2}
        fontSize="8"
        textAnchor="end"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        t [s] · 0–{T_MAX}
      </text>
      <text
        x={CH_PAD_L + 2}
        y={CH_H - 2}
        fontSize="8"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        θ [rad]
      </text>
    </svg>
  );
}
