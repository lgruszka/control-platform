"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import { msdRhs, MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { r2 } from "@/lib/utils";
import { Math as M } from "@/components/ui/math";

const T_MAX = 6;
const DT = 0.005;
const REF = 1.0;

type Sample = { t: number; y: number };

function simulate(Kp: number, Ki: number, Kd: number) {
  const f = msdRhs(MSD_DEFAULTS);
  const ctrl = makePID({ Kp, Ki, Kd });
  let state = [0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const u = ctrl.step(REF, state[0], DT).u;
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 4 === 0) samples.push({ t: r2(t), y: r2(state[0]) });
  }
  return samples;
}

type Variant = {
  key: "P" | "PI" | "PD" | "PID";
  label: string;
  color: string;
  Kp: number;
  Ki: number;
  Kd: number;
  description: string;
};

export function PIDIsolation() {
  const [Kp, setKp] = useState(8);
  const [Ki, setKi] = useState(4);
  const [Kd, setKd] = useState(2);

  const variants: Variant[] = useMemo(
    () => [
      {
        key: "P",
        label: "tylko P",
        color: "var(--c-error)",
        Kp,
        Ki: 0,
        Kd: 0,
        description: "Błąd ustalony niezerowy — brak mechanizmu eliminacji uchybu.",
      },
      {
        key: "PI",
        label: "P + I",
        color: "var(--c-control)",
        Kp,
        Ki,
        Kd: 0,
        description: "Człon I zeruje uchyb ustalony, ale wprowadza opóźnienie fazowe — większe oscylacje.",
      },
      {
        key: "PD",
        label: "P + D",
        color: "var(--c-disturb)",
        Kp,
        Ki: 0,
        Kd,
        description: "D tłumi pochodną błędu — mniej oscylacji, ale uchyb ustalony zostaje.",
      },
      {
        key: "PID",
        label: "P + I + D",
        color: "var(--c-measure)",
        Kp,
        Ki,
        Kd,
        description: "Pełny PID — i bez uchybu, i z tłumieniem oscylacji.",
      },
    ],
    [Kp, Ki, Kd],
  );

  const sims = useMemo(
    () => variants.map((v) => ({ v, samples: simulate(v.Kp, v.Ki, v.Kd) })),
    [variants],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <ParameterSliders
            title="wzmocnienia (wspólne dla wszystkich wariantów)"
            params={[
              {
                name: "Kp",
                label: "K_p",
                min: 0,
                max: 30,
                step: 0.5,
                value: Kp,
                onChange: setKp,
                precision: 1,
              },
              {
                name: "Ki",
                label: "K_i",
                min: 0,
                max: 20,
                step: 0.25,
                value: Ki,
                onChange: setKi,
                precision: 2,
              },
              {
                name: "Kd",
                label: "K_d",
                min: 0,
                max: 10,
                step: 0.1,
                value: Kd,
                onChange: setKd,
                precision: 2,
              },
            ]}
            onReset={() => {
              setKp(8);
              setKi(4);
              setKd(2);
            }}
          />
          <div className="mt-3 rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            Plant: masa-sprężyna-tłumik z modułu 1 (m=1, c=2, k=4). Skok
            referencji <M tex="r = 1" /> w <M tex="t = 0" />, czas symulacji
            6 s. Cztery panele poniżej pokazują tę samą plant pod czterema
            różnymi konfiguracjami regulatora — Twoje suwaki wpływają na
            wszystkie naraz.
          </div>
        </div>
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sims.map(({ v, samples }) => (
            <MiniPanel key={v.key} variant={v} samples={samples} />
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm leading-relaxed">
        <strong>Co tu widać.</strong>{" "}
        Tylko-P stabilizuje, ale na poziomie poniżej referencji — to{" "}
        <em>uchyb ustalony</em> regulatora P na plant typu 1/(ms²+cs+k).
        Wartość: <M tex="e_{ss} = k/(k + K_p)" />, dla{" "}
        <M tex="K_p = 8" /> i <M tex="k = 4" /> daje{" "}
        <M tex="e_{ss} = 4/12 = 0.33" />. Dorzucenie I-członu zeruje błąd
        kosztem oscylacji (faza całki to −90°). D dodaje tłumienie ale
        sam nie radzi sobie z błędem ustalonym. Pełny PID łączy zalety.
        Zwiększ <M tex="K_p" /> przy <M tex="K_d = 0" /> — zobaczysz, że
        oscylacje rosną. Dorzuć <M tex="K_d" /> i wracają pod kontrolę.
      </div>
    </div>
  );
}

function MiniPanel({
  variant,
  samples,
}: {
  variant: Variant;
  samples: Sample[];
}) {
  const yFinal = samples[samples.length - 1]?.y ?? 0;
  const peak = samples.reduce((acc, s) => Math.max(acc, s.y), 0);
  const overshoot = peak > REF ? ((peak - REF) / REF) * 100 : 0;
  const ess = REF - yFinal;
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] overflow-hidden">
      <div className="px-3 py-2 border-b border-[var(--panel-border)] flex items-baseline gap-2">
        <span
          className="font-mono text-xs"
          style={{ color: variant.color }}
        >
          {variant.label}
        </span>
        <span className="ml-auto text-[10px] font-mono text-[var(--muted)]">
          K_p={variant.Kp.toFixed(1)} · K_i={variant.Ki.toFixed(2)} · K_d=
          {variant.Kd.toFixed(2)}
        </span>
      </div>
      <div className="px-2 pt-2 pb-1">
        <TimeSeriesChart
          series={[
            {
              label: "r",
              color: "var(--c-reference)",
              data: samples.map((s) => ({ t: s.t, y: REF })),
              dashed: true,
            },
            {
              label: "y",
              color: variant.color,
              data: samples.map((s) => ({ t: s.t, y: s.y })),
            },
          ]}
          xRange={[0, T_MAX]}
          yRange={[0, 1.8]}
          width={360}
          height={150}
        />
      </div>
      <div className="px-3 pb-3 flex gap-3 text-[10px] font-mono text-[var(--muted)]">
        <span>
          e_ss:{" "}
          <span
            className="text-[var(--foreground)]"
            style={{ color: Math.abs(ess) > 0.05 ? "var(--c-error)" : undefined }}
          >
            {ess.toFixed(3)}
          </span>
        </span>
        <span>
          M_p:{" "}
          <span className="text-[var(--foreground)]">
            {overshoot.toFixed(1)}%
          </span>
        </span>
      </div>
      <div className="px-3 pb-3 text-xs text-[var(--muted)] leading-snug">
        {variant.description}
      </div>
    </div>
  );
}
