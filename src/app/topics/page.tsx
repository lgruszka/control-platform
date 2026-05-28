import Link from "next/link";
import { STUB_CONTROLLERS } from "@/lib/controllers-map";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "Atlas algorytmów sterowania — Control Platform",
  description:
    "Zwięzłe hasła o metodach sterowania poza zakresem kursu — co to jest, kiedy używać, gdzie czytać dalej.",
};

export default function TopicsIndex() {
  return (
    <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12">
      <header className="mb-10">
        <Link
          href="/"
          className="text-sm font-mono uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] mb-4 inline-block"
        >
          ← Control Platform
        </Link>
        <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
          Atlas
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Algorytmy sterowania poza zakresem kursu
        </h1>
        <p className="mt-3 text-[var(--muted)] max-w-3xl leading-relaxed">
          Krótkie hasła o metodach, których nie omawiamy w pełnym module —
          każde z paragrafem „co to jest", „kiedy stosować" i odnośnikami do
          klasycznej literatury. Niektóre z nich są kandydatami do promocji do
          pełnego modułu w kolejnych edycjach.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STUB_CONTROLLERS.map((c) => (
          <Link key={c.slug} href={c.href} className="group">
            <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
              <CardHeader>
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {c.shortName}
                  </span>
                  <CardTitle className="group-hover:text-[var(--accent)]">
                    {c.name}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardBody>
                <CardDescription>{c.subtitle}</CardDescription>
                {c.flaggedAsNextModule && (
                  <div className="mt-3 inline-block font-mono text-[10px] uppercase tracking-[0.15em] text-[#f59e0b]">
                    ★ kandydat na pełny moduł
                  </div>
                )}
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
