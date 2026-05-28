"use client";

import { useMemo, useState } from "react";
import { TimeSeriesChart } from "@/components/control/time-series-chart";
import { ParameterSliders } from "@/components/control/parameter-sliders";
import { Math as M, MathBlock } from "@/components/ui/math";
import { r2 } from "@/lib/utils";

const T_MAX = 5;
const DT = 0.01;
const N_AGENTS = 6;

/**
 * Consensus algorithm — N agentów osiąga wspólną wartość przez
 * uśrednianie z sąsiadami w grafie komunikacyjnym.
 */

// graf cykliczny: każdy z sąsiadami numerowanymi mod N
function getNeighbors(i: number, topology: "ring" | "complete" | "star"): number[] {
  if (topology === "complete") {
    return Array.from({ length: N_AGENTS }, (_, j) => j).filter((j) => j !== i);
  }
  if (topology === "star") {
    // węzeł 0 jest centralny, reszta jest do niego podłączona
    return i === 0 ? Array.from({ length: N_AGENTS - 1 }, (_, j) => j + 1) : [0];
  }
  // ring
  return [(i - 1 + N_AGENTS) % N_AGENTS, (i + 1) % N_AGENTS];
}

function simulate(K: number, topology: "ring" | "complete" | "star") {
  // start: wartości od 0 do 5
  const initial = Array.from({ length: N_AGENTS }, (_, i) => i * 1.0);
  let x = [...initial];
  const samples: { t: number; agents: number[] }[] = [];
  const N = Math.ceil(T_MAX / DT);
  for (let i = 0; i <= N; i++) {
    if (i % 4 === 0) {
      samples.push({ t: r2(i * DT), agents: [...x] });
    }
    const xNew = [...x];
    for (let a = 0; a < N_AGENTS; a++) {
      const neighbors = getNeighbors(a, topology);
      let sumDiff = 0;
      for (const n of neighbors) sumDiff += x[n] - x[a];
      xNew[a] = x[a] + K * sumDiff * DT;
    }
    x = xNew;
  }
  return samples;
}

export function ConsensusDemo() {
  const [K, setK] = useState(2);
  const [topology, setTopology] = useState<"ring" | "complete" | "star">("ring");

  const samples = useMemo(() => simulate(K, topology), [K, topology]);

  const series = Array.from({ length: N_AGENTS }, (_, a) => ({
    label: `agent ${a + 1}`,
    color: `hsl(${(a * 360) / N_AGENTS}, 70%, 50%)`,
    data: samples.map((s) => ({ t: s.t, y: s.agents[a] })),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3">
            <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
              topologia grafu
            </div>
            <div className="grid gap-1.5">
              {(
                [
                  { k: "ring", label: "ring (sąsiedzi i±1)" },
                  { k: "complete", label: "complete (każdy z każdym)" },
                  { k: "star", label: "star (agent 1 = hub)" },
                ] as const
              ).map((o) => (
                <button
                  key={o.k}
                  onClick={() => setTopology(o.k as "ring" | "complete" | "star")}
                  className={`text-left text-xs px-2.5 py-1.5 rounded font-mono transition-colors ${
                    topology === o.k
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <ParameterSliders
            title="parametr"
            params={[
              {
                name: "K",
                label: "K (consensus gain)",
                min: 0.1,
                max: 10,
                step: 0.1,
                value: K,
                onChange: setK,
                precision: 1,
              },
            ]}
            onReset={() => setK(2)}
          />
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
            {N_AGENTS} agentów ze stanami początkowymi 0, 1, 2, …, 5.
            Każdy aktualizuje swoją wartość przez średnią różnic z
            sąsiadami. Wszyscy zbiegają do wspólnej wartości — średniej.
          </div>
        </div>
        <div className="lg:col-span-2">
          <TimeSeriesChart
            series={series}
            xRange={[0, T_MAX]}
            yRange={[-0.5, 5.5]}
            xLabel="t [s]"
            yLabel="x_i (stan agenta)"
            height={260}
          />
        </div>
      </div>
    </div>
  );
}
