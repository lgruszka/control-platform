import { ModuleHeader } from "@/components/ui/module-header";
import { MismatchDemo } from "@/components/control/mismatch-demo";
import { NoiseDemo } from "@/components/control/noise-demo";
import { DisturbanceTypesDemo } from "@/components/control/disturbance-types-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "mismatch", title: "1. Mismatch modelu — gdy plant kłamie kontrolerowi" },
  { id: "noise", title: "2. Szum pomiarowy — szum w u proporcjonalny do gain" },
  { id: "disturbance", title: "3. Zaburzenia — matched, unmatched, measurement" },
  { id: "h-infinity", title: "4. H∞ — robustna synteza w jednym akapicie" },
];

export default function Module7() {
  return (
    <>
      <ModuleHeader slug="7-robustness" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
            Sekcje modułu
          </div>
          <ol className="space-y-1.5">
            {TOC.map((t) => (
              <li key={t.id} className="text-sm">
                <a
                  href={`#${t.id}`}
                  className="text-[var(--accent)] hover:underline"
                >
                  {t.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-[var(--muted)] leading-relaxed">
            Wszystkie poprzednie moduły zakładały <em>doskonały model</em>{" "}
            i <em>idealne pomiary</em>. Tu sprawdzamy, co się dzieje, gdy
            te założenia padają. Trzy klasyczne źródła problemów: mismatch
            parametrów, szum pomiarowy, zaburzenia różnymi kanałami. Każdy
            kontroler reaguje inaczej.
          </p>
        </nav>

        <section className="prose-ik max-w-none">
          <h2>Co znaczy „robustność"</h2>
          <p>
            Kontroler jest <strong>robustny</strong>, gdy jego własności
            (stabilność, dokładność, czas zbieżności) zachowują się{" "}
            <em>dla całej rodziny</em> rzeczywistych planta — nie tylko dla
            modelu nominalnego. Praktyka:
          </p>
          <MathBlock tex="\text{plant nominalny: } G_0(s),\qquad \text{rodzina rzeczywista: } G_\Delta(s) = G_0(s) + W(s)\Delta(s),\quad \|\Delta\|_\infty \le 1." />
          <p>
            <M tex="W(s)" /> to <em>waga niepewności</em> — dorysowuje
            kształt częstotliwościowy regionu, w którym plant „pływa".{" "}
            <M tex="\Delta(s)" /> to nieznany operator z normą{" "}
            <M tex="\le 1" />. Kontroler robust gwarantuje stabilność i
            wydajność dla każdego dopuszczalnego{" "}
            <M tex="\Delta" />. Ten formalizm jest u podstaw H∞ (sekcja 4).
          </p>
          <p>
            Trzy źródła „niepewności" w praktyce inżynierskiej:
          </p>
          <ul>
            <li>
              <strong>parametryczna</strong> — wartości m, c, k, J, R, L
              znamy z tolerancją; każda wartość w granicach prowadzi do{" "}
              <em>innego</em> planta (sekcja 1)
            </li>
            <li>
              <strong>nieparametryczna</strong> — niemodelowane dynamiki
              wysokoczęstotliwościowe (drgania, opóźnienia transportowe).
              Ujmowane przez wagę <M tex="W(s)" />
              .
            </li>
            <li>
              <strong>sygnałowa</strong> — szum pomiarowy, zaburzenia
              wejścia, biasy (sekcje 2 i 3)
            </li>
          </ul>
        </section>

        {/* §1 mismatch */}
        <section id="mismatch" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Mismatch modelu — gdy plant kłamie kontrolerowi</h2>
            <p>
              Wszystkie trzy kontrolery (PID, SMC, LQR) są zaprojektowane
              pod nominalny mass-spring-damper z <M tex="m=1, c=2, k=4" />.
              Zmieniamy <strong>rzeczywistą</strong> masę planta. Kontroler
              tego nie wie — używa nominalnych parametrów we wszystkich
              swoich wzorach (<M tex="u_{eq}" /> w SMC, gain LQR, feedforward
              w PID).
            </p>
          </div>
          <MismatchDemo />
        </section>

        {/* §2 noise */}
        <section id="noise" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Szum pomiarowy</h2>
            <p>
              Szum w pomiarze przepływa przez kontroler do sygnału
              sterowania. Szum w <M tex="u" /> trafia do planta i albo
              modulowany jest niskoprzepustowym charakterem dynamiki, albo
              wzbudza jego rezonanse, albo niszczy aktuator. Dla idealnego
              filtra szumu i każdego z naszych kontrolerów,{" "}
              <em>RMS szumu w u</em> jest proporcjonalny do gain
              kontrolera w paśmie szumu.
            </p>
            <p>
              Każdy z naszych regulatorów ma inną strukturę gainu:
            </p>
            <ul>
              <li>
                <strong>PID</strong>: <M tex="K_p \cdot \Delta y + K_d \cdot \Delta\dot y" />.
                Człon D wzmacnia szum derivative — bez filtra na D
                regulator literalnie różniczkuje szum.
              </li>
              <li>
                <strong>SMC</strong>: <M tex="\eta \cdot \mathrm{sgn}(s)" />.
                Szum w y i ẏ wpływa na s; przy każdym przejściu zera s
                regulator przerzuca u o ±2η. Najgorszy przypadek dla
                szumu.
              </li>
              <li>
                <strong>LQR</strong>: <M tex="K \cdot [\Delta y, \Delta\dot y]^T" />.
                Liniowe wzmocnienie — duże K[1] (wzmocnienie ẏ) wzmacnia
                szum. Standard remediation: filtr Kalmana (LQG).
              </li>
            </ul>
          </div>
          <NoiseDemo />
        </section>

        {/* §3 disturbances */}
        <section id="disturbance" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Zaburzenia stanu, wejścia i pomiaru</h2>
            <p>
              Zaburzenie wchodzi do układu jednym z trzech kanałów. Każdy
              kanał ma inne implikacje strukturalne — i żaden kontroler
              nie radzi sobie ze wszystkimi trzema na raz.
            </p>
          </div>
          <DisturbanceTypesDemo />
        </section>

        {/* §4 H∞ */}
        <section id="h-infinity" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. H∞ — robustna synteza w jednym akapicie</h2>
            <p>
              Wszystkie kontrolery, które do tej pory rozważaliśmy, są
              projektowane <em>pod nominalny model</em> i ich robustność
              jest <em>analizowana</em> post hoc (np. tu, w tym module).
              <strong>H∞</strong> robi rzecz odwrotną: projektuje kontroler
              tak, by minimalizować <em>worst-case</em> wzmocnienie od
              zaburzeń do wyjść w klasie ograniczonych zaburzeń. Synteza
              gwarantuje robustność z konstrukcji.
            </p>
            <p>
              Idea w jednym wzorze. Niech <M tex="T_{wz}(s)" /> będzie
              transmitancją w układzie zamkniętym od zaburzeń{" "}
              <M tex="w" /> (dowolnych — pomiary, plant, sterowanie) do
              wyjść interesujących <M tex="z" /> (uchyb, energia
              sterowania, etc.). Synteza H∞ szuka kontrolera{" "}
              <M tex="K(s)" /> minimalizującego:
            </p>
            <MathBlock tex="\|T_{wz}\|_\infty = \sup_\omega \bar\sigma(T_{wz}(j\omega))." />
            <p>
              Tu <M tex="\bar\sigma" /> to największa wartość singularna —
              dla SISO to po prostu moduł funkcji przenoszenia. Norma{" "}
              <M tex="H_\infty" /> to <em>najgorsze</em> wzmocnienie po
              wszystkich częstotliwościach. Minimalizacja oznacza: niech
              żadna częstotliwość zaburzeń nie da więcej niż{" "}
              <M tex="\gamma" />.
            </p>
            <p>
              W praktyce projektowej używa się <em>weighted mixed
              sensitivity</em>:
            </p>
            <MathBlock tex="\min_K \left\|\begin{bmatrix} W_S\, S \\ W_T\, T \\ W_{KS}\, KS \end{bmatrix}\right\|_\infty" />
            <p>
              gdzie <M tex="S" /> i <M tex="T" /> to funkcje sensitivity i
              komplementarna sensitivity, a <M tex="W_S, W_T, W_{KS}" /> to
              wagi kształtujące pożądane zachowanie częstotliwościowe (
              <M tex="W_S" /> wymusza odrzucanie zaburzeń niskoczęstotliwościowych,{" "}
              <M tex="W_T" /> odrzucanie szumu wysokoczęstotliwościowego,{" "}
              <M tex="W_{KS}" /> ogranicza wysiłek sterowania).
            </p>
            <p>
              Synteza rozwiązuje się przez parę sprzężonych równań
              Riccatiego (algorytm DGKF, Doyle Glover Khargonekar Francis
              1989) lub LMI. Wymaga setupu — zaprojektowania funkcji wag,
              wybór parametru <M tex="\gamma" /> w <em>γ-iteration</em>,
              walidacja modelu niepewności.
            </p>
            <p>
              <strong>Kiedy warto</strong>: gdy mamy formalną
              specyfikację robustności (np. „kontroler musi działać dla
              każdego planta z normą niepewności <M tex="\le W" />").
              Standardowo w lotnictwie, energetyce, sterowaniu reaktorem
              chemicznym. Dla aplikacji „prostych" (małe układy
              mechaniczne, regulacja temperatury) PID/LQR z odpowiednim
              marginesem stabilności wystarczają i są tańsze projektowo.
            </p>
            <p className="text-[var(--muted)]">
              Dalsza lektura w atlasie:{" "}
              <a href="/topics/h-infinity" className="text-[var(--accent)] hover:underline">
                /topics/h-infinity
              </a>
              . Kanon: Skogestad & Postlethwaite „Multivariable Feedback
              Control", rozdz. 9.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Co świadomie pomijam</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Margines wzmocnienia i fazy</strong> w analizie
              częstotliwościowej (Bode, Nyquist) — klasyczne, sprzed ery
              robust control. Nadal mocno używane w praktyce, ale
              wykraczają poza zakres tego materiału.
            </li>
            <li>
              <strong>μ-synthesis</strong> — generalizacja H∞ dla
              strukturalnej niepewności (rozróżnienia jakiego konkretnie
              parametru niepewność dotyczy). Bardzo zaawansowane, rzadko w
              kursie podstawowym.
            </li>
            <li>
              <strong>Sliding mode observer</strong> — robust estymator
              stanu używający samej idei SMC. Łączy estymację (jak
              Kalman) z robustnością SMC. Patrz Edwards & Spurgeon rozdz. 4.
            </li>
            <li>
              <strong>Adaptive robust control</strong> — łączy adaptację
              parametrów (moduł 8) z robust gwarancjami. Aktywny obszar
              badań ostatnich 20 lat.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
