import { ReactNode } from "react";

/**
 * Wrapper do wzorca liczbowego — referencja dla studenta sprawdzającego
 * własną implementację. Liczby są HARDCODED w JSX (nie obliczane on-the-fly),
 * żeby uniknąć hydration mismatchów i żeby student widział dokładnie te
 * wartości, do których ma dążyć w swoim kodzie.
 */
export function NumericalExample({
  title,
  scenario,
  children,
}: {
  title: string;
  scenario?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border-2 border-[var(--accent)] bg-[var(--accent-muted)] px-5 py-4 space-y-3">
      <div className="flex items-baseline gap-3">
        <span className="font-mono uppercase tracking-[0.15em] text-[10px] text-[var(--accent)]">
          wzorzec liczbowy
        </span>
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      </div>
      {scenario && (
        <div className="rounded border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2 text-xs leading-relaxed">
          <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-1">
            scenariusz
          </div>
          {scenario}
        </div>
      )}
      <div className="text-sm leading-relaxed space-y-3">{children}</div>
      <div className="rounded border border-[var(--panel-border)] bg-[var(--code-bg)] px-3 py-2 text-[11px] text-[var(--muted)] leading-relaxed">
        Wszystkie liczby wyliczone ręcznie i zaokrąglone do 4 miejsc. Wpisz te
        wartości startowe do swojego kodu — jeśli kolejne kroki masz inne,
        masz błąd w implementacji.
      </div>
    </div>
  );
}
