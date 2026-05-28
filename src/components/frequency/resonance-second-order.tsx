"use client";

import { useMemo, useState } from "react";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * Standardowy układ 2. rzędu:
 *   G(s) = ω_n² / (s² + 2ζω_n s + ω_n²)
 *
 * Pokazujemy:
 *   - Bode dla bieżącego (ζ, ω_n)
 *   - odpowiedź skokową
 *   - pole-zero z aktualnymi biegunami
 *
 * Wszystko zsynchronizowane.
 */

const PLOT_W = 540;
const PLOT_H = 200;
const PAD = { L: 40, R: 12, T: 12, B: 28 };

function simulateStep(zeta: number, wn: number) {
  const samples: { t: number; y: number }[] = [];
  let x1 = 0; // pozycja
  let x2 = 0; // prędkość
  const dt = 0.005;
  const T = 8 / wn; // 8 stałych czasowych
  const N = Math.ceil(T / dt);
  for (let i = 0; i <= N; i++) {
    samples.push({ t: r2(i * dt), y: r2(x1) });
    // ẍ + 2ζω_n ẋ + ω_n² x = ω_n² · r (r=1)
    const ddx = wn * wn * (1 - x1) - 2 * zeta * wn * x2;
    x1 += x2 * dt;
    x2 += ddx * dt;
  }
  return samples;
}

function computeBode(zeta: number, wn: number) {
  const samples: { w: number; magDb: number; phase: number }[] = [];
  for (let logW = -1; logW <= 2; logW += 0.04) {
    const w = Math.pow(10, logW) * wn;
    const reD = wn * wn - w * w;
    const imD = 2 * zeta * wn * w;
    const mag = (wn * wn) / Math.sqrt(reD * reD + imD * imD);
    const phase = -Math.atan2(imD, reD) * (180 / Math.PI);
    samples.push({ w, magDb: 20 * Math.log10(mag), phase });
  }
  return samples;
}

export function ResonanceSecondOrder() {
  const [zeta, setZeta] = useState(0.3);
  const [wn, setWn] = useState(1.0);

  const stepSamples = useMemo(() => simulateStep(zeta, wn), [zeta, wn]);
  const bodeSamples = useMemo(() => computeBode(zeta, wn), [zeta, wn]);

  // Charakterystyczne wartości
  const peakDb = (() => {
    if (zeta >= Math.SQRT2 / 2) return null; // brak peaku
    const M_db = 20 * Math.log10(1 / (2 * zeta * Math.sqrt(1 - zeta * zeta)));
    return M_db;
  })();
  const peakOmega = zeta < Math.SQRT2 / 2 ? wn * Math.sqrt(1 - 2 * zeta * zeta) : null;
  const overshoot = zeta < 1 ? Math.exp(-Math.PI * zeta / Math.sqrt(1 - zeta * zeta)) * 100 : 0;

  // Bieguny układu drugiego rzędu: s = -ζω_n ± ω_n√(ζ²-1)  lub  -ζω_n ± jω_n√(1-ζ²)
  const poleRe = -zeta * wn;
  const poleIm = zeta < 1 ? wn * Math.sqrt(1 - zeta * zeta) : 0;
  const poleReAlt = zeta >= 1 ? -zeta * wn - wn * Math.sqrt(zeta * zeta - 1) : poleRe;
  const poleReMain = zeta >= 1 ? -zeta * wn + wn * Math.sqrt(zeta * zeta - 1) : poleRe;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry układu 2. rzędu"
            params={[
              {
                name: "zeta",
                label: "ζ (tłumienie)",
                min: 0.05,
                max: 2.5,
                step: 0.05,
                value: zeta,
                onChange: setZeta,
                precision: 2,
              },
              {
                name: "wn",
                label: "ω_n (częstość naturalna)",
                unit: "rad/s",
                min: 0.2,
                max: 4,
                step: 0.1,
                value: wn,
                onChange: setWn,
                precision: 1,
              },
            ]}
            onReset={() => {
              setZeta(0.3);
              setWn(1);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              charakterystyka
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">reżim</span>
              <span
                className="text-right"
                style={{
                  color: zeta < 0.707 ? "var(--c-error)" : "var(--c-reference)",
                }}
              >
                {zeta < 0.707 ? "niedotłumiony (rezonans)" : zeta < 1 ? "umiarkowany" : zeta === 1 ? "krytyczny" : "nadtłumiony"}
              </span>
              <span className="text-[var(--muted)]">bieguny</span>
              <span className="text-right">
                {zeta < 1
                  ? `${poleRe.toFixed(2)} ± ${poleIm.toFixed(2)}i`
                  : `${poleReMain.toFixed(2)}, ${poleReAlt.toFixed(2)}`}
              </span>
              <span className="text-[var(--muted)]">peak na Bode</span>
              <span className="text-right">
                {peakDb !== null
                  ? `${peakDb.toFixed(2)} dB w ω = ${peakOmega?.toFixed(2)}`
                  : "brak (ζ ≥ 0.707)"}
              </span>
              <span className="text-[var(--muted)]">overshoot</span>
              <span className="text-right">
                {overshoot.toFixed(1)} %
              </span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              odpowiedź skokowa
            </div>
            <StepPlot samples={stepSamples} />
          </div>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              Bode — pasmo dB i faza
            </div>
            <BodePlotMini samples={bodeSamples} />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          Kanoniczna postać układu 2. rzędu:
        </p>
        <MathBlock tex="G(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}" />
        <p>
          <strong>Tłumienie</strong> <M tex="\zeta" /> kontroluje wszystko:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>ζ &lt; 0.707</strong> — pojawia się{" "}
            <em>peak rezonansowy</em> w odpowiedzi częstotliwościowej.
            Wzmocnienie w ω_peak może być znacznie większe niż 0 dB —
            sygnały sinusoidalne o tej częstotliwości są wzmacniane.
            Niebezpieczne dla układów mechanicznych (mosty, budynki w
            trzęsieniach).
          </li>
          <li>
            <strong>ζ = 0.707</strong> — magiczny próg. Najszybsza
            odpowiedź skokowa <em>bez</em> peaku rezonansowego (Butterworth
            response).
          </li>
          <li>
            <strong>ζ = 1</strong> — krytyczne tłumienie. Granica między
            oscylacjami a brakiem.
          </li>
          <li>
            <strong>ζ &gt; 1</strong> — nadtłumiony. Bieguny rzeczywiste,
            odpowiedź eksponencjalna z dwoma stałymi czasowymi.
          </li>
        </ul>
        <p>
          <strong>Spróbuj</strong>: zmniejsz <M tex="\zeta" /> do 0.1 — peak
          rezonansowy wzrasta dramatycznie (do 14 dB = 5× wzmocnienie),
          oscylacje w odpowiedzi skokowej trwają długo. Zwiększ do 2 —
          peak znika, odpowiedź ślamazarna ale gładka.
        </p>
      </div>
    </div>
  );
}

function StepPlot({ samples }: { samples: { t: number; y: number }[] }) {
  const tMax = samples[samples.length - 1]?.t ?? 1;
  const yMax = Math.max(2, ...samples.map((s) => s.y));
  const yMin = Math.min(-0.5, ...samples.map((s) => s.y));
  const sx = (t: number) =>
    r2(PAD.L + (t / tMax) * (PLOT_W - PAD.L - PAD.R));
  const sy = (y: number) =>
    r2(
      PLOT_H -
        PAD.B -
        ((y - yMin) / (yMax - yMin)) * (PLOT_H - PAD.T - PAD.B),
    );
  const pts = samples.map((s) => `${sx(s.t)},${sy(s.y)}`).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} className="block">
      <rect
        x={PAD.L}
        y={PAD.T}
        width={PLOT_W - PAD.L - PAD.R}
        height={PLOT_H - PAD.T - PAD.B}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />
      <line
        x1={PAD.L}
        x2={PLOT_W - PAD.R}
        y1={sy(1)}
        y2={sy(1)}
        stroke="var(--c-reference)"
        strokeDasharray="3 3"
      />
      <line
        x1={PAD.L}
        x2={PLOT_W - PAD.R}
        y1={sy(0)}
        y2={sy(0)}
        stroke="var(--foreground)"
        strokeOpacity={0.3}
      />
      <polyline
        points={pts}
        fill="none"
        stroke="var(--c-measure)"
        strokeWidth={2}
      />
      <text x={PAD.L + 4} y={PAD.T + 12} fontSize="9" fill="var(--c-reference)" fontFamily="var(--font-geist-mono)">
        r = 1
      </text>
      <text x={PLOT_W - PAD.R - 4} y={PLOT_H - 4} fontSize="9" textAnchor="end" fill="var(--muted)" fontFamily="var(--font-geist-mono)">
        t [s]
      </text>
    </svg>
  );
}

function BodePlotMini({ samples }: { samples: { w: number; magDb: number; phase: number }[] }) {
  const W = 540;
  const H = 200;
  const P = { L: 40, R: 12, T: 10, B: 22 };
  const SUB = (H - P.T - P.B) / 2 - 6;
  const wMin = samples[0]?.w ?? 0.1;
  const wMax = samples[samples.length - 1]?.w ?? 100;
  const logW = (w: number) => Math.log10(w);
  const sx = (w: number) =>
    r2(
      P.L +
        ((logW(w) - logW(wMin)) / (logW(wMax) - logW(wMin))) *
          (W - P.L - P.R),
    );
  const symag = (db: number) =>
    r2(P.T + ((40 - db) / 80) * SUB); // -40 .. +40 dB
  const syph = (ph: number) =>
    r2(P.T + SUB + 12 + ((30 - ph) / 270) * SUB); // 30 .. -240

  const magPts = samples.map((s) => `${sx(s.w)},${symag(s.magDb)}`).join(" ");
  const phPts = samples.map((s) => `${sx(s.w)},${syph(s.phase)}`).join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
      <rect x={P.L} y={P.T} width={W - P.L - P.R} height={SUB} fill="var(--code-bg)" stroke="var(--panel-border)" />
      <rect x={P.L} y={P.T + SUB + 12} width={W - P.L - P.R} height={SUB} fill="var(--code-bg)" stroke="var(--panel-border)" />
      {/* 0 dB line */}
      <line x1={P.L} x2={W - P.R} y1={symag(0)} y2={symag(0)} stroke="var(--c-disturb)" strokeDasharray="3 3" />
      {/* -180° line */}
      <line x1={P.L} x2={W - P.R} y1={syph(-180)} y2={syph(-180)} stroke="var(--c-disturb)" strokeDasharray="3 3" />
      <polyline points={magPts} fill="none" stroke="var(--c-measure)" strokeWidth={1.8} />
      <polyline points={phPts} fill="none" stroke="var(--c-control)" strokeWidth={1.8} />
      <text x={P.L + 4} y={P.T + 10} fontSize="9" fill="var(--c-measure)" fontFamily="var(--font-geist-mono)">|G|</text>
      <text x={P.L + 4} y={P.T + SUB + 24} fontSize="9" fill="var(--c-control)" fontFamily="var(--font-geist-mono)">∠G</text>
      <text x={W - P.R - 4} y={H - 4} fontSize="9" textAnchor="end" fill="var(--muted)" fontFamily="var(--font-geist-mono)">ω (log)</text>
    </svg>
  );
}
