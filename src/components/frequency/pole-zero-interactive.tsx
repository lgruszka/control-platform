"use client";

import { useMemo, useState, useRef, useCallback } from "react";
import {
  evalTF,
  stepResponse,
  type Complex,
  type TransferFunction,
} from "@/lib/numerics/transfer-function";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

/**
 * Interaktywny pole-zero map. Drag&drop biegunów na płaszczyźnie zespolonej.
 * Bieguny zespolone trzymane są jako pary sprzężone — drag jednego
 * automatycznie aktualizuje sprzężoną.
 *
 * Synchroniczne widoki:
 *   - pole-zero map (klikalny)
 *   - odpowiedź skokowa y(t)
 *   - Bode plot |G(jω)| i ∠G(jω)
 */

const PZ_W = 360;
const PZ_H = 320;
const PZ_RANGE = 4;
const PZ_PAD = 30;

function pzX(re: number): number {
  return r2(
    PZ_PAD + ((re + PZ_RANGE) / (2 * PZ_RANGE)) * (PZ_W - 2 * PZ_PAD),
  );
}
function pzY(im: number): number {
  return r2(
    PZ_H / 2 - (im / PZ_RANGE) * (PZ_H / 2 - PZ_PAD),
  );
}
function fromPzPx(px: number, py: number): { re: number; im: number } {
  const re =
    -PZ_RANGE + ((px - PZ_PAD) / (PZ_W - 2 * PZ_PAD)) * 2 * PZ_RANGE;
  const im = ((PZ_H / 2 - py) / (PZ_H / 2 - PZ_PAD)) * PZ_RANGE;
  return { re, im };
}

const PRESETS: { name: string; tf: TransferFunction }[] = [
  {
    name: "pierwszego rzędu",
    tf: { zeros: [], poles: [{ re: -1, im: 0 }], gain: 1 },
  },
  {
    name: "drugiego rzędu (zalecane ζ ≈ 0.3)",
    tf: {
      zeros: [],
      poles: [{ re: -0.5, im: 1.5 }, { re: -0.5, im: -1.5 }],
      gain: 2.5,
    },
  },
  {
    name: "drugiego rzędu nadtłumione",
    tf: {
      zeros: [],
      poles: [{ re: -3, im: 0 }, { re: -1, im: 0 }],
      gain: 3,
    },
  },
  {
    name: "z zerem (efekt nieminimum-fazowy)",
    tf: {
      zeros: [{ re: 1, im: 0 }],
      poles: [{ re: -0.5, im: 1 }, { re: -0.5, im: -1 }],
      gain: -1.25,
    },
  },
  {
    name: "niestabilna (biegun w prawej półpłaszczyźnie)",
    tf: {
      zeros: [],
      poles: [{ re: 0.5, im: 1 }, { re: 0.5, im: -1 }],
      gain: 1.25,
    },
  },
  {
    name: "całkowanie (biegun w 0)",
    tf: {
      zeros: [],
      poles: [{ re: 0, im: 0 }, { re: -1, im: 0 }],
      gain: 1,
    },
  },
];

export function PoleZeroInteractive() {
  const [presetIdx, setPresetIdx] = useState(1);
  const [tf, setTf] = useState<TransferFunction>(PRESETS[1].tf);
  const [draggedIdx, setDraggedIdx] = useState<{ kind: "pole" | "zero"; i: number } | null>(
    null,
  );
  const svgRef = useRef<SVGSVGElement | null>(null);

  const applyPreset = (idx: number) => {
    setPresetIdx(idx);
    setTf(JSON.parse(JSON.stringify(PRESETS[idx].tf)));
  };

  // ─── obsługa drag ────
  const handleMouseDown = useCallback(
    (kind: "pole" | "zero", i: number) => (e: React.MouseEvent) => {
      e.preventDefault();
      setDraggedIdx({ kind, i });
    },
    [],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (!draggedIdx) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * PZ_W;
      const py = ((e.clientY - rect.top) / rect.height) * PZ_H;
      const { re, im } = fromPzPx(px, py);
      const reClamped = Math.max(-PZ_RANGE * 0.95, Math.min(PZ_RANGE * 0.95, re));
      const imClamped = Math.max(-PZ_RANGE * 0.95, Math.min(PZ_RANGE * 0.95, im));

      setTf((prev) => {
        const next = JSON.parse(JSON.stringify(prev)) as TransferFunction;
        const list = draggedIdx.kind === "pole" ? next.poles : next.zeros;
        const item = list[draggedIdx.i];
        // jeśli element jest częścią pary sprzężonej, znajdź i zaktualizuj
        if (Math.abs(item.im) > 1e-6) {
          const conjIdx = list.findIndex(
            (x: Complex, k: number) =>
              k !== draggedIdx.i &&
              Math.abs(x.re - item.re) < 1e-6 &&
              Math.abs(x.im + item.im) < 1e-6,
          );
          list[draggedIdx.i] = { re: reClamped, im: imClamped };
          if (conjIdx >= 0) {
            list[conjIdx] = { re: reClamped, im: -imClamped };
          }
        } else {
          list[draggedIdx.i] = { re: reClamped, im: 0 };
        }
        return next;
      });
    },
    [draggedIdx],
  );

  const handleMouseUp = useCallback(() => {
    setDraggedIdx(null);
  }, []);

  // ─── obliczenia ────
  const stepSamples = useMemo(
    () => stepResponse(tf, 10, 0.01),
    [tf],
  );

  const bodeSamples = useMemo(() => {
    const omegas: number[] = [];
    for (let logW = -2; logW <= 2; logW += 0.05) {
      omegas.push(Math.pow(10, logW));
    }
    return omegas.map((w) => {
      const r = evalTF(tf, { re: 0, im: w });
      const mag = Math.sqrt(r.re * r.re + r.im * r.im);
      const phase = Math.atan2(r.im, r.re) * (180 / Math.PI);
      return { w, magDb: 20 * Math.log10(Math.max(1e-12, mag)), phase };
    });
  }, [tf]);

  // Wartość ustalona y_ss = G(0)
  const ySS = (() => {
    const G0 = evalTF(tf, { re: 0, im: 0 });
    return G0.re;
  })();

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
        <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
          presety transmitancji
        </div>
        <div className="grid gap-1.5 grid-cols-2 sm:grid-cols-3">
          {PRESETS.map((p, i) => (
            <button
              key={p.name}
              onClick={() => applyPreset(i)}
              className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                presetIdx === i
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pole-zero map */}
        <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
          <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
            pole-zero map · ŁAP I CIĄGNIJ
          </div>
          <svg
            ref={svgRef}
            width="100%"
            viewBox={`0 0 ${PZ_W} ${PZ_H}`}
            className="block"
            style={{ cursor: draggedIdx ? "grabbing" : "default" }}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {/* obszar stabilny — lewa półpłaszczyzna */}
            <rect
              x={pzX(-PZ_RANGE)}
              y={PZ_PAD}
              width={pzX(0) - pzX(-PZ_RANGE)}
              height={PZ_H - 2 * PZ_PAD}
              fill="var(--c-reference)"
              opacity={0.08}
            />
            {/* niestabilny — prawa */}
            <rect
              x={pzX(0)}
              y={PZ_PAD}
              width={pzX(PZ_RANGE) - pzX(0)}
              height={PZ_H - 2 * PZ_PAD}
              fill="var(--c-error)"
              opacity={0.08}
            />
            {/* osie */}
            <line
              x1={PZ_PAD}
              x2={PZ_W - PZ_PAD}
              y1={pzY(0)}
              y2={pzY(0)}
              stroke="var(--foreground)"
              strokeWidth={1}
            />
            <line
              x1={pzX(0)}
              x2={pzX(0)}
              y1={PZ_PAD}
              y2={PZ_H - PZ_PAD}
              stroke="var(--foreground)"
              strokeWidth={1.5}
            />
            {/* siatka */}
            {[-3, -2, -1, 1, 2, 3].map((v) => (
              <g key={`g-${v}`}>
                <line
                  x1={pzX(v)}
                  x2={pzX(v)}
                  y1={pzY(0) - 4}
                  y2={pzY(0) + 4}
                  stroke="var(--foreground)"
                />
                <line
                  x1={pzX(0) - 4}
                  x2={pzX(0) + 4}
                  y1={pzY(v)}
                  y2={pzY(v)}
                  stroke="var(--foreground)"
                />
              </g>
            ))}
            {/* etykiety osi */}
            <text
              x={PZ_W - PZ_PAD + 6}
              y={pzY(0) + 4}
              fontSize="10"
              fill="var(--foreground)"
              fontFamily="var(--font-geist-mono)"
            >
              Re(s)
            </text>
            <text
              x={pzX(0) + 6}
              y={PZ_PAD - 4}
              fontSize="10"
              fill="var(--foreground)"
              fontFamily="var(--font-geist-mono)"
            >
              Im(s)
            </text>
            <text
              x={pzX(-PZ_RANGE) + 8}
              y={PZ_H - PZ_PAD - 8}
              fontSize="9"
              fill="var(--c-reference)"
              fontFamily="var(--font-geist-mono)"
              fontWeight="600"
            >
              stabilne
            </text>
            <text
              x={pzX(PZ_RANGE) - 8}
              y={PZ_H - PZ_PAD - 8}
              fontSize="9"
              textAnchor="end"
              fill="var(--c-error)"
              fontFamily="var(--font-geist-mono)"
              fontWeight="600"
            >
              niestabilne
            </text>

            {/* zera */}
            {tf.zeros.map((z, i) => (
              <circle
                key={`z-${i}`}
                cx={pzX(z.re)}
                cy={pzY(z.im)}
                r={9}
                fill="none"
                stroke="var(--c-control)"
                strokeWidth={2.5}
                onMouseDown={handleMouseDown("zero", i)}
                style={{ cursor: "grab" }}
              />
            ))}

            {/* bieguny */}
            {tf.poles.map((p, i) => {
              const stable = p.re < 0;
              return (
                <g
                  key={`p-${i}`}
                  onMouseDown={handleMouseDown("pole", i)}
                  style={{ cursor: "grab" }}
                >
                  <line
                    x1={pzX(p.re) - 7}
                    y1={pzY(p.im) - 7}
                    x2={pzX(p.re) + 7}
                    y2={pzY(p.im) + 7}
                    stroke={stable ? "var(--c-reference)" : "var(--c-error)"}
                    strokeWidth={2.5}
                  />
                  <line
                    x1={pzX(p.re) - 7}
                    y1={pzY(p.im) + 7}
                    x2={pzX(p.re) + 7}
                    y2={pzY(p.im) - 7}
                    stroke={stable ? "var(--c-reference)" : "var(--c-error)"}
                    strokeWidth={2.5}
                  />
                </g>
              );
            })}
          </svg>
          <div className="mt-2 text-[10px] text-[var(--muted)] font-mono leading-snug">
            <span style={{ color: "var(--c-reference)" }}>✕ zielone</span> — bieguny stabilne ·{" "}
            <span style={{ color: "var(--c-error)" }}>✕ czerwone</span> — niestabilne ·{" "}
            <span style={{ color: "var(--c-control)" }}>○ pomarańczowe</span> — zera ·
            pary sprzężone są zsynchronizowane
          </div>
        </div>

        {/* Step response */}
        <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
          <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
            odpowiedź skokowa y(t)
          </div>
          <StepResponsePlot samples={stepSamples} ySS={ySS} />
          <div className="mt-2 text-[10px] text-[var(--muted)] font-mono">
            y_ss = G(0) = {Number.isFinite(ySS) ? ySS.toFixed(3) : "∞ (układ z całkowaniem)"}
          </div>
        </div>
      </div>

      {/* Bode plot */}
      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
        <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
          Wykres Bode — amplituda i faza
        </div>
        <BodePlot samples={bodeSamples} />
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Pole-zero map</strong> jest jedną z najsilniejszych
          wizualizacji w klasycznej automatyce. Każdy biegun ma{" "}
          <em>znaczenie geometryczne</em>:
        </p>
        <ul className="ml-5 list-disc text-[var(--muted)]">
          <li>
            <strong>Część rzeczywista</strong> (Re) = szybkość tłumienia.
            Bardziej ujemna = szybsze tłumienie. Dodatnia = niestabilność.
          </li>
          <li>
            <strong>Część urojona</strong> (Im) = częstotliwość oscylacji.
            Im = 0 = brak oscylacji (czysto eksponencjalna odpowiedź).
          </li>
          <li>
            <strong>Odległość od osi urojonej</strong> = ζ·ω_n (dyssypacja
            energii).
          </li>
          <li>
            <strong>Odległość od początku układu</strong> = ω_n (częstość
            naturalna).
          </li>
        </ul>
        <p>
          <strong>Spróbuj</strong>: przeciągnij parę sprzężonych biegunów
          w stronę osi urojonej (mniejsze Re) — odpowiedź skokowa zaczyna
          oscylować coraz mocniej. Bieguny tuż przy osi → ζ → 0,
          oscylacje wieczne. Przeciągnij dalej w prawo (Re &gt; 0) — układ
          niestabilny, eksponencjalny rozjazd.
        </p>
      </div>
    </div>
  );
}

// ─── pomocnicze plotty ────────────────────────────────────────────────

const PLOT_W = 420;
const PLOT_H = 200;
const PL_PAD_L = 40;
const PL_PAD_R = 12;
const PL_PAD_T = 12;
const PL_PAD_B = 28;

function StepResponsePlot({
  samples,
  ySS,
}: {
  samples: { t: number; y: number }[];
  ySS: number;
}) {
  const yMin = Math.min(-0.5, ...samples.map((s) => s.y), ySS - 0.5);
  const yMax = Math.max(1.5, ...samples.map((s) => s.y), ySS + 0.5);
  const yRange = yMax - yMin;
  const sx = (t: number) =>
    r2(PL_PAD_L + (t / 10) * (PLOT_W - PL_PAD_L - PL_PAD_R));
  const sy = (y: number) =>
    r2(
      PLOT_H -
        PL_PAD_B -
        ((y - yMin) / yRange) * (PLOT_H - PL_PAD_T - PL_PAD_B),
    );
  const pts = samples.map((s) => `${sx(s.t)},${sy(s.y)}`).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} className="block">
      <rect
        x={PL_PAD_L}
        y={PL_PAD_T}
        width={PLOT_W - PL_PAD_L - PL_PAD_R}
        height={PLOT_H - PL_PAD_T - PL_PAD_B}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />
      {/* siatka X */}
      {[0, 2, 4, 6, 8, 10].map((v) => (
        <g key={`gx-${v}`}>
          <line
            x1={sx(v)}
            x2={sx(v)}
            y1={PL_PAD_T}
            y2={PLOT_H - PL_PAD_B}
            stroke="var(--panel-border)"
            strokeDasharray="2 3"
          />
          <text
            x={sx(v)}
            y={PLOT_H - PL_PAD_B + 14}
            fontSize="9"
            textAnchor="middle"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {v}
          </text>
        </g>
      ))}
      {/* siatka Y */}
      {[yMin, (yMin + yMax) / 2, yMax].map((v, i) => (
        <g key={`gy-${i}`}>
          <line
            x1={PL_PAD_L}
            x2={PLOT_W - PL_PAD_R}
            y1={sy(v)}
            y2={sy(v)}
            stroke="var(--panel-border)"
            strokeDasharray="2 3"
          />
          <text
            x={PL_PAD_L - 4}
            y={sy(v) + 3}
            fontSize="9"
            textAnchor="end"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {v.toFixed(1)}
          </text>
        </g>
      ))}
      {/* linia 0 */}
      <line
        x1={PL_PAD_L}
        x2={PLOT_W - PL_PAD_R}
        y1={sy(0)}
        y2={sy(0)}
        stroke="var(--c-reference)"
        strokeDasharray="4 3"
      />
      {/* y_ss */}
      {Number.isFinite(ySS) && (
        <line
          x1={PL_PAD_L}
          x2={PLOT_W - PL_PAD_R}
          y1={sy(ySS)}
          y2={sy(ySS)}
          stroke="var(--c-disturb)"
          strokeDasharray="4 3"
          opacity={0.6}
        />
      )}
      {/* skok jednostkowy r=1 */}
      <line
        x1={PL_PAD_L}
        x2={PLOT_W - PL_PAD_R}
        y1={sy(1)}
        y2={sy(1)}
        stroke="var(--c-reference)"
        strokeWidth={1}
        strokeDasharray="2 2"
        opacity={0.5}
      />
      {/* odpowiedź */}
      <polyline
        points={pts}
        fill="none"
        stroke="var(--c-measure)"
        strokeWidth={2}
      />
      <text
        x={PLOT_W - PL_PAD_R - 4}
        y={PL_PAD_T + 10}
        fontSize="9"
        textAnchor="end"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        t [s]
      </text>
    </svg>
  );
}

function BodePlot({
  samples,
}: {
  samples: { w: number; magDb: number; phase: number }[];
}) {
  // Dwa subploty: 0..PLOT_H/2 dla magnitude, PLOT_H/2..PLOT_H dla phase
  const W = 600;
  const H = 280;
  const PAD = { L: 40, R: 12, T: 14, B: 26 };
  const SUBH = (H - PAD.T - PAD.B) / 2 - 8;

  const logWMin = -2;
  const logWMax = 2;
  const magMin = -60;
  const magMax = 40;
  const phaseMin = -270;
  const phaseMax = 90;

  const sx = (w: number) =>
    r2(
      PAD.L +
        ((Math.log10(w) - logWMin) / (logWMax - logWMin)) *
          (W - PAD.L - PAD.R),
    );
  const symagY = (db: number) =>
    r2(
      PAD.T +
        ((magMax - db) / (magMax - magMin)) * SUBH,
    );
  const syphY = (ph: number) =>
    r2(
      PAD.T + SUBH + 16 +
        ((phaseMax - ph) / (phaseMax - phaseMin)) * SUBH,
    );

  const magPts = samples.map((s) => `${sx(s.w)},${symagY(s.magDb)}`).join(" ");
  // Phase needs to be "unwrapped" for nice plot. Simple unwrap.
  const phaseUnwrapped: number[] = [];
  let offset = 0;
  for (let i = 0; i < samples.length; i++) {
    let ph = samples[i].phase;
    if (i > 0) {
      const prev = phaseUnwrapped[i - 1];
      while (ph + offset - prev > 180) offset -= 360;
      while (ph + offset - prev < -180) offset += 360;
    }
    phaseUnwrapped.push(ph + offset);
  }
  const phasePts = samples
    .map((s, i) => `${sx(s.w)},${syphY(phaseUnwrapped[i])}`)
    .join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
      {/* magnitude subplot bg */}
      <rect
        x={PAD.L}
        y={PAD.T}
        width={W - PAD.L - PAD.R}
        height={SUBH}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />
      {/* phase subplot bg */}
      <rect
        x={PAD.L}
        y={PAD.T + SUBH + 16}
        width={W - PAD.L - PAD.R}
        height={SUBH}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />

      {/* siatka logarytmiczna w X */}
      {[-2, -1, 0, 1, 2].map((logW) => {
        const w = Math.pow(10, logW);
        return (
          <g key={`gx-${logW}`}>
            <line
              x1={sx(w)}
              x2={sx(w)}
              y1={PAD.T}
              y2={PAD.T + SUBH}
              stroke="var(--panel-border)"
              strokeDasharray="2 3"
            />
            <line
              x1={sx(w)}
              x2={sx(w)}
              y1={PAD.T + SUBH + 16}
              y2={PAD.T + 2 * SUBH + 16}
              stroke="var(--panel-border)"
              strokeDasharray="2 3"
            />
            <text
              x={sx(w)}
              y={H - PAD.B + 14}
              fontSize="9"
              textAnchor="middle"
              fill="var(--muted)"
              fontFamily="var(--font-geist-mono)"
            >
              10{logW}
            </text>
          </g>
        );
      })}

      {/* magnitude — siatka dB */}
      {[-60, -40, -20, 0, 20, 40].map((db) => (
        <g key={`gym-${db}`}>
          <line
            x1={PAD.L}
            x2={W - PAD.R}
            y1={symagY(db)}
            y2={symagY(db)}
            stroke="var(--panel-border)"
            strokeDasharray="2 3"
          />
          <text
            x={PAD.L - 3}
            y={symagY(db) + 3}
            fontSize="9"
            textAnchor="end"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {db}
          </text>
        </g>
      ))}

      {/* phase — siatka stopni */}
      {[-270, -180, -90, 0, 90].map((p) => (
        <g key={`gyp-${p}`}>
          <line
            x1={PAD.L}
            x2={W - PAD.R}
            y1={syphY(p)}
            y2={syphY(p)}
            stroke="var(--panel-border)"
            strokeDasharray="2 3"
          />
          <text
            x={PAD.L - 3}
            y={syphY(p) + 3}
            fontSize="9"
            textAnchor="end"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {p}°
          </text>
        </g>
      ))}

      {/* odniesienia 0 dB i -180° */}
      <line
        x1={PAD.L}
        x2={W - PAD.R}
        y1={symagY(0)}
        y2={symagY(0)}
        stroke="var(--c-disturb)"
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <line
        x1={PAD.L}
        x2={W - PAD.R}
        y1={syphY(-180)}
        y2={syphY(-180)}
        stroke="var(--c-disturb)"
        strokeWidth={1}
        strokeDasharray="4 3"
      />

      {/* krzywe */}
      <polyline
        points={magPts}
        fill="none"
        stroke="var(--c-measure)"
        strokeWidth={2}
      />
      <polyline
        points={phasePts}
        fill="none"
        stroke="var(--c-control)"
        strokeWidth={2}
      />

      {/* etykiety */}
      <text
        x={PAD.L + 8}
        y={PAD.T + 12}
        fontSize="10"
        fill="var(--c-measure)"
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        |G(jω)| [dB]
      </text>
      <text
        x={PAD.L + 8}
        y={PAD.T + SUBH + 30}
        fontSize="10"
        fill="var(--c-control)"
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        ∠G(jω) [°]
      </text>
      <text
        x={W - PAD.R - 4}
        y={H - 4}
        fontSize="9"
        textAnchor="end"
        fill="var(--muted)"
        fontFamily="var(--font-geist-mono)"
      >
        ω [rad/s, skala log]
      </text>
    </svg>
  );
}
