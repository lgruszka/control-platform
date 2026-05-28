"use client";

import { useEffect, useRef, useState } from "react";
import { Math as M, MathBlock } from "@/components/ui/math";
import { useAnimationFrame } from "@/lib/hooks";
import { r2 } from "@/lib/utils";

/**
 * Animowany schemat blokowy pętli sprzężenia zwrotnego. Dwa tryby:
 *   - closed loop:  r → Σ → C → P → y → (z powrotem do Σ)
 *   - open loop:    r → C → P → y  (bez zwrotu)
 *
 * Animowane „pakiety" (kropki) płyną wzdłuż linii — żeby widać było,
 * dokąd idzie sygnał. Kolor zgodnie z paletą platformy:
 *   r (referencja) — zielony, u (sterowanie) — pomarańczowy,
 *   y (wyjście) — niebieski, e (uchyb) — czerwony.
 */

const W = 720;
const H = 220;

// pozycje bloków
const BLOCKS = {
  sum: { x: 130, y: 110, r: 18, label: "Σ" },
  ctrl: { x: 250, y: 110, w: 80, h: 50, label: "C(s)" },
  plant: { x: 440, y: 110, w: 100, h: 60, label: "P(s)" },
};

// punkty linii
const POINTS = {
  rIn: { x: 30, y: 110 },
  sumIn: { x: BLOCKS.sum.x - BLOCKS.sum.r, y: BLOCKS.sum.y },
  sumOut: { x: BLOCKS.sum.x + BLOCKS.sum.r, y: BLOCKS.sum.y },
  ctrlIn: { x: BLOCKS.ctrl.x - BLOCKS.ctrl.w / 2, y: BLOCKS.ctrl.y },
  ctrlOut: { x: BLOCKS.ctrl.x + BLOCKS.ctrl.w / 2, y: BLOCKS.ctrl.y },
  plantIn: { x: BLOCKS.plant.x - BLOCKS.plant.w / 2, y: BLOCKS.plant.y },
  plantOut: { x: BLOCKS.plant.x + BLOCKS.plant.w / 2, y: BLOCKS.plant.y },
  yOut: { x: 680, y: 110 },
  // pętla zwrotna
  fbDown: { x: 610, y: 110 },
  fbBottom: { x: 610, y: 190 },
  fbLeftBottom: { x: BLOCKS.sum.x, y: 190 },
  fbBackToSum: { x: BLOCKS.sum.x, y: BLOCKS.sum.y + BLOCKS.sum.r },
};

type Mode = "closed" | "open";

export function FeedbackLoopDiagram() {
  const [mode, setMode] = useState<Mode>("closed");
  const [running, setRunning] = useState(true);
  const phaseRef = useRef(0);
  const [, force] = useState(0);

  useAnimationFrame((dt) => {
    phaseRef.current = (phaseRef.current + dt * 0.5) % 1;
    force((c) => (c + 1) % 1000);
  }, running);

  // Pozycje cząstek wzdłuż pętli, ożywione w czasie
  const t = phaseRef.current;

  // Segments dla closed loop (z procentami pełnego cyklu)
  const closedSegs = [
    { from: POINTS.rIn, to: POINTS.sumIn, color: "var(--c-reference)", lab: "r" },
    { from: POINTS.sumOut, to: POINTS.ctrlIn, color: "var(--c-error)", lab: "e" },
    { from: POINTS.ctrlOut, to: POINTS.plantIn, color: "var(--c-control)", lab: "u" },
    { from: POINTS.plantOut, to: POINTS.yOut, color: "var(--c-measure)", lab: "y" },
  ];
  const openSegs = closedSegs; // same set, just no feedback path

  // Pakiety na pętli — każdy startuje w innej fazie
  const NUM_PACKETS = 8;
  const PACKET_RADIUS = 3;

  const interp = (from: { x: number; y: number }, to: { x: number; y: number }, frac: number) => ({
    x: from.x + (to.x - from.x) * frac,
    y: from.y + (to.y - from.y) * frac,
  });

  // Tworzymy "tor" jako sekwencję segmentów z długościami
  type Seg = { from: { x: number; y: number }; to: { x: number; y: number }; color: string };
  const segments: Seg[] =
    mode === "closed"
      ? [
          { from: POINTS.rIn, to: POINTS.sumIn, color: "var(--c-reference)" },
          { from: POINTS.sumOut, to: POINTS.ctrlIn, color: "var(--c-error)" },
          { from: POINTS.ctrlOut, to: POINTS.plantIn, color: "var(--c-control)" },
          { from: POINTS.plantOut, to: POINTS.fbDown, color: "var(--c-measure)" },
          { from: POINTS.fbDown, to: POINTS.fbBottom, color: "var(--c-measure)" },
          { from: POINTS.fbBottom, to: POINTS.fbLeftBottom, color: "var(--c-measure)" },
          { from: POINTS.fbLeftBottom, to: POINTS.fbBackToSum, color: "var(--c-measure)" },
        ]
      : [
          { from: POINTS.rIn, to: POINTS.sumIn, color: "var(--c-reference)" },
          { from: POINTS.sumOut, to: POINTS.ctrlIn, color: "var(--c-reference)" },
          { from: POINTS.ctrlOut, to: POINTS.plantIn, color: "var(--c-control)" },
          { from: POINTS.plantOut, to: POINTS.yOut, color: "var(--c-measure)" },
        ];

  // Łączna długość ścieżki, do parametryzacji jednolitej prędkości
  const lengths = segments.map((s) =>
    Math.sqrt((s.to.x - s.from.x) ** 2 + (s.to.y - s.from.y) ** 2),
  );
  const total = lengths.reduce((a, b) => a + b, 0);

  // Pozycja pakietu o fazie globalnej f ∈ [0, 1)
  const packetPos = (f: number) => {
    let dist = f * total;
    for (let i = 0; i < segments.length; i++) {
      if (dist <= lengths[i]) {
        const frac = dist / lengths[i];
        const p = interp(segments[i].from, segments[i].to, frac);
        return { ...p, color: segments[i].color };
      }
      dist -= lengths[i];
    }
    return { ...segments[0].from, color: segments[0].color };
  };

  const packets = Array.from({ length: NUM_PACKETS }, (_, i) => {
    const f = (t + i / NUM_PACKETS) % 1;
    return packetPos(f);
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
          tryb:
        </span>
        {(
          [
            { k: "closed", label: "closed-loop (ze sprzężeniem)" },
            { k: "open", label: "open-loop (bez sprzężenia)" },
          ] as const
        ).map((o) => (
          <button
            key={o.k}
            onClick={() => setMode(o.k as Mode)}
            className={`text-xs px-3 py-1 rounded font-mono transition-colors ${
              mode === o.k
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {o.label}
          </button>
        ))}
        <button
          onClick={() => setRunning(!running)}
          className="ml-auto text-xs px-3 py-1 rounded font-mono bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          {running ? "⏸ pauza" : "▶ play"}
        </button>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
        <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
          {/* linie segmentów */}
          {segments.map((s, i) => (
            <line
              key={`seg-${i}`}
              x1={s.from.x}
              y1={s.from.y}
              x2={s.to.x}
              y2={s.to.y}
              stroke={s.color}
              strokeWidth={2}
              opacity={0.4}
            />
          ))}
          {/* strzałki kierunkowe na końcach segmentów */}
          {segments.map((s, i) => {
            const dx = s.to.x - s.from.x;
            const dy = s.to.y - s.from.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len < 5) return null;
            const ux = dx / len,
              uy = dy / len;
            const tipX = s.to.x - ux * 8;
            const tipY = s.to.y - uy * 8;
            const perpX = -uy,
              perpY = ux;
            return (
              <polygon
                key={`arr-${i}`}
                points={`${s.to.x},${s.to.y} ${tipX + 4 * perpX},${tipY + 4 * perpY} ${tipX - 4 * perpX},${tipY - 4 * perpY}`}
                fill={s.color}
                opacity={0.7}
              />
            );
          })}

          {/* sumujący — Σ */}
          <circle
            cx={BLOCKS.sum.x}
            cy={BLOCKS.sum.y}
            r={BLOCKS.sum.r}
            fill="var(--panel)"
            stroke="var(--foreground)"
            strokeWidth={2}
          />
          <text
            x={BLOCKS.sum.x}
            y={BLOCKS.sum.y + 5}
            fontSize="16"
            textAnchor="middle"
            fontWeight="600"
          >
            {BLOCKS.sum.label}
          </text>
          {/* znaki "+" i "−" */}
          <text
            x={BLOCKS.sum.x - 24}
            y={BLOCKS.sum.y - 4}
            fontSize="10"
            textAnchor="middle"
            fill="var(--c-reference)"
            fontWeight="700"
          >
            +
          </text>
          {mode === "closed" && (
            <text
              x={BLOCKS.sum.x}
              y={BLOCKS.sum.y + BLOCKS.sum.r + 14}
              fontSize="10"
              textAnchor="middle"
              fill="var(--c-error)"
              fontWeight="700"
            >
              −
            </text>
          )}

          {/* controller box */}
          <rect
            x={BLOCKS.ctrl.x - BLOCKS.ctrl.w / 2}
            y={BLOCKS.ctrl.y - BLOCKS.ctrl.h / 2}
            width={BLOCKS.ctrl.w}
            height={BLOCKS.ctrl.h}
            fill="var(--panel)"
            stroke="var(--foreground)"
            strokeWidth={2}
            rx={4}
          />
          <text
            x={BLOCKS.ctrl.x}
            y={BLOCKS.ctrl.y + 5}
            fontSize="16"
            textAnchor="middle"
            fontWeight="600"
          >
            {BLOCKS.ctrl.label}
          </text>
          <text
            x={BLOCKS.ctrl.x}
            y={BLOCKS.ctrl.y + 28}
            fontSize="9"
            textAnchor="middle"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            controller
          </text>

          {/* plant box */}
          <rect
            x={BLOCKS.plant.x - BLOCKS.plant.w / 2}
            y={BLOCKS.plant.y - BLOCKS.plant.h / 2}
            width={BLOCKS.plant.w}
            height={BLOCKS.plant.h}
            fill="var(--panel)"
            stroke="var(--foreground)"
            strokeWidth={2}
            rx={4}
          />
          <text
            x={BLOCKS.plant.x}
            y={BLOCKS.plant.y + 5}
            fontSize="16"
            textAnchor="middle"
            fontWeight="600"
          >
            {BLOCKS.plant.label}
          </text>
          <text
            x={BLOCKS.plant.x}
            y={BLOCKS.plant.y + 28}
            fontSize="9"
            textAnchor="middle"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            plant
          </text>

          {/* sygnały — etykiety na liniach */}
          <text
            x={(POINTS.rIn.x + POINTS.sumIn.x) / 2}
            y={POINTS.rIn.y - 8}
            fontSize="11"
            textAnchor="middle"
            fill="var(--c-reference)"
            fontFamily="var(--font-geist-mono)"
            fontWeight="600"
          >
            r (setpoint)
          </text>
          <text
            x={(POINTS.sumOut.x + POINTS.ctrlIn.x) / 2}
            y={POINTS.sumOut.y - 8}
            fontSize="11"
            textAnchor="middle"
            fill="var(--c-error)"
            fontFamily="var(--font-geist-mono)"
            fontWeight="600"
          >
            e = r − y
          </text>
          <text
            x={(POINTS.ctrlOut.x + POINTS.plantIn.x) / 2}
            y={POINTS.ctrlOut.y - 8}
            fontSize="11"
            textAnchor="middle"
            fill="var(--c-control)"
            fontFamily="var(--font-geist-mono)"
            fontWeight="600"
          >
            u (sterowanie)
          </text>
          <text
            x={mode === "closed" ? POINTS.plantOut.x + 35 : (POINTS.plantOut.x + POINTS.yOut.x) / 2}
            y={POINTS.plantOut.y - 8}
            fontSize="11"
            fill="var(--c-measure)"
            fontFamily="var(--font-geist-mono)"
            fontWeight="600"
          >
            y (wyjście)
          </text>
          {mode === "closed" && (
            <text
              x={(POINTS.fbBottom.x + POINTS.fbLeftBottom.x) / 2}
              y={POINTS.fbBottom.y + 14}
              fontSize="10"
              textAnchor="middle"
              fill="var(--c-measure)"
              fontFamily="var(--font-geist-mono)"
            >
              pętla sprzężenia zwrotnego
            </text>
          )}

          {/* animowane pakiety sygnału */}
          {packets.map((p, i) => (
            <circle
              key={`pkt-${i}`}
              cx={r2(p.x)}
              cy={r2(p.y)}
              r={PACKET_RADIUS}
              fill={p.color}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
