"use client";

type Props = {
  running: boolean;
  finished?: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  t: number;
  tMax: number;
};

export function SimulationControls({
  running,
  finished,
  onPlay,
  onPause,
  onReset,
  t,
  tMax,
}: Props) {
  const fillPct = Math.max(0, Math.min(100, (t / tMax) * 100));
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-4 py-2.5">
      <div className="flex items-center gap-3">
        <button
          onClick={running ? onPause : onPlay}
          disabled={finished}
          className="px-3 py-1 rounded bg-[var(--accent)] text-white text-xs font-mono disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {running ? "■ pauza" : finished ? "● koniec" : "▶ start"}
        </button>
        <button
          onClick={onReset}
          className="px-3 py-1 rounded bg-[var(--code-bg)] text-[var(--foreground)] hover:bg-[var(--accent-muted)] text-xs font-mono"
        >
          ↻ reset
        </button>
        <div className="ml-auto text-xs font-mono text-[var(--muted)]">
          t = {t.toFixed(2)} / {tMax.toFixed(0)} s
        </div>
      </div>
      <div className="mt-2 h-1 bg-[var(--code-bg)] rounded overflow-hidden">
        <div
          className="h-full bg-[var(--accent)] transition-[width]"
          style={{ width: `${fillPct}%` }}
        />
      </div>
    </div>
  );
}
