import Link from "next/link";
import { notFound } from "next/navigation";
import { STUB_CONTROLLERS, findController } from "@/lib/controllers-map";

export function generateStaticParams() {
  return STUB_CONTROLLERS.map((c) => ({ slug: c.slug }));
}

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const c = findController(slug);
  if (!c) return {};
  return {
    title: `${c.name} — atlas Control Platform`,
    description: c.subtitle,
  };
}

export default async function TopicPage({ params }: PageProps) {
  const { slug } = await params;
  const c = findController(slug);
  if (!c || c.coverage !== "stub") notFound();

  return (
    <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-12">
      <Link
        href="/topics"
        className="text-sm font-mono uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] mb-4 inline-block"
      >
        ← Atlas
      </Link>

      <header className="mb-8 pb-6 border-b border-[var(--panel-border)]">
        <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
          Atlas · poza zakresem kursu
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          {c.name}
        </h1>
        <p className="mt-3 text-[var(--muted)] text-lg max-w-3xl leading-relaxed">
          {c.subtitle}
        </p>
        {c.flaggedAsNextModule && (
          <div className="mt-4 inline-block font-mono text-xs uppercase tracking-[0.15em] text-[#f59e0b] border border-[#f59e0b] rounded px-2 py-1">
            ★ kandydat na pełny moduł w kolejnej edycji
          </div>
        )}
      </header>

      <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 mb-8 text-sm">
        <strong>Hasło z atlasu — nie pełny moduł.</strong> Strona zawiera zwięzłe
        wprowadzenie i odnośniki do dalszej lektury. Pełna analiza, wyprowadzenie
        i interaktywna implementacja są zarezerwowane dla modułów kursu.
      </div>

      <section className="prose-ik max-w-none">
        {c.summary && (
          <>
            <h2>Czym jest</h2>
            <p>{c.summary}</p>
          </>
        )}

        {c.whenToUse && (
          <>
            <h2>Kiedy stosować</h2>
            <p>{c.whenToUse}</p>
          </>
        )}

        <h2>Pozycja na mapie kontrolerów</h2>
        <table>
          <tbody>
            <tr>
              <th>oś · informacja o plant</th>
              <td>
                <code>{c.axes.model}</code>
              </td>
            </tr>
            <tr>
              <th>oś · forma sygnału sterowania</th>
              <td>
                <code>{c.axes.form}</code>
              </td>
            </tr>
            <tr>
              <th>oś · parametry w czasie</th>
              <td>
                <code>{c.axes.param}</code>
              </td>
            </tr>
            <tr>
              <th>tagi</th>
              <td>
                {c.tags.map((t) => (
                  <code key={t} style={{ marginRight: 6 }}>
                    {t}
                  </code>
                ))}
              </td>
            </tr>
          </tbody>
        </table>

        {c.references && c.references.length > 0 && (
          <>
            <h2>Lektury</h2>
            <ul>
              {c.references.map((r, i) => (
                <li key={i}>
                  <strong>{r.author}</strong>, <em>{r.title}</em>
                  {r.note ? ` — ${r.note}` : null}.
                </li>
              ))}
            </ul>
          </>
        )}

        <h2>Wracaj do mapy</h2>
        <p>
          <Link href="/modules/0-intro#mapa">↩ Mapa kontrolerów (Moduł 0 §4)</Link>
        </p>
      </section>
    </main>
  );
}
