"use client";

import { useMemo } from "react";
import { r2 } from "@/lib/utils";

export type Series = {
  label: string;
  color: string;
  data: { t: number; y: number }[];
  dashed?: boolean;
};

export type Annotation =
  | { type: "vline"; x: number; label?: string; color?: string }
  | {
      type: "hline";
      y: number;
      label?: string;
      color?: string;
      dashed?: boolean;
    }
  | { type: "hband"; y: [number, number]; label?: string; color?: string };

type Props = {
  series: Series[];
  xRange: [number, number];
  yRange: [number, number];
  width?: number;
  height?: number;
  xLabel?: string;
  yLabel?: string;
  annotations?: Annotation[];
};

const PAD_L = 50;
const PAD_R = 16;
const PAD_T = 28;
const PAD_B = 32;

/**
 * Generyczny wykres czasowy SVG. Bez zewnętrznych zależności.
 *
 * — Wszystkie współrzędne zaokrąglane przez `r2` (CLAUDE.md § 6.1) żeby
 *   uniknąć hydration mismatchu z FP precision.
 * — Annotacje renderowane PRZED seriami, żeby linia pomiarowa była na wierzchu.
 * — Legenda nad obszarem wykresu, w jednym wierszu.
 */
export function TimeSeriesChart({
  series,
  xRange,
  yRange,
  width = 720,
  height = 280,
  xLabel,
  yLabel,
  annotations = [],
}: Props) {
  const W = width;
  const H = height;
  const PW = W - PAD_L - PAD_R;
  const PH = H - PAD_T - PAD_B;

  const sx = (t: number) =>
    r2(PAD_L + ((t - xRange[0]) / (xRange[1] - xRange[0])) * PW);
  const sy = (y: number) =>
    r2(
      PAD_T +
        (1 - (y - yRange[0]) / (yRange[1] - yRange[0])) * PH,
    );

  const xTicks = useMemo(() => {
    const n = 6;
    return Array.from({ length: n }, (_, i) => {
      const v = xRange[0] + (i / (n - 1)) * (xRange[1] - xRange[0]);
      return r2(v);
    });
  }, [xRange]);

  const yTicks = useMemo(() => {
    const n = 5;
    return Array.from({ length: n }, (_, i) => {
      const v = yRange[0] + (i / (n - 1)) * (yRange[1] - yRange[0]);
      return r2(v);
    });
  }, [yRange]);

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block">
      {/* tło wykresu */}
      <rect
        x={PAD_L}
        y={PAD_T}
        width={PW}
        height={PH}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />

      {/* siatka i etykiety osi */}
      {yTicks.map((v) => (
        <g key={`yg-${v}`}>
          <line
            x1={PAD_L}
            x2={PAD_L + PW}
            y1={sy(v)}
            y2={sy(v)}
            stroke="var(--panel-border)"
            strokeDasharray="2 4"
          />
          <text
            x={PAD_L - 5}
            y={sy(v) + 3}
            fontSize="10"
            textAnchor="end"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {v}
          </text>
        </g>
      ))}
      {xTicks.map((v) => (
        <g key={`xg-${v}`}>
          <line
            x1={sx(v)}
            x2={sx(v)}
            y1={PAD_T}
            y2={PAD_T + PH}
            stroke="var(--panel-border)"
            strokeDasharray="2 4"
          />
          <text
            x={sx(v)}
            y={PAD_T + PH + 14}
            fontSize="10"
            textAnchor="middle"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {v}
          </text>
        </g>
      ))}

      {/* annotations — pod seriami */}
      {annotations.map((a, i) => {
        if (a.type === "hband") {
          return (
            <rect
              key={`an-${i}`}
              x={PAD_L}
              y={sy(a.y[1])}
              width={PW}
              height={Math.max(0, sy(a.y[0]) - sy(a.y[1]))}
              fill={a.color ?? "var(--c-reference)"}
              opacity={0.13}
            />
          );
        }
        if (a.type === "hline") {
          return (
            <g key={`an-${i}`}>
              <line
                x1={PAD_L}
                x2={PAD_L + PW}
                y1={sy(a.y)}
                y2={sy(a.y)}
                stroke={a.color ?? "var(--c-reference)"}
                strokeWidth={1.5}
                strokeDasharray={a.dashed === false ? undefined : "5 4"}
              />
              {a.label && (
                <text
                  x={PAD_L + PW - 4}
                  y={sy(a.y) - 3}
                  fontSize="10"
                  textAnchor="end"
                  fill={a.color ?? "var(--c-reference)"}
                  fontFamily="var(--font-geist-mono)"
                >
                  {a.label}
                </text>
              )}
            </g>
          );
        }
        // vline
        return (
          <g key={`an-${i}`}>
            <line
              x1={sx(a.x)}
              x2={sx(a.x)}
              y1={PAD_T}
              y2={PAD_T + PH}
              stroke={a.color ?? "var(--c-disturb)"}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            {a.label && (
              <text
                x={sx(a.x) + 4}
                y={PAD_T + 12}
                fontSize="10"
                fill={a.color ?? "var(--c-disturb)"}
                fontFamily="var(--font-geist-mono)"
              >
                {a.label}
              </text>
            )}
          </g>
        );
      })}

      {/* serie */}
      {series.map((s, idx) => {
        if (s.data.length === 0) return null;
        const pts = s.data.map((p) => `${sx(p.t)},${sy(p.y)}`).join(" ");
        return (
          <polyline
            key={`s-${idx}`}
            points={pts}
            fill="none"
            stroke={s.color}
            strokeWidth={1.8}
            strokeDasharray={s.dashed ? "4 3" : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        );
      })}

      {/* legenda — nad obszarem wykresu */}
      <g transform={`translate(${PAD_L} 14)`}>
        {series.map((s, i) => (
          <g
            key={`leg-${i}`}
            transform={`translate(${i * Math.max(110, PW / Math.max(2, series.length))} 0)`}
          >
            <line
              x1={0}
              x2={18}
              y1={0}
              y2={0}
              stroke={s.color}
              strokeWidth={2.5}
              strokeDasharray={s.dashed ? "3 2" : undefined}
            />
            <text
              x={24}
              y={3}
              fontSize="10"
              fill="var(--foreground)"
              fontFamily="var(--font-geist-mono)"
            >
              {s.label}
            </text>
          </g>
        ))}
      </g>

      {/* tytuły osi */}
      {xLabel && (
        <text
          x={PAD_L + PW / 2}
          y={H - 4}
          fontSize="11"
          textAnchor="middle"
          fill="var(--foreground)"
          fontFamily="var(--font-geist-mono)"
        >
          {xLabel}
        </text>
      )}
      {yLabel && (
        <text
          transform={`translate(12 ${PAD_T + PH / 2}) rotate(-90)`}
          fontSize="11"
          textAnchor="middle"
          fill="var(--foreground)"
          fontFamily="var(--font-geist-mono)"
        >
          {yLabel}
        </text>
      )}
    </svg>
  );
}
