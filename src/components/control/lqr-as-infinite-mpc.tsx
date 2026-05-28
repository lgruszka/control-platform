"use client";

import { useMemo, useState } from "react";
import { ParameterSliders } from "./parameter-sliders";
import { TimeSeriesChart } from "./time-series-chart";
import { Math as M, MathBlock } from "@/components/ui/math";
import {
  discretize,
  finiteHorizonGains,
  lqrGain,
} from "@/lib/controllers/mpc";
import { MSD_DEFAULTS } from "@/lib/plants/mass-spring-damper";
import type { Mat2, Vec2 } from "@/lib/numerics/linalg2";
import { r2 } from "@/lib/utils";

const TS = 0.1;

const A_CONT: Mat2 = [
  [0, 1],
  [-MSD_DEFAULTS.k / MSD_DEFAULTS.m, -MSD_DEFAULTS.c / MSD_DEFAULTS.m],
];
const B_CONT: Vec2 = [0, 1 / MSD_DEFAULTS.m];

export function LQRasInfiniteMPC() {
  const [logQ1, setLogQ1] = useState(1); // 10^logQ1
  const [logR, setLogR] = useState(-1); // 10^logR

  const Q1 = Math.pow(10, logQ1);
  const R = Math.pow(10, logR);

  const data = useMemo(() => {
    const Q: Mat2 = [
      [Q1, 0],
      [0, 1],
    ];
    const { Ad, Bd } = discretize(A_CONT, B_CONT, TS);
    // LQR (∞-horizon)
    const Klqr = lqrGain(Ad, Bd, Q, R);
    // K_0 dla horyzontów N = 1, 2, ..., 40
    const Ns = Array.from({ length: 40 }, (_, i) => i + 1);
    const k0vsN: { N: number; K0_x: number; K0_xdot: number }[] = [];
    for (const N of Ns) {
      const gains = finiteHorizonGains(Ad, Bd, Q, R, N);
      const K0 = gains[0];
      k0vsN.push({ N, K0_x: K0[0], K0_xdot: K0[1] });
    }
    return { Klqr, k0vsN };
  }, [Q1, R]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <ParameterSliders
            title="wagi LQR"
            params={[
              {
                name: "logQ1",
                label: "log₁₀ Q₁₁ (waga pozycji)",
                min: -1,
                max: 3,
                step: 0.1,
                value: logQ1,
                onChange: setLogQ1,
                precision: 1,
              },
              {
                name: "logR",
                label: "log₁₀ R (waga sterowania)",
                min: -3,
                max: 2,
                step: 0.1,
                value: logR,
                onChange: setLogR,
                precision: 1,
              },
            ]}
            onReset={() => {
              setLogQ1(1);
              setLogR(-1);
            }}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs space-y-1.5">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
              gain LQR (∞-horizon)
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span className="text-[var(--muted)]">K_x</span>
              <span className="text-right">{data.Klqr[0].toFixed(3)}</span>
              <span className="text-[var(--muted)]">K_ẋ</span>
              <span className="text-right">{data.Klqr[1].toFixed(3)}</span>
              <span className="text-[var(--muted)]">Q₁₁</span>
              <span className="text-right">{Q1.toFixed(2)}</span>
              <span className="text-[var(--muted)]">R</span>
              <span className="text-right">{R.toFixed(3)}</span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={[
              {
                label: "K_x (LQR ∞)",
                color: "var(--c-reference)",
                data: data.k0vsN.map((d) => ({ t: d.N, y: data.Klqr[0] })),
                dashed: true,
              },
              {
                label: "K_x (MPC z horyzontem N)",
                color: "var(--c-measure)",
                data: data.k0vsN.map((d) => ({ t: d.N, y: d.K0_x })),
              },
              {
                label: "K_ẋ (LQR ∞)",
                color: "var(--c-reference)",
                data: data.k0vsN.map((d) => ({ t: d.N, y: data.Klqr[1] })),
                dashed: true,
              },
              {
                label: "K_ẋ (MPC z horyzontem N)",
                color: "var(--c-control)",
                data: data.k0vsN.map((d) => ({ t: d.N, y: d.K0_xdot })),
              },
            ]}
            xRange={[0, 40]}
            yRange={[
              Math.min(0, data.Klqr[0] * 1.2, data.Klqr[1] * 1.2),
              Math.max(data.Klqr[0] * 1.2, data.Klqr[1] * 1.2),
            ]}
            xLabel="N (długość horyzontu MPC)"
            yLabel="gain"
            height={260}
          />
        </div>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm space-y-2 leading-relaxed">
        <p>
          <strong>Zbieżność do LQR</strong>. Dla nieograniczonego problemu
          MPC z funkcją kosztu:
        </p>
        <MathBlock tex="J = \sum_{k=0}^{N-1} \big(x_k^T Q\, x_k + R\, u_k^2\big)" />
        <p>
          gain pierwszego kroku <M tex="K_0(N)" /> wyznaczany przez
          cofającą się rekurencję Riccatiego, monotonicznie zbieżny do{" "}
          <M tex="K_{LQR}" /> z DARE (przerywana linia). Wykres pokazuje
          wprost: dla <M tex="N \ge 15" /> różnica jest znikoma — finite
          MPC <em>jest</em> już praktycznie LQR.
        </p>
        <p>
          To uzasadnia twierdzenie pedagogicznie: <strong>LQR to MPC z
          nieskończonym horyzontem</strong>. Wybór <M tex="N" /> w MPC to
          kompromis: większe <M tex="N" /> = bliżej optimum, ale droższe
          obliczeniowo (QP ma <M tex="N" /> zmiennych decyzyjnych).
        </p>
        <p>
          Dla planta drugiego rzędu z dynamiką spoczynkową w skali kilku
          sekund i krokiem MPC <M tex="T_s = 0.1" /> s wystarcza{" "}
          <M tex="N \approx 20" />. Dla cart-pole'a (czwarty rząd,
          niestabilny) typowe <M tex="N \in [30, 100]" />.
        </p>
        <p className="text-[var(--muted)]">
          <strong>Spróbuj</strong>: zwiększ <M tex="R" /> (waga sterowania)
          do 100 — gain spada, MPC będzie „leniwy". Zmniejsz do 0.001 —
          gain rośnie wykładniczo, MPC „agresywny" za cenę większego{" "}
          <M tex="u" />.
        </p>
      </div>
    </div>
  );
}
