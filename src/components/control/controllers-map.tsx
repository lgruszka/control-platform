"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AXIS_LABELS,
  CONTROLLERS,
  type AxisForm,
  type AxisModel,
  type AxisParam,
  type ControllerEntry,
  type Tag,
} from "@/lib/controllers-map";
import { r2 } from "@/lib/utils";

type AxisKey = "model" | "form" | "param";

type Projection = {
  x: AxisKey;
  y: AxisKey;
  z: AxisKey;
};

const PROJECTIONS: { key: string; label: string; proj: Projection }[] = [
  { key: "model-form", label: "model × forma", proj: { x: "model", y: "form", z: "param" } },
  { key: "model-param", label: "model × parametry", proj: { x: "model", y: "param", z: "form" } },
  { key: "form-param", label: "forma × parametry", proj: { x: "form", y: "param", z: "model" } },
];

// Wymiary płótna i obszar wykresu.
// PAD_L mieści najdłuższą etykietę osi Y (~13 znaków), PAD_B mieści dwa rzędy
// pod wykresem: tytuł osi X i osobny pas z legendą osi Z.
const W = 840;
const H = 600;
const PAD_L = 130;
const PAD_R = 40;
const PAD_T = 30;
const PAD_B = 150;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

const AXIS_TO_COORD: Record<AxisKey, "x" | "y" | "z"> = {
  model: "x",
  form: "y",
  param: "z",
};

function coordOf(c: ControllerEntry, axis: AxisKey): number {
  return c.axes.coords[AXIS_TO_COORD[axis]];
}

function categoryOf(
  c: ControllerEntry,
  axis: AxisKey,
): AxisModel | AxisForm | AxisParam {
  return c.axes[axis] as AxisModel | AxisForm | AxisParam;
}

function plotX(coord: number): number {
  return r2(PAD_L + coord * PLOT_W);
}
function plotY(coord: number): number {
  // Y w SVG rośnie w dół — chcemy, by wartość 1.0 była u góry.
  return r2(PAD_T + (1 - coord) * PLOT_H);
}

export function ControllersMap() {
  const [projKey, setProjKey] = useState<string>("model-form");
  const [activeTags, setActiveTags] = useState<Set<Tag>>(new Set());
  const [hovered, setHovered] = useState<string | null>(null);

  const projection =
    PROJECTIONS.find((p) => p.key === projKey)?.proj ?? PROJECTIONS[0].proj;

  const xMeta = AXIS_LABELS[projection.x];
  const yMeta = AXIS_LABELS[projection.y];
  const zMeta = AXIS_LABELS[projection.z];

  const visible = useMemo(() => {
    if (activeTags.size === 0) return CONTROLLERS;
    return CONTROLLERS.filter((c) => c.tags.some((t) => activeTags.has(t)));
  }, [activeTags]);

  /**
   * Pre-kalkulacja położeń kropek + etykiet dla aktualnego rzutu.
   * Strategia: bucket clustering po komórkach 36×18 px → kropki w tej samej
   * komórce dostają etykiety staggerowane w pionie. Skraj prawy (cx > 0.85
   * szerokości obszaru wykresu) dostaje etykietę zakotwiczoną z prawej
   * strony, żeby nie wystawała poza obszar.
   */
  const dots = useMemo(() => {
    const computed = visible.map((c) => ({
      c,
      cx: plotX(coordOf(c, projection.x)),
      cy: plotY(coordOf(c, projection.y)),
    }));

    const RIGHT_FLIP_X = PAD_L + PLOT_W * 0.85;
    const cellKey = (cx: number, cy: number) =>
      `${Math.floor(cx / 36)}_${Math.floor(cy / 18)}`;
    const buckets = new Map<string, typeof computed>();
    computed.forEach((d) => {
      const k = cellKey(d.cx, d.cy);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k)!.push(d);
    });

    const labelOffsets = new Map<
      string,
      { dx: number; dy: number; anchor: "start" | "end" }
    >();
    buckets.forEach((group) => {
      const sorted = [...group].sort((a, b) =>
        a.c.shortName.localeCompare(b.c.shortName),
      );
      sorted.forEach((d, i) => {
        const isRightEdge = d.cx > RIGHT_FLIP_X;
        const anchor: "start" | "end" = isRightEdge ? "end" : "start";
        const dx = isRightEdge ? -12 : 12;
        const dy =
          sorted.length === 1 ? 4 : (i - (sorted.length - 1) / 2) * 14 + 4;
        labelOffsets.set(d.c.slug, { dx, dy, anchor });
      });
    });

    return computed.map((d) => ({
      ...d,
      label: labelOffsets.get(d.c.slug) ?? {
        dx: 12,
        dy: 4,
        anchor: "start" as const,
      },
    }));
  }, [visible, projection]);

  const toggleTag = (t: Tag) => {
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 mb-3">
        <h3 className="text-sm font-mono uppercase tracking-[0.15em] text-[var(--muted)]">
          Mapa kontrolerów
        </h3>
        <div className="flex gap-1.5 ml-auto">
          {PROJECTIONS.map((p) => (
            <button
              key={p.key}
              onClick={() => setProjKey(p.key)}
              className={`text-xs px-2.5 py-1 rounded font-mono transition-colors ${
                projKey === p.key
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg
          width="100%"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Mapa rodzin algorytmów sterowania."
          className="block"
        >
          {/* tło wykresu */}
          <rect
            x={PAD_L}
            y={PAD_T}
            width={PLOT_W}
            height={PLOT_H}
            fill="var(--code-bg)"
            stroke="var(--panel-border)"
          />

          {/* siatka */}
          {xMeta.ticks.map((t) => (
            <line
              key={`gx-${t.value}`}
              x1={plotX(t.coord)}
              x2={plotX(t.coord)}
              y1={PAD_T}
              y2={PAD_T + PLOT_H}
              stroke="var(--panel-border)"
              strokeDasharray="2 4"
            />
          ))}
          {yMeta.ticks.map((t) => (
            <line
              key={`gy-${t.value}`}
              x1={PAD_L}
              x2={PAD_L + PLOT_W}
              y1={plotY(t.coord)}
              y2={plotY(t.coord)}
              stroke="var(--panel-border)"
              strokeDasharray="2 4"
            />
          ))}

          {/* etykiety osi X */}
          {xMeta.ticks.map((t) => (
            <text
              key={`tx-${t.value}`}
              x={plotX(t.coord)}
              y={PAD_T + PLOT_H + 18}
              fontSize="11"
              textAnchor="middle"
              fill="var(--muted)"
              fontFamily="var(--font-geist-mono)"
            >
              {t.label}
            </text>
          ))}
          <text
            x={PAD_L + PLOT_W / 2}
            y={PAD_T + PLOT_H + 42}
            fontSize="11"
            textAnchor="middle"
            fill="var(--foreground)"
            fontWeight="600"
          >
            oś X · {xMeta.title}
          </text>

          {/* etykiety osi Y */}
          {yMeta.ticks.map((t) => (
            <text
              key={`ty-${t.value}`}
              x={PAD_L - 8}
              y={plotY(t.coord) + 4}
              fontSize="11"
              textAnchor="end"
              fill="var(--muted)"
              fontFamily="var(--font-geist-mono)"
            >
              {t.label}
            </text>
          ))}
          <text
            transform={`translate(20 ${PAD_T + PLOT_H / 2}) rotate(-90)`}
            fontSize="11"
            textAnchor="middle"
            fill="var(--foreground)"
            fontWeight="600"
          >
            oś Y · {yMeta.title}
          </text>

          {/* legenda Z — własny pas pod tytułem osi X (dwie linie) */}
          <g transform={`translate(${PAD_L} ${PAD_T + PLOT_H + 70})`}>
            <text
              x={0}
              y={0}
              fontSize="10"
              fill="var(--foreground)"
              fontWeight="600"
            >
              oś Z (kodowana stylem ramki) · {zMeta.title}:
            </text>
            {zMeta.ticks.map((t, i) => (
              <g
                key={`zlg-${t.value}`}
                transform={`translate(${i * 175} 22)`}
              >
                <circle
                  cx={7}
                  cy={-3}
                  r={6.5}
                  fill="var(--panel)"
                  stroke="var(--foreground)"
                  strokeWidth={1.5}
                  strokeDasharray={zStrokeDash(t.value)}
                />
                <text x={20} y={1} fontSize="10" fill="var(--muted)">
                  {t.label}
                </text>
              </g>
            ))}
          </g>

          {/* kropki */}
          {dots.map(({ c, cx, cy, label }) => {
            const zCat = categoryOf(c, projection.z) as
              | AxisModel
              | AxisForm
              | AxisParam;
            const fill =
              c.coverage === "course" ? "var(--accent)" : "var(--panel)";
            const stroke =
              c.coverage === "course" ? "var(--accent)" : "var(--foreground)";
            const isHover = hovered === c.slug;
            const flagOnRight = label.anchor === "start";
            return (
              <g key={c.slug}>
                <Link href={c.href} aria-label={`${c.name} — ${c.subtitle}`}>
                  <g
                    onMouseEnter={() => setHovered(c.slug)}
                    onMouseLeave={() => setHovered(null)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHover ? 10 : 8}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isHover ? 2.5 : 1.8}
                      strokeDasharray={zStrokeDash(zCat)}
                      opacity={
                        activeTags.size > 0 &&
                        !c.tags.some((t) => activeTags.has(t))
                          ? 0.25
                          : 1
                      }
                    />
                    <text
                      x={cx + label.dx}
                      y={cy + label.dy}
                      fontSize="11"
                      textAnchor={label.anchor}
                      fill="var(--foreground)"
                      fontFamily="var(--font-geist-mono)"
                      fontWeight={isHover ? 600 : 500}
                    >
                      {c.shortName}
                    </text>
                    {c.flaggedAsNextModule && (
                      <circle
                        cx={cx + (flagOnRight ? 7 : -7)}
                        cy={cy - 7}
                        r={3.5}
                        fill="var(--c-disturb, #f59e0b)"
                        stroke="var(--panel)"
                        strokeWidth={1}
                      />
                    )}
                  </g>
                </Link>
              </g>
            );
          })}
        </svg>

        {hovered && <Tooltip slug={hovered} />}
      </div>

      {/* filtry tagowe */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        <span className="text-xs text-[var(--muted)] mr-2 font-mono uppercase tracking-wider self-center">
          filtry:
        </span>
        {(
          [
            "liniowy",
            "nieliniowy",
            "robust",
            "adaptive",
            "predykcyjny",
            "pasywny",
            "observer-based",
            "ciągły",
            "przełączający",
          ] as Tag[]
        ).map((t) => {
          const active = activeTags.has(t);
          return (
            <button
              key={t}
              onClick={() => toggleTag(t)}
              className={`text-xs px-2 py-0.5 rounded-full font-mono transition-colors ${
                active
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {t}
            </button>
          );
        })}
        {activeTags.size > 0 && (
          <button
            onClick={() => setActiveTags(new Set())}
            className="text-xs px-2 py-0.5 rounded-full font-mono text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            ✕ wyczyść
          </button>
        )}
      </div>

      <div className="mt-4 flex gap-4 text-xs text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ background: "var(--accent)" }}
          />
          w kursie (klik → moduł)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-3 rounded-full bg-[var(--panel)]"
            style={{ border: "1.5px solid var(--foreground)" }}
          />
          atlas (klik → /topics)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-2.5 h-2.5 rounded-full"
            style={{ background: "var(--c-disturb, #f59e0b)" }}
          />
          kolejny kandydat na pełny moduł
        </span>
      </div>
    </div>
  );
}

function zStrokeDash(z: AxisModel | AxisForm | AxisParam): string | undefined {
  // Mapuje wartość kategorialną osi Z na styl ramki.
  // 1. fixed / linear / continuous = solid (brak dasharray)
  // 2. adaptive / nonlinear / switching = dashed
  // 3. online-learning / learned / optimization = dotted
  if (z === "fixed" || z === "linear" || z === "continuous" || z === "none")
    return undefined;
  if (z === "adaptive" || z === "nonlinear" || z === "switching") return "4 3";
  return "1.5 2.5";
}

function Tooltip({ slug }: { slug: string }) {
  const c = CONTROLLERS.find((x) => x.slug === slug);
  if (!c) return null;
  return (
    <div className="absolute top-2 right-2 max-w-sm bg-[var(--panel)] border border-[var(--panel-border)] rounded-md shadow-lg p-3 text-xs pointer-events-none">
      <div className="flex items-baseline gap-2 mb-1">
        <span className="font-semibold text-sm">{c.name}</span>
        <span className="text-[var(--muted)] font-mono">
          {c.coverage === "course" ? "moduł" : "atlas"}
        </span>
      </div>
      <p className="text-[var(--muted)] leading-snug mb-2">{c.subtitle}</p>
      <div className="flex flex-wrap gap-1 mb-2">
        {c.tags.map((t) => (
          <span
            key={t}
            className="px-1.5 py-0.5 rounded bg-[var(--code-bg)] text-[10px] font-mono"
          >
            {t}
          </span>
        ))}
      </div>
      <div className="text-[10px] font-mono text-[var(--muted)] grid grid-cols-3 gap-2">
        <div>
          <div>model</div>
          <div className="text-[var(--foreground)]">{c.axes.model}</div>
        </div>
        <div>
          <div>forma</div>
          <div className="text-[var(--foreground)]">{c.axes.form}</div>
        </div>
        <div>
          <div>parametry</div>
          <div className="text-[var(--foreground)]">{c.axes.param}</div>
        </div>
      </div>
      {c.flaggedAsNextModule && (
        <div className="mt-2 text-[10px] uppercase tracking-wider text-[#f59e0b] font-mono">
          ★ kolejny kandydat na moduł
        </div>
      )}
    </div>
  );
}
