"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makeSMC } from "@/lib/controllers/smc";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT = 0.001;
const REF = 1.0;

type Sample = {
  t: number;
  e: number;
  edot: number;
  s: number;
  u: number;
};

function simulate(lambda: number, eta: number, e0: number, edot0: number) {
  const f = msdRhs(MSD_DEFAULTS);
  const ctrl = makeSMC(MSD_DEFAULTS, { lambda, eta });
  // x(0) = r - e(0), ẋ(0) = -ė(0) (dla r = const)
  let state = [REF - e0, -edot0];
  let t = 0;
  const samples: Sample[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    const result = ctrl.step(REF, state[0], state[1]);
    if (i % 5 === 0) {
      samples.push({
        t: r2(t),
        e: r2(REF - state[0]),
        edot: r2(-state[1]),
        s: r2(result.s),
        u: r2(result.u),
      });
    }
    if (i < N) {
      state = rk4Step(f, state, result.u, t, DT);
      t += DT;
    }
  }
  return samples;
}

// ─── Phase portrait SVG ──────────────────────────────────────────────────

const PP_W = 460;
const PP_H = 360;
const PP_PAD_L = 50;
const PP_PAD_R = 16;
const PP_PAD_T = 24;
const PP_PAD_B = 36;
const PP_PW = PP_W - PP_PAD_L - PP_PAD_R;
const PP_PH = PP_H - PP_PAD_T - PP_PAD_B;

const E_RANGE = 1.5; // ±E_RANGE w domenie e
const EDOT_RANGE = 5; // ±EDOT_RANGE w domenie ė

function ppX(e: number) {
  return r2(PP_PAD_L + ((e + E_RANGE) / (2 * E_RANGE)) * PP_PW);
}
function ppY(edot: number) {
  return r2(PP_PAD_T + (1 - (edot + EDOT_RANGE) / (2 * EDOT_RANGE)) * PP_PH);
}

function PhasePortrait({
  lambda,
  samples,
  current,
}: {
  lambda: number;
  samples: Sample[];
  current: { e: number; edot: number };
}) {
  // Manifold s = ė + λ·e = 0 → ė = -λ·e (linia prosta)
  const surfaceX1 = -E_RANGE;
  const surfaceY1 = -lambda * surfaceX1;
  const surfaceX2 = E_RANGE;
  const surfaceY2 = -lambda * surfaceX2;

  // Trajektoria
  const trail = samples
    .map((s) => `${ppX(s.e)},${ppY(s.edot)}`)
    .join(" ");

  // Wektory ramowe pola — gęsta siatka, kolor wg sgn(s)
  const arrows = useMemo(() => {
    const out: { x: number; y: number; dx: number; dy: number; sign: number }[] =
      [];
    const NX = 10;
    const NY = 8;
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NY; j++) {
        const e = -E_RANGE + (2 * E_RANGE * (i + 0.5)) / NX;
        const edot = -EDOT_RANGE + (2 * EDOT_RANGE * (j + 0.5)) / NY;
        const s = edot + lambda * e;
        // przybliżony kierunek: ė rośnie/maleje, ę = ?
        // Dla pola SMC: na osi (e, ė) trajektoria w fazie reaching wybiera
        // kierunek redukujący |s|. Pokażmy wektor proporcjonalny do (-s, -s·λ)
        // (wektor normalny do manifoldu s=0, skierowany do niego).
        const norm = 1 / Math.sqrt(1 + lambda * lambda);
        const dx = -Math.sign(s) * lambda * norm;
        const dy = -Math.sign(s) * 1 * norm;
        out.push({ x: e, y: edot, dx, dy, sign: Math.sign(s) });
      }
    }
    return out;
  }, [lambda]);

  const cur = current;

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${PP_W} ${PP_H}`}
      className="block"
      aria-label="phase portrait — trajektoria w przestrzeni (e, ė)"
    >
      {/* tło */}
      <rect
        x={PP_PAD_L}
        y={PP_PAD_T}
        width={PP_PW}
        height={PP_PH}
        fill="var(--code-bg)"
        stroke="var(--panel-border)"
      />

      {/* siatka */}
      {[-1, -0.5, 0, 0.5, 1].map((v) => (
        <g key={`ge-${v}`}>
          <line
            x1={ppX(v)}
            x2={ppX(v)}
            y1={PP_PAD_T}
            y2={PP_PAD_T + PP_PH}
            stroke="var(--panel-border)"
            strokeDasharray="2 4"
          />
          <text
            x={ppX(v)}
            y={PP_PAD_T + PP_PH + 14}
            fontSize="9"
            textAnchor="middle"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {v}
          </text>
        </g>
      ))}
      {[-4, -2, 0, 2, 4].map((v) => (
        <g key={`gd-${v}`}>
          <line
            x1={PP_PAD_L}
            x2={PP_PAD_L + PP_PW}
            y1={ppY(v)}
            y2={ppY(v)}
            stroke="var(--panel-border)"
            strokeDasharray="2 4"
          />
          <text
            x={PP_PAD_L - 4}
            y={ppY(v) + 3}
            fontSize="9"
            textAnchor="end"
            fill="var(--muted)"
            fontFamily="var(--font-geist-mono)"
          >
            {v}
          </text>
        </g>
      ))}

      {/* powierzchnia ślizgowa s = 0 */}
      <line
        x1={ppX(surfaceX1)}
        y1={ppY(surfaceY1)}
        x2={ppX(surfaceX2)}
        y2={ppY(surfaceY2)}
        stroke="var(--c-reference)"
        strokeWidth={2.5}
      />
      <text
        x={ppX(0.95)}
        y={ppY(-lambda * 0.95) - 6}
        fontSize="10"
        fill="var(--c-reference)"
        fontFamily="var(--font-geist-mono)"
        fontWeight="600"
      >
        s = 0
      </text>

      {/* wektory pola */}
      {arrows.map((a, i) => {
        const x = ppX(a.x);
        const y = ppY(a.y);
        const len = 14;
        const x2 = r2(x + a.dx * len);
        const y2 = r2(y - a.dy * len);
        const color =
          a.sign > 0 ? "var(--c-error)" : "var(--c-control)";
        return (
          <g key={`a-${i}`} opacity={0.5}>
            <line
              x1={x}
              y1={y}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth={1.2}
            />
          </g>
        );
      })}

      {/* trajektoria */}
      <polyline
        points={trail}
        fill="none"
        stroke="var(--c-measure)"
        strokeWidth={1.8}
      />

      {/* kropka stanu początkowego */}
      {samples.length > 0 && (
        <circle
          cx={ppX(samples[0].e)}
          cy={ppY(samples[0].edot)}
          r={4}
          fill="var(--c-disturb)"
          stroke="var(--panel)"
          strokeWidth={1.5}
        />
      )}

      {/* aktualny punkt */}
      <circle
        cx={ppX(cur.e)}
        cy={ppY(cur.edot)}
        r={5}
        fill="var(--c-measure)"
        stroke="var(--panel)"
        strokeWidth={1.5}
      />

      {/* tytuły osi */}
      <text
        x={PP_PAD_L + PP_PW / 2}
        y={PP_H - 4}
        fontSize="11"
        textAnchor="middle"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
      >
        e (uchyb)
      </text>
      <text
        transform={`translate(12 ${PP_PAD_T + PP_PH / 2}) rotate(-90)`}
        fontSize="11"
        textAnchor="middle"
        fill="var(--foreground)"
        fontFamily="var(--font-geist-mono)"
      >
        ė
      </text>
    </svg>
  );
}

export function SMCPhasePortrait() {
  const [lambda, setLambda] = useState(2);
  const [eta, setEta] = useState(8);
  const [e0, setE0] = useState(1.0);
  const [edot0, setEdot0] = useState(3.0);

  const samples = useMemo(
    () => simulate(lambda, eta, e0, edot0),
    [lambda, eta, e0, edot0],
  );

  const current = samples[samples.length - 1] ?? {
    e: e0,
    edot: edot0,
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry SMC"
            params={[
              {
                name: "lambda",
                label: "λ (nachylenie s)",
                min: 0.5,
                max: 6,
                step: 0.1,
                value: lambda,
                onChange: setLambda,
                precision: 2,
              },
              {
                name: "eta",
                label: "η (sgn gain)",
                min: 1,
                max: 30,
                step: 0.5,
                value: eta,
                onChange: setEta,
                precision: 1,
              },
            ]}
            onReset={() => {
              setLambda(2);
              setEta(8);
            }}
          />
          <ParameterSliders
            title="warunki początkowe"
            params={[
              {
                name: "e0",
                label: "e(0)",
                min: -1.4,
                max: 1.4,
                step: 0.1,
                value: e0,
                onChange: setE0,
                precision: 2,
              },
              {
                name: "edot0",
                label: "ė(0)",
                min: -4,
                max: 4,
                step: 0.2,
                value: edot0,
                onChange: setEdot0,
                precision: 1,
              },
            ]}
            onReset={() => {
              setE0(1.0);
              setEdot0(3.0);
            }}
          />
        </div>
        <div className="lg:col-span-2 rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
          <PhasePortrait
            lambda={lambda}
            samples={samples}
            current={{ e: current.e, edot: current.edot }}
          />
          <div className="mt-2 text-[10px] text-[var(--muted)] font-mono leading-snug">
            <span className="inline-flex items-center gap-1.5 mr-3">
              <span className="inline-block w-3 h-3 rounded-full" style={{ background: "var(--c-disturb)" }} />
              start
            </span>
            <span className="inline-flex items-center gap-1.5 mr-3">
              <span className="inline-block w-3 h-3 rounded-full" style={{ background: "var(--c-measure)" }} />
              koniec / aktualny stan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 h-0.5" style={{ background: "var(--c-reference)" }} />
              powierzchnia s = 0
            </span>
          </div>
        </div>
      </div>

      <TimeSeriesChart
        series={[
          {
            label: "e (uchyb)",
            color: "var(--c-error)",
            data: samples.map((s) => ({ t: s.t, y: s.e })),
          },
          {
            label: "s (zmienna ślizgowa)",
            color: "var(--c-control)",
            data: samples.map((s) => ({ t: s.t, y: s.s })),
          },
        ]}
        xRange={[0, T_MAX]}
        yRange={[-2, 4]}
        xLabel="t [s]"
        yLabel="e, s"
        annotations={[
          {
            type: "hline",
            y: 0,
            color: "var(--c-reference)",
            dashed: false,
          },
        ]}
        height={180}
      />

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Co tu widać.</strong> Trajektoria startuje z punktu (e₀, ė₀)
          (pomarańczowa kropka), płynie w kierunku przeciwnym do wektorów pola
          (w prawej półpłaszczyźnie s &gt; 0 — czerwone strzałki — w lewej
          s &lt; 0 — niebieskie). Po dotarciu do prostej{" "}
          <M tex="s = 0" /> (zielona) <em>ślizga się</em> po niej do origin.
          Im większe λ, tym bardziej stroma prosta — szybsza zbieżność po
          osiągnięciu manifoldu, ale dłuższa faza reaching.
        </p>
        <MathBlock tex="\dot s = \frac{1}{m}\!\Big(\!-\eta\,\mathrm{sgn}(s) - d\!\Big), \qquad V = \tfrac12 s^2 \;\Rightarrow\; \dot V \le -\frac{\eta - D}{m}\,|s|." />
        <p>
          Kandydat Lapunowa <M tex="V = s^2/2" /> jest niedodatnio
          monotoniczny pod warunkiem <M tex="\eta > D" />, gdzie{" "}
          <M tex="D = \sup_t |d(t)|" />. Czas dotarcia do{" "}
          <M tex="s = 0" /> ograniczony jest przez{" "}
          <M tex="t_{reach} \le m\,|s_0|/(\eta - D)" /> — <em>skończony</em>,
          nie asymptotyczny. To jest jakościowa różnica względem PID, gdzie
          zbieżność jest tylko asymptotyczna.
        </p>
        <p className="text-[var(--muted)]">
          <strong>Spróbuj</strong>: zwiększ η do 25 — faza reaching skraca
          się dramatycznie. Zmniejsz η do 2 — przy zaburzeniu D = 1 (które
          plant nominalnie ma) trajektoria może w ogóle nie dotrzeć do
          manifoldu, lub dryfować poza nim.
        </p>
      </div>
    </div>
  );
}
