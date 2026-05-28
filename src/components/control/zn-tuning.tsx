"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "./time-series-chart";
import { ParameterSliders } from "./parameter-sliders";
import {
  THIRD_ORDER_KU,
  THIRD_ORDER_TU,
  thirdOrderRhs,
  thirdOrderOutput,
} from "@/lib/plants/third-order";
import { rk4Step } from "@/lib/numerics/rk4";
import { makePID } from "@/lib/controllers/pid";
import { r2 } from "@/lib/utils";
import { Math as M, MathBlock } from "@/components/ui/math";

const T_MAX = 25;
const DT = 0.01;
const REF = 1.0;

type Sample = { t: number; y: number; u: number };

function simulate(Kp: number, Ki: number, Kd: number) {
  const f = thirdOrderRhs();
  const ctrl = makePID({ Kp, Ki, Kd });
  let state = [0, 0, 0];
  let t = 0;
  const samples: Sample[] = [{ t: 0, y: 0, u: 0 }];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i < N; i++) {
    const y = thirdOrderOutput(state);
    const u = ctrl.step(REF, y, DT).u;
    state = rk4Step(f, state, u, t, DT);
    t += DT;
    if (i % 5 === 0) {
      samples.push({ t: r2(t), y: r2(thirdOrderOutput(state)), u: r2(u) });
    }
  }
  return samples;
}

const Ku = THIRD_ORDER_KU;
const Tu = THIRD_ORDER_TU;

const PRESETS = {
  ultimate: {
    label: "P @ K_u (granica oscylacji)",
    Kp: Ku,
    Ki: 0,
    Kd: 0,
    note: "Czysto proporcjonalny przy K_p = K_u. Zamknięta pętla oscyluje stale z okresem T_u — to definicja punktu krytycznego.",
  },
  classic: {
    label: "Z-N classic",
    Kp: 0.6 * Ku,
    Ki: (1.2 * Ku) / Tu,
    Kd: 0.075 * Ku * Tu,
    note: "Klasyczna recepta Z-N. ~25% przeregulowania. Standardowy punkt startowy w przemyśle.",
  },
  pessen: {
    label: "Pessen Integral",
    Kp: 0.7 * Ku,
    Ki: (1.75 * Ku) / Tu,
    Kd: (0.105 * Ku * Tu),
    note: "Wariant z silniejszym I — szybsze, ale więcej przeregulowania.",
  },
  noOvershoot: {
    label: "Z-N no-overshoot",
    Kp: 0.2 * Ku,
    Ki: (0.4 * Ku) / Tu,
    Kd: (Ku * Tu) / 15,
    note: 'Wariant „some-overshoot" zmodyfikowany pod brak przeregulowania. Wolniejsze, gładkie.',
  },
};

type PresetKey = keyof typeof PRESETS;

export function ZNTuning() {
  const [Kp, setKp] = useState(PRESETS.classic.Kp);
  const [Ki, setKi] = useState(PRESETS.classic.Ki);
  const [Kd, setKd] = useState(PRESETS.classic.Kd);
  const [activePreset, setActivePreset] = useState<PresetKey | null>("classic");

  const samples = useMemo(() => simulate(Kp, Ki, Kd), [Kp, Ki, Kd]);

  const apply = (key: PresetKey) => {
    const p = PRESETS[key];
    setKp(p.Kp);
    setKi(p.Ki);
    setKd(p.Kd);
    setActivePreset(key);
  };

  const onUserEdit = (
    setter: (n: number) => void,
  ): ((n: number) => void) => {
    return (n: number) => {
      setter(n);
      setActivePreset(null);
    };
  };

  // metryki
  const peak = samples.reduce((a, s) => Math.max(a, s.y), 0);
  const overshoot = peak > REF ? ((peak - REF) / REF) * 100 : 0;
  let settling: number | null = null;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (Math.abs(samples[i].y - REF) > 0.02) {
      settling = i + 1 < samples.length ? samples[i + 1].t : null;
      break;
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="wzmocnienia"
            params={[
              {
                name: "Kp",
                label: "K_p",
                min: 0,
                max: 12,
                step: 0.1,
                value: Kp,
                onChange: onUserEdit(setKp),
                precision: 2,
              },
              {
                name: "Ki",
                label: "K_i",
                min: 0,
                max: 5,
                step: 0.05,
                value: Ki,
                onChange: onUserEdit(setKi),
                precision: 2,
              },
              {
                name: "Kd",
                label: "K_d",
                min: 0,
                max: 5,
                step: 0.05,
                value: Kd,
                onChange: onUserEdit(setKd),
                precision: 2,
              },
            ]}
            onReset={() => apply("classic")}
          />

          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              presety Z-N
            </div>
            <div className="grid gap-1.5">
              {(Object.keys(PRESETS) as PresetKey[]).map((k) => (
                <button
                  key={k}
                  onClick={() => apply(k)}
                  className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                    activePreset === k
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {PRESETS[k].label}
                </button>
              ))}
            </div>
            <div className="mt-2 text-[11px] text-[var(--muted)] leading-snug">
              {activePreset
                ? PRESETS[activePreset].note
                : "Modyfikujesz suwakami — żaden preset nie jest aktywny."}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              dane Z-N dla tego planta
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">K_u (gain ultim.)</span>
              <span className="text-right">{Ku.toFixed(2)}</span>
              <span className="text-[var(--muted)]">T_u (okres)</span>
              <span className="text-right">{Tu.toFixed(3)} s</span>
              <span className="text-[var(--muted)]">peak |y|</span>
              <span className="text-right">{peak.toFixed(3)}</span>
              <span className="text-[var(--muted)]">M_p</span>
              <span className="text-right">{overshoot.toFixed(1)} %</span>
              <span className="text-[var(--muted)]">t_s (±2%)</span>
              <span className="text-right">
                {settling !== null ? `${settling.toFixed(2)} s` : `> ${T_MAX} s`}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3">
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
                color: "var(--c-measure)",
                data: samples.map((s) => ({ t: s.t, y: s.y })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-0.2, 2.0]}
            xLabel="t [s]"
            yLabel="y"
            annotations={[
              {
                type: "hband",
                y: [0.98, 1.02],
                color: "var(--c-reference)",
              },
            ]}
            height={220}
          />
          <TimeSeriesChart
            series={[
              {
                label: "u (sterowanie)",
                color: "var(--c-control)",
                data: samples.map((s) => ({ t: s.t, y: s.u })),
              },
            ]}
            xRange={[0, T_MAX]}
            yRange={[-2, 12]}
            xLabel="t [s]"
            yLabel="u"
            height={140}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Recepta Zieglera-Nicholsa</strong> (zamknięta pętla, 1942).
          Procedura w trzech krokach:
        </p>
        <ol className="ml-5 list-decimal text-[var(--muted)] space-y-1">
          <li>
            Wyłącz I i D (<M tex="K_i = K_d = 0" />
            ), zwiększaj <M tex="K_p" /> aż pętla zacznie oscylować ze
            stałą amplitudą — to jest wzmocnienie krytyczne <M tex="K_u" />.
          </li>
          <li>
            Zmierz okres oscylacji <M tex="T_u" />.
          </li>
          <li>Odczytaj wzmocnienia z tabeli:</li>
        </ol>
        <MathBlock tex="\text{Z-N classic:}\quad K_p = 0.6\,K_u,\quad T_i = T_u/2,\quad T_d = T_u/8 \;\Rightarrow\; K_i = K_p/T_i,\; K_d = K_p\,T_d." />
        <p>
          Recepta jest <em>punktem startowym</em>, nie końcowym — daje typowo
          ~25% przeregulowania, co dla wielu zastosowań jest za dużo.
          Standardowo dostraja się dalej ręcznie albo wybiera wariant „no
          overshoot" / „some overshoot". Dla układów z dużym opóźnieniem
          transportowym (procesowych) bardziej miarodajna jest druga metoda
          Z-N — z odpowiedzi skokowej w otwartej pętli (parametry{" "}
          <M tex="L" />, <M tex="T" />). Tutaj pokazujemy wariant z domkniętą
          pętlą jako pedagogicznie najprostszy.
        </p>
        <p className="text-[var(--muted)]">
          <strong>Spróbuj</strong>: wybierz preset „P @ K_u" — zobaczysz
          oscylacje stałej amplitudy z okresem ≈ {Tu.toFixed(2)} s. Dla
          wartości <M tex="K_p" /> nieco większej niż <M tex="K_u" /> układ
          się rozbiega; mniejszej — oscylacje wygasają. Punkt krytyczny jest
          „na ostrzu noża".
        </p>
      </div>
    </div>
  );
}
