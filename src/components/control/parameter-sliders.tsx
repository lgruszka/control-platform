"use client";

export type SliderConfig = {
  name: string;
  label?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  precision?: number;
  onChange: (v: number) => void;
};

type Props = {
  params: SliderConfig[];
  onReset?: () => void;
  title?: string;
};

export function ParameterSliders({
  params,
  onReset,
  title = "parametry",
}: Props) {
  return (
    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4">
      <div className="flex items-baseline gap-2 mb-3">
        <h4 className="text-xs font-mono uppercase tracking-[0.15em] text-[var(--muted)]">
          {title}
        </h4>
        {onReset && (
          <button
            onClick={onReset}
            className="ml-auto text-xs text-[var(--muted)] hover:text-[var(--foreground)] font-mono"
          >
            ↻ reset
          </button>
        )}
      </div>
      <div className="space-y-3">
        {params.map((p) => {
          const precision =
            p.precision ?? (p.step < 0.01 ? 4 : p.step < 0.1 ? 3 : 2);
          return (
            <div key={p.name}>
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-mono text-[var(--foreground)]">
                  {p.label ?? p.name}
                </span>
                <span className="font-mono text-[var(--muted)]">
                  {p.value.toFixed(precision)}
                  {p.unit ? ` ${p.unit}` : ""}
                </span>
              </div>
              <input
                type="range"
                min={p.min}
                max={p.max}
                step={p.step}
                value={p.value}
                onChange={(e) => p.onChange(parseFloat(e.target.value))}
                className="w-full h-1.5 accent-[var(--accent)] bg-[var(--code-bg)] rounded cursor-pointer"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
