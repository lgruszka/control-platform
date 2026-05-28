"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 30;
const DT = 0.005;

// Plant 1. rzędu z NIEZNANYMI parametrami a, b
const A_TRUE = -1.0;
const B_TRUE = 1.0;

// Reference model — jak plant POWINIEN się zachowywać
const A_M = -2.0;
const B_M = 2.0;

// Optymalne parametry (zgodnie z teorią — kontroler ich nie zna)
const THETA_X_STAR = (A_M - A_TRUE) / B_TRUE;
const THETA_R_STAR = B_M / B_TRUE;

type RefMode = "pe" | "step";

type Sample = {
  t: number;
  x: number;
  xm: number;
  e: number;
  thetaX: number;
  thetaR: number;
  r: number;
};

function refSignal(t: number, mode: RefMode): number {
  if (mode === "step") {
    return Math.floor(t / 6) % 2 === 0 ? 1 : -1;
  }
  // persistent excitation: dwie składowe częstotliwościowe
  return 0.5 * Math.sin(t) + 0.5 * Math.sin(2.7 * t);
}

function simulate(gamma: number, mode: RefMode) {
  let x = 0;
  let xm = 0;
  let thetaX = 0;
  let thetaR = 1;

  const samples: Sample[] = [
    { t: 0, x: 0, xm: 0, e: 0, thetaX, thetaR, r: refSignal(0, mode) },
  ];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 1; i <= N; i++) {
    const t = i * DT;
    const r = refSignal(t, mode);
    const u = thetaX * x + thetaR * r;
    const e = xm - x;

    // Adaptacja (Lyapunov):  θ̇_x = γ·e·x,  θ̇_r = γ·e·r
    thetaX += gamma * e * x * DT;
    thetaR += gamma * e * r * DT;

    // dynamika planta i ref modelu (Euler)
    x += (A_TRUE * x + B_TRUE * u) * DT;
    xm += (A_M * xm + B_M * r) * DT;

    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        x: r2(x),
        xm: r2(xm),
        e: r2(e),
        thetaX: r2(thetaX),
        thetaR: r2(thetaR),
        r,
      });
    }
  }
  return samples;
}

export function MRACDemo() {
  const [gamma, setGamma] = useState(5);
  const [mode, setMode] = useState<RefMode>("pe");

  const samples = useMemo(() => simulate(gamma, mode), [gamma, mode]);
  const last = samples[samples.length - 1];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="MRAC"
            params={[
              {
                name: "gamma",
                label: "γ (zysk adaptacji)",
                min: 0.5,
                max: 30,
                step: 0.5,
                value: gamma,
                onChange: setGamma,
                precision: 1,
              },
            ]}
            onReset={() => setGamma(5)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              referencja
            </div>
            <div className="grid gap-1.5">
              {(
                [
                  { k: "pe", label: "PE — sin(t) + sin(2.7t)" },
                  { k: "step", label: "Square (brak PE)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.k}
                  onClick={() => setMode(opt.k as RefMode)}
                  className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                    mode === opt.k
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              plant nieznany kontrolerowi
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">a (true)</span>
              <span className="text-right">{A_TRUE.toFixed(2)}</span>
              <span className="text-[var(--muted)]">b (true)</span>
              <span className="text-right">{B_TRUE.toFixed(2)}</span>
            </div>
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mt-2 mb-1">
              optymalne θ (z teorii)
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">θ_x*</span>
              <span className="text-right">{THETA_X_STAR.toFixed(3)}</span>
              <span className="text-[var(--muted)]">θ_r*</span>
              <span className="text-right">{THETA_R_STAR.toFixed(3)}</span>
            </div>
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mt-2 mb-1">
              estymaty końcowe (t = {T_MAX}s)
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">θ_x</span>
              <span className="text-right">{last.thetaX.toFixed(3)}</span>
              <span className="text-[var(--muted)]">θ_r</span>
              <span className="text-right">{last.thetaR.toFixed(3)}</span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "x_m (ref model)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: s.xm })),
                dashed: true,
              },
              {
                label: "x (plant)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.x })),
              },
              {
                label: "e = x_m − x",
                color: "var(--c-error)",
                data: samples.map((s) => ({ t: s.t, y: s.e })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-1.5, 1.5]}
            xLabel="t [s]"
            yLabel="x, x_m"
            height={180}
          />
          <TimeSeriesChart
            series={[
              {
                label: "θ_x* (optymalne)",
                color: "var(--c-reference)",
                data: samples.map((s) => ({ t: s.t, y: THETA_X_STAR })),
                dashed: true,
              },
              {
                label: "θ_x (estymata)",
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.thetaX })),
              },
              {
                label: "θ_r* (optymalne)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: THETA_R_STAR })),
                dashed: true,
              },
              {
                label: "θ_r (estymata)",
                color: "var(--c-disturb)",
                data: samples.map((s) => ({ t: s.t, y: s.thetaR })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-2, 3]}
            xLabel="t [s]"
            yLabel="θ_x, θ_r"
            height={200}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>MRAC</strong> (Model Reference Adaptive Control). Plant
          ma <em>nieznane</em> parametry <M tex="a, b" />. Projektant
          definiuje <em>reference model</em> — układ liniowy z pożądaną
          dynamiką:
        </p>
        <MathBlock tex="\dot x_m = a_m\, x_m + b_m\, r." />
        <p>
          Kontroler:
        </p>
        <MathBlock tex="u = \theta_x\, x + \theta_r\, r" />
        <p>
          ma adaptowane parametry <M tex="\theta_x, \theta_r" />, które
          dostraja w czasie według prawa wyprowadzonego z funkcji Lapunowa:
        </p>
        <MathBlock tex="\dot \theta_x = \gamma\, e\, x, \qquad \dot \theta_r = \gamma\, e\, r, \qquad e = x_m - x." />
        <p>
          Twierdzenie: dla <M tex="\gamma > 0" /> błąd śledzenia{" "}
          <M tex="e \to 0" /> asymptotycznie. <em>Parametry</em> zbiegają
          do <M tex="\theta_x^*, \theta_r^*" /> tylko jeśli{" "}
          <M tex="r" /> jest <strong>persistently exciting</strong>{" "}
          (zawiera „dość dużo" częstotliwości — formalnie warunek na całkę
          regresorów).
        </p>
        <p>
          <strong>Spróbuj</strong>: tryb „PE" — parametry konwergują do{" "}
          <M tex="\theta_x^* = -1, \theta_r^* = 2" />. Tryb „step" — błąd
          też zbiega do zera, ale parametry mogą zatrzymać się na innych
          wartościach (kombinacja parametrów daje matchujące zachowanie
          dla TYCH konkretnych wzbudzeń, ale nie jednoznacznie wykrywa{" "}
          <M tex="a, b" />
          ). Zwiększ γ — adaptacja szybsza, ale może destabilizować dla
          dużych wartości.
        </p>
      </div>
    </div>
  );
}
