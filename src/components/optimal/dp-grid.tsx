"use client";

import { useMemo, useState } from "react";
import { r2 } from "@/lib/utils";

/**
 * Dynamic programming na siatce — wizualizacja propagacji wartości
 * wstecz od stanu końcowego (goal). Pokazuje wprost zasadę optymalności
 * Bellmana: optymalna polityka z każdego stanu = działanie maksymalizujące
 * (natychmiastową nagrodę + V następnego stanu).
 */

type Action = "up" | "down" | "left" | "right";

const ACTIONS: { dx: number; dy: number; name: Action; arrow: string }[] = [
  { dx: 0, dy: -1, name: "up", arrow: "↑" },
  { dx: 0, dy: 1, name: "down", arrow: "↓" },
  { dx: -1, dy: 0, name: "left", arrow: "←" },
  { dx: 1, dy: 0, name: "right", arrow: "→" },
];

const W = 10;
const H = 8;
const GOAL = { x: 8, y: 1 };
const OBSTACLES = new Set([
  "3,2",
  "3,3",
  "3,4",
  "3,5",
  "6,4",
  "6,5",
  "6,6",
]);

const STEP_COST = 1;
const GOAL_REWARD = 100;
const OBSTACLE_PENALTY = 100;

function key(x: number, y: number) {
  return `${x},${y}`;
}

function runValueIteration(iterations: number): {
  V: number[][];
  policy: (Action | null)[][];
} {
  const V: number[][] = Array.from({ length: H }, () =>
    new Array(W).fill(-Infinity),
  );
  V[GOAL.y][GOAL.x] = GOAL_REWARD;

  for (let it = 0; it < iterations; it++) {
    const newV = V.map((row) => [...row]);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (x === GOAL.x && y === GOAL.y) continue;
        if (OBSTACLES.has(key(x, y))) {
          newV[y][x] = -OBSTACLE_PENALTY;
          continue;
        }
        let best = -Infinity;
        for (const a of ACTIONS) {
          const nx = x + a.dx;
          const ny = y + a.dy;
          if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
          if (OBSTACLES.has(key(nx, ny))) continue;
          const val = V[ny][nx] - STEP_COST;
          if (val > best) best = val;
        }
        if (best > -Infinity) newV[y][x] = best;
      }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) V[y][x] = newV[y][x];
  }

  // policy z V
  const policy: (Action | null)[][] = Array.from({ length: H }, () =>
    new Array(W).fill(null),
  );
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x === GOAL.x && y === GOAL.y) continue;
      if (OBSTACLES.has(key(x, y))) continue;
      let best = -Infinity;
      let bestA: Action | null = null;
      for (const a of ACTIONS) {
        const nx = x + a.dx;
        const ny = y + a.dy;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        if (OBSTACLES.has(key(nx, ny))) continue;
        const val = V[ny][nx] - STEP_COST;
        if (val > best) {
          best = val;
          bestA = a.name;
        }
      }
      policy[y][x] = bestA;
    }
  }
  return { V, policy };
}

export function DPGrid() {
  const [iters, setIters] = useState(0);
  const { V, policy } = useMemo(() => runValueIteration(iters), [iters]);

  const cellSize = 56;
  const svgW = W * cellSize + 4;
  const svgH = H * cellSize + 4;

  // znajdź zakres V dla kolorowania
  const flat = V.flat().filter((v) => Number.isFinite(v));
  const minV = flat.length ? Math.min(...flat) : 0;
  const maxV = flat.length ? Math.max(...flat) : 1;

  function colorFor(v: number): string {
    if (!Number.isFinite(v)) return "var(--code-bg)";
    if (v === -OBSTACLE_PENALTY) return "var(--c-error)";
    const t = (v - minV) / Math.max(1, maxV - minV);
    // gradient blue→green
    const g = Math.floor(120 + t * 100);
    return `rgb(${30 + (1 - t) * 60}, ${g}, ${100 + t * 80})`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
          iteracje value iteration:
        </span>
        <input
          type="range"
          min={0}
          max={30}
          step={1}
          value={iters}
          onChange={(e) => setIters(parseInt(e.target.value))}
          className="flex-1 max-w-md accent-[var(--accent)]"
        />
        <span className="font-mono text-sm">{iters} / 30</span>
        <button
          onClick={() => setIters(0)}
          className="text-xs px-3 py-1 rounded font-mono bg-[var(--code-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          ↻ reset
        </button>
      </div>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-3 overflow-x-auto">
        <svg width={svgW} height={svgH} className="block mx-auto">
          {Array.from({ length: H }, (_, y) =>
            Array.from({ length: W }, (_, x) => {
              const isGoal = x === GOAL.x && y === GOAL.y;
              const isObstacle = OBSTACLES.has(key(x, y));
              const v = V[y][x];
              const a = policy[y][x];
              const action = ACTIONS.find((aa) => aa.name === a);
              return (
                <g
                  key={`c-${x}-${y}`}
                  transform={`translate(${x * cellSize + 2} ${y * cellSize + 2})`}
                >
                  <rect
                    width={cellSize - 2}
                    height={cellSize - 2}
                    fill={
                      isGoal
                        ? "var(--c-reference)"
                        : isObstacle
                          ? "var(--c-error)"
                          : colorFor(v)
                    }
                    opacity={isObstacle ? 0.4 : isGoal ? 1 : 0.5}
                    stroke="var(--panel-border)"
                  />
                  {!isGoal && !isObstacle && Number.isFinite(v) && (
                    <>
                      <text
                        x={cellSize / 2 - 1}
                        y={cellSize / 2 - 6}
                        fontSize="9"
                        textAnchor="middle"
                        fill="var(--foreground)"
                        fontFamily="var(--font-geist-mono)"
                      >
                        V={r2(v).toFixed(0)}
                      </text>
                      {action && (
                        <text
                          x={cellSize / 2 - 1}
                          y={cellSize / 2 + 10}
                          fontSize="20"
                          textAnchor="middle"
                          fill="var(--foreground)"
                        >
                          {action.arrow}
                        </text>
                      )}
                    </>
                  )}
                  {isGoal && (
                    <text
                      x={cellSize / 2 - 1}
                      y={cellSize / 2 + 5}
                      fontSize="20"
                      textAnchor="middle"
                      fontWeight="700"
                      fill="white"
                    >
                      ★
                    </text>
                  )}
                  {isObstacle && (
                    <text
                      x={cellSize / 2 - 1}
                      y={cellSize / 2 + 5}
                      fontSize="20"
                      textAnchor="middle"
                      fontWeight="700"
                      fill="white"
                    >
                      ⛔
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </svg>
      </div>

      <div className="text-xs text-[var(--muted)] leading-relaxed">
        <strong>Co tu się dzieje</strong>: ★ to cel (goal, V = 100). ⛔ to
        przeszkody. Każda iteracja przyciąga „wartość" V o jedno pole bliżej.
        Po pełnej konwergencji (∼30 iteracji dla tej siatki) wartość V w
        każdym polu = nagroda za dotarcie do celu minus koszt drogi.
        Strzałki = optymalna polityka — akcja z każdego pola która maksymalizuje
        V następnego pola.
      </div>
    </div>
  );
}
