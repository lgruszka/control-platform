"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { r2 } from "@/lib/utils";
import { Math as M, MathBlock } from "@/components/ui/math";

const T_MAX = 6;
const DT = 0.005;
const T_STEP = 0.5; // skok referencji w t = 0.5 s
const REF = 1.0;

type Sample = { t: number; y: number; u: number; r: number };

function simulate(
  Kp: number,
  Ki: number,
  Kd: number,
  mode: "d-on-error" | "d-on-y" | "d-on-error-filtered",
  filterN: number,
) {
  const f = msdRhs(MSD_DEFAULTS);
  const ctrl = makePID({
    Kp,
    Ki,
    Kd,
    dOnMeasurement: mode === "d-on-y",
    dFilterN: mode === "d-on-error-filtered" ? filterN : 0,
  });
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0, r: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const r = t >= T_STEP ? REF : 0;
    const u = ctrl.step(r, state[0], DT).u;
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 4 === 0) {
      samples.push({
        t: r2(t),
        y: r2(state[0]),
        u: r2(u),
        r,
      });
    }
  }
  return samples;
}

const VARIANTS: {
  mode: "d-on-error" | "d-on-y" | "d-on-error-filtered";
  label: string;
  color: string;
}[] = [
  { mode: "d-on-error", label: "D na e (klasyczny)", color: "var(--c-error)" },
  { mode: "d-on-y", label: "D na −y (PI-D form)", color: "var(--c-measure)" },
  {
    mode: "d-on-error-filtered",
    label: "D na e + filtr LP",
    color: "var(--c-control)",
  },
];

export function DerivativeKickDemo() {
  const [Kp, setKp] = useState(8);
  const [Ki, setKi] = useState(2);
  const [Kd, setKd] = useState(3);
  const [filterN, setFilterN] = useState(20);

  const sims = useMemo(
    () =>
      VARIANTS.map((v) => ({
        v,
        samples: simulate(Kp, Ki, Kd, v.mode, filterN),
      })),
    [Kp, Ki, Kd, filterN],
  );

  const peakU = sims.map(({ samples }) =>
    samples.reduce((a, s) => Math.max(a, Math.abs(s.u)), 0),
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="parametry regulatora"
            params={[
              {
                name: "Kp",
                label: "K_p",
                min: 1,
                max: 20,
                step: 0.5,
                value: Kp,
                onChange: setKp,
                precision: 1,
              },
              {
                name: "Ki",
                label: "K_i",
                min: 0,
                max: 10,
                step: 0.25,
                value: Ki,
                onChange: setKi,
                precision: 2,
              },
              {
                name: "Kd",
                label: "K_d",
                min: 0,
                max: 8,
                step: 0.25,
                value: Kd,
                onChange: setKd,
                precision: 2,
              },
              {
                name: "N",
                label: "pasmo filtra D (N)",
                unit: "rad/s",
                min: 1,
                max: 100,
                step: 1,
                value: filterN,
                onChange: setFilterN,
                precision: 0,
              },
            ]}
            onReset={() => {
              setKp(8);
              setKi(2);
              setKd(3);
              setFilterN(20);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5 text-[var(--muted)]">
            <div className="font-mono uppercase tracking-wider text-[10px] mb-1">
              peak |u| (mierzone)
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              {VARIANTS.map((v, i) => (
                <span key={v.mode} className="contents">
                  <span style={{ color: v.color }}>{v.label}</span>
                  <span className="text-right text-[var(--foreground)]">
                    {peakU[i].toFixed(2)}
                  </span>
                </span>
              ))}
            </div>
            <p className="leading-snug pt-1">
              Ostry skok r w t={T_STEP}s wymusza idealnie pochodną delty,
              której Kd · de/dt aproksymuje skokiem sięgającym aż 1/dt razy
              większym niż w wariancie z D na −y.
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <TimeSeriesChart
            series={[
              {
                label: "r (skok)",
                color: "var(--c-reference)",
                data: sims[0].samples.map((s) => ({ t: s.t, y: s.r })),
                dashed: true,
              },
              ...sims.map(({ v, samples }) => ({
                label: v.label,
                color: v.color,
                data: samples.map((s) => ({ t: s.t, y: s.y })),
              })),
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.2, 1.6]}
            xLabel="t [s]"
            yLabel="y"
            annotations={[
              {
                type: "vline",
                x: T_STEP,
                label: "skok r",
                color: "var(--c-disturb)",
              },
            ]}
            height={200}
          />
          <TimeSeriesChart
            series={sims.map(({ v, samples }) => ({
              label: v.label,
              color: v.color,
              data: samples.map((s) => ({ t: s.t, y: s.u })),
            }))}
            xRange={[0, T_MAX]}
            yRange={[-30, 30]}
            xLabel="t [s]"
            yLabel="u (uwaga: skala)"
            annotations={[
              {
                type: "vline",
                x: T_STEP,
                color: "var(--c-disturb)",
              },
            ]}
            height={200}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Derivative kick</strong>. Klasyczne PID liczy{" "}
          <M tex="D = K_d \cdot \dot e = K_d \cdot \tfrac{d}{dt}(r - y)" />.
          Gdy <M tex="r" /> jest sygnałem skokowym, <M tex="\dot r" /> jest
          impulsem Diraca, a <M tex="\dot e" /> w jednej chwili sięga{" "}
          <M tex="\Delta r / \mathrm{d}t" /> — w cyfrowej implementacji równe{" "}
          <M tex="\Delta r / T_s" />, czyli setki razy większe niż wartości
          robocze. Aktuator dostaje krótki potężny impuls, co może
          uszkodzić sprzęt albo wyjść w saturację głęboko.
        </p>
        <p>
          <strong>Rozwiązanie 1: D na pomiarze</strong>. Zauważ, że{" "}
          <M tex="\dot e = \dot r - \dot y" />. Dla układu z ciągłą dynamiką{" "}
          <M tex="\dot y" /> jest gładkie. Możemy więc liczyć{" "}
          <M tex="D = -K_d \cdot \dot y" /> — sterowanie zadziała tak samo
          dla zaburzeń (gdzie <M tex="\dot r = 0" /> i tak), ale nie zareaguje
          impulsowo na skok referencji. Ten wariant nazywa się formalnie
          <em>I-PD</em> albo <em>typu B</em> (P + I po e, D po −y).
        </p>
        <p>
          <strong>Rozwiązanie 2: filtr dolnoprzepustowy na D</strong>.
          Zostawiamy <M tex="D = K_d \cdot \dot e" />, ale przepuszczamy
          przez filtr 1. rzędu o paśmie <M tex="N" />:
        </p>
        <MathBlock tex="D_f(s) = \frac{K_d \cdot s}{1 + s/N} \cdot e(s)" />
        <p>
          Filtr zamienia idealną pochodną na pochodną „pasmowo-ograniczoną" —
          dla skoku <M tex="r" />, <M tex="D_f" /> osiąga maksimum{" "}
          <M tex="K_d \cdot N" /> (nie nieskończoności), a potem opada
          eksponencjalnie. Im większe <M tex="N" />, tym ostrzejszy filtr;{" "}
          <M tex="N \to \infty" /> odzyskuje idealne D.
        </p>
        <p>
          <strong>W praktyce</strong>: D-na-y używa się gdy referencja jest
          „brutalna" (skoki, kwadratowe sygnały), filtra — gdy mamy szum
          pomiarowy <em>i</em> łagodne referencje. Często łączy się obie
          techniki naraz.
        </p>
      </div>
    </div>
  );
}
