import Link from "next/link";
import { MODULES } from "@/lib/modules";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const CATEGORIES = [
  "wprowadzenie",
  "modele",
  "częstotliwościowa",
  "klasyczne",
  "ślizgowe",
  "predykcyjne",
  "estymacja",
  "identyfikacja",
  "optymalne",
  "analiza",
  "praktyka",
  "badawcze",
  "bonus",
] as const;

export default function Home() {
  return (
    <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12">
      <header className="mb-12">
        <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
          Materiał dydaktyczny · Politechnika
        </div>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
          Algorytmy sterowania w praktyce
        </h1>
        <p className="mt-4 text-lg text-[var(--muted)] max-w-3xl leading-relaxed">
          Od klasycznego PID, przez sterowanie ślizgowe (SMC) z wariantami
          wygładzającymi, po sterowanie predykcyjne (MPC) z ograniczeniami.
          Każdy algorytm: motywacja — wyprowadzenie — implementacja — wizualizacja — eksperyment.
        </p>
      </header>

      {/* Fundamenty — bramka wejściowa przed modułami */}
      <section className="mb-10">
        <Link
          href="/foundations"
          className="block rounded-lg border-2 border-[var(--accent)] bg-[var(--accent-muted)] p-5 hover:bg-[var(--accent)] hover:text-white transition-colors group"
        >
          <div className="flex items-baseline gap-3 mb-2">
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--accent)] group-hover:text-white">
              Zacznij tutaj
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] group-hover:text-white/80">
              ★ rekomendowane przed modułami
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1.5">
            Wizualne wprowadzenie do teorii sterowania →
          </h2>
          <p className="text-sm leading-relaxed opacity-90">
            Sprzężenie zwrotne, przestrzeń stanów, punkty równowagi z
            interaktywnym klasyfikatorem trace-determinant, stabilność
            Lapunova, linearyzacja. 7 sekcji z 5 interaktywnymi
            wizualizacjami. Bez surowych formuł na początku —
            intuicja, potem math.
          </p>
        </Link>
      </section>

      <section className="space-y-10">
        {CATEGORIES.map((cat) => {
          const modsInCat = MODULES.filter((m) => m.category === cat);
          if (modsInCat.length === 0) return null;
          return (
            <div key={cat}>
              <h2 className="text-sm font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-4">
                {cat}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {modsInCat.map((m) => (
                  <Link key={m.slug} href={m.href} className="group">
                    <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
                      <CardHeader>
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-xs text-[var(--muted)]">
                            {String(m.index).padStart(2, "0")}
                          </span>
                          <CardTitle className="group-hover:text-[var(--accent)]">
                            {m.title}
                          </CardTitle>
                        </div>
                      </CardHeader>
                      <CardBody>
                        <CardDescription>{m.subtitle}</CardDescription>
                        {m.status !== "gotowy" && (
                          <div className="mt-3 inline-block font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--muted)]">
                            · {m.status}
                          </div>
                        )}
                      </CardBody>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="mt-16">
        <h2 className="text-sm font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-4">
          powiązane projekty
        </h2>
        <Link
          href="/external"
          className="block rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-5 hover:border-[var(--accent)] transition-colors group"
        >
          <div className="flex items-baseline gap-3 mb-2">
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--accent)]">
              hub odsyłaczy
            </span>
          </div>
          <h3 className="text-lg font-semibold tracking-tight mb-1 group-hover:text-[var(--accent)]">
            Domeny aplikacyjne — osobne platformy →
          </h3>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            Kinematyka manipulatorów (<strong>ik-platform</strong>),
            planowanie trajektorii (<strong>trajectory-planning-platform</strong>).
            Sterowanie automatyczne styka się z innymi dziedzinami —
            niektóre rozwinięte w osobnych projektach.
          </p>
        </Link>
      </section>

      <footer className="mt-16 pt-8 border-t border-[var(--panel-border)] text-sm text-[var(--muted)]">
        <p>
          Platforma open-source — kod źródłowy zawiera implementacje referencyjne
          w TypeScript oraz w Pythonie (uruchamianym w przeglądarce przez
          Pyodide). Oba wydania są matematycznie równoważne.
        </p>
      </footer>
    </main>
  );
}
