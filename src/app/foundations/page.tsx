import Link from "next/link";
import { FeedbackLoopDiagram } from "@/components/foundations/feedback-loop-diagram";
import { PhasePortraitGallery } from "@/components/foundations/phase-portrait-gallery";
import { EquilibriumClassifier } from "@/components/foundations/equilibrium-classifier";
import { LyapunovBowl } from "@/components/foundations/lyapunov-bowl";
import { LinearizationViz } from "@/components/foundations/linearization-viz";
import { Math as M, MathBlock } from "@/components/ui/math";

export const metadata = {
  title: "Fundamenty teorii sterowania — Control Platform",
  description:
    "Wizualny wstęp do teorii sterowania: sprzężenie zwrotne, przestrzeń stanów, punkty równowagi, linearyzacja, stabilność Lapunova.",
};

const TOC = [
  { id: "co-to", title: "1. Czym jest sterowanie — pętla feedbacku" },
  { id: "przestrzen", title: "2. Przestrzeń stanów — geometryczny obraz dynamiki" },
  { id: "rownowaga", title: "3. Punkty równowagi — galeria sześciu typów" },
  { id: "klasyfikator", title: "4. Klasyfikator równowagi — interaktywna mapa" },
  { id: "stabilnosc", title: "5. Stabilność i funkcja Lapunova" },
  { id: "linearyzacja", title: "6. Linearyzacja — okiełznanie nieliniowości" },
  { id: "co-dalej", title: "7. Co dalej — przewodnik po modułach" },
];

export default function Foundations() {
  return (
    <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-12">
      <Link
        href="/"
        className="text-sm font-mono uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] mb-4 inline-block"
      >
        ← Control Platform
      </Link>

      <header className="mb-10">
        <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
          Fundamenty
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Wizualne wprowadzenie do teorii sterowania
        </h1>
        <p className="mt-3 text-[var(--muted)] text-lg max-w-3xl leading-relaxed">
          Zanim wejdziesz w konkretne algorytmy (PID, SMC, MPC), warto
          zobaczyć pojęcia fundamentalne. Tu są — z naciskiem na
          intuicję wizualną i interaktywność, a nie na surowe formuły.
          Każda sekcja zaczyna się od obrazu, math wchodzi po nim.
        </p>
      </header>

      <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4 mb-10">
        <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
          Sekcje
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
      </nav>

      <div className="space-y-12">
        {/* §1 — co to */}
        <section id="co-to" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Czym jest sterowanie — pętla feedbacku</h2>
            <p>
              Sterowanie automatyczne to dziedzina inżynierii zajmująca
              się <em>wpływaniem na zachowanie</em> systemów dynamicznych —
              utrzymywaniem ich w pożądanym stanie, prowadzeniem po
              zadanej trajektorii, kompensacją zaburzeń. Pierwsza udana
              implementacja: <strong>regulator odśrodkowy Watta</strong>{" "}
              (1788) utrzymujący stałe obroty maszyny parowej. Pierwsza
              formalna analiza: <strong>James Clerk Maxwell „On
              governors"</strong> (1868). Złoty wiek teoretyczny: lata
              1940-60 (cybernetyka Wienera, równania Wienera-Hopfa,
              regulator LQR Kalmana).
            </p>
            <p>
              Wszystkie te systemy mają jedną wspólną strukturę:
            </p>
          </div>

          <FeedbackLoopDiagram />

          <div className="prose-ik max-w-none">
            <p>
              <strong>Pętla zamknięta (closed-loop)</strong>: mierzymy
              wyjście <M tex="y" />, porównujemy z referencją{" "}
              <M tex="r" /> żeby uzyskać uchyb <M tex="e = r - y" />,
              regulator <M tex="C" /> generuje sterowanie <M tex="u" />,
              plant <M tex="P" /> reaguje, pomiar wraca i koło się
              zamyka. Każda chwila = nowy cykl, każdy cykl koryguje.
            </p>
            <p>
              <strong>Pętla otwarta (open-loop)</strong>: brak pomiaru
              zwrotnego. Regulator strzela na podstawie samej referencji,
              bez sprawdzania, co rzeczywiście się dzieje. Działa tylko
              gdy model jest doskonały i nie ma zaburzeń. Wszystkie znane
              systemy biologiczne (regulacja temperatury ciała, glukozy
              we krwi, ciśnienia osmotycznego) używają sprzężenia
              zwrotnego, bo świat zewnętrzny jest nieprzewidywalny.
            </p>
            <p>
              <strong>Co dzieje się na schemacie powyżej</strong>:
              animowane kropki to „pakiety" sygnałów — kolor podpowiada
              ich rolę. Zielone (referencja <M tex="r" />) wchodzi do
              węzła sumującego, gdzie odejmowane jest sprzężone wyjście (
              <M tex="-y" />
              ); wynik to czerwony uchyb (<M tex="e" />
              ). Regulator transformuje go w pomarańczowe sterowanie (
              <M tex="u" />
              ). Plant produkuje niebieskie wyjście (<M tex="y" />
              ), które wraca przez pętlę do sumatora. Przełącz tryb na
              „open-loop" — pętli zwrotnej już nie ma, regulator strzela
              w ciemno.
            </p>
          </div>
        </section>

        {/* §2 — przestrzeń stanów */}
        <section id="przestrzen" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Przestrzeń stanów — geometryczny obraz dynamiki</h2>
            <p>
              Każdy system dynamiczny ma <strong>stan</strong> — minimalną
              wiązkę liczb, która opisuje jego sytuację w danej chwili tak
              wyczerpująco, że na jej podstawie wraz z przyszłymi wejściami
              można wyznaczyć całą przyszłość. Dla wahadła stan to{" "}
              <M tex="(\theta, \dot\theta)" /> — położenie kątowe i
              prędkość kątowa. Dla auta: pozycja, prędkość. Dla reaktora
              chemicznego: temperatura, stężenia.
            </p>
            <p>
              Stan to punkt w pewnej przestrzeni — <em>przestrzeni stanów</em>
              {" "}<M tex="\mathbb{R}^n" />. Trajektoria układu to krzywa w
              tej przestrzeni. Dynamika to <em>pole wektorowe</em> —
              z każdego punktu strzałka pokazuje, w którym kierunku stan
              ruszy następnie.
            </p>
            <MathBlock tex="\dot x(t) = f(x(t), u(t)), \qquad x \in \mathbb{R}^n,\; u \in \mathbb{R}^m." />
            <p>
              Dla wahadła bez sterowania (<M tex="u = 0" />
              ):
            </p>
            <MathBlock tex="\begin{pmatrix} \dot\theta \\ \ddot\theta \end{pmatrix} = \begin{pmatrix} \dot\theta \\ -(g/\ell)\sin\theta \end{pmatrix}." />
            <p>
              Punkty równowagi to miejsca, gdzie pole wektorowe znika —{" "}
              <M tex="f(x^*) = 0" />. Wahadło ma dwie równowagi:{" "}
              <M tex="\theta = 0" /> (góra) i <M tex="\theta = \pi" />{" "}
              (dół). Pierwsza niestabilna (mały błąd → spadanie), druga
              stabilna (mały błąd → powrót).
            </p>
            <p>
              Sterowanie zmienia pole wektorowe. Wybór <M tex="u" /> w
              każdej chwili = zmiana, w którym kierunku trajektoria
              pójdzie z bieżącego stanu. Cały moduł 3 (SMC) to o tym, jak
              wybierać <M tex="u" /> żeby stan trajektoria wpadła na
              zaprojektowaną krzywą w tej przestrzeni i tam zostawała.
            </p>
          </div>
        </section>

        {/* §3 — punkty równowagi galeria */}
        <section id="rownowaga" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Punkty równowagi — galeria sześciu typów</h2>
            <p>
              Dla układu liniowego{" "}
              <M tex="\dot x = A x" /> punkt równowagi jest jeden:{" "}
              <M tex="x = 0" />. Jego <strong>typ</strong> (czy stabilny,
              jak trajektorie się do niego zachowują) zależy wyłącznie od
              wartości własnych macierzy <M tex="A" />. Wszystkie możliwe
              typy w 2D mieszczą się w sześciu klasach:
            </p>
          </div>
          <PhasePortraitGallery />
          <div className="prose-ik max-w-none">
            <p>
              <strong>Stabilność</strong>: <em>wszystkie</em> wartości
              własne mają ujemne części rzeczywiste (lewa półpłaszczyzna
              zespolona). Trajektorie zbiegają do origin niezależnie od
              startu. Węzeł = bez oscylacji, ognisko = z oscylacjami
              wygasającymi.
            </p>
            <p>
              <strong>Niestabilność</strong>: chociaż <em>jedna</em>{" "}
              wartość własna ma dodatnią część rzeczywistą. Trajektorie
              uciekają.
            </p>
            <p>
              <strong>Siodło</strong> — wartości własne rzeczywiste o
              przeciwnych znakach. Niestabilne, ale ze szczególnym
              układem: wzdłuż jednego kierunku własnego (eigenvector dla
              ujemnej λ) trajektorie wchodzą; wzdłuż drugiego — uciekają.
              Cart-pole zlinearyzowany wokół pionu to dokładnie siodło —
              trzeba ciągle stabilizować.
            </p>
            <p>
              <strong>Centrum</strong> — wartości czysto urojone. Orbity
              zamknięte (jak planety). Nie ma dyssypacji, więc energia
              układu jest zachowana. Idealne wahadło bez tarcia, układy
              hamiltonowskie. W praktyce — graniczny przypadek między
              stabilnością a niestabilnością; każde realne tarcie
              zaprzecza centrum.
            </p>
          </div>
        </section>

        {/* §4 — klasyfikator */}
        <section id="klasyfikator" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Klasyfikator równowagi — interaktywna mapa</h2>
            <p>
              Wartości własne macierzy <M tex="A" /> wyznaczone są przez
              jej <em>ślad</em>{" "}
              <M tex="\mathrm{tr}(A) = a_{11} + a_{22}" /> i{" "}
              <em>wyznacznik</em>{" "}
              <M tex="\det(A) = a_{11}a_{22} - a_{12}a_{21}" />. Wzór:
            </p>
            <MathBlock tex="\lambda_{1,2} = \frac{\mathrm{tr}(A) \pm \sqrt{\mathrm{tr}(A)^2 - 4\det(A)}}{2}." />
            <p>
              Dlatego cała klasyfikacja punktu równowagi 2D mieści się
              na jednej płaszczyźnie <M tex="(\mathrm{tr}, \det)" />.
              Klikaj w płaszczyźnie poniżej, żeby zobaczyć każdy typ:
            </p>
          </div>
          <EquilibriumClassifier />
          <div className="prose-ik max-w-none">
            <p>
              Krzywa <M tex="\det = \mathrm{tr}^2/4" /> oddziela węzły
              (lewa, ujemny dyskryminant kwadratowy) od ognisk (prawa,
              dodatni → zespolone wartości). Linia <M tex="\det = 0" />{" "}
              to graniczne przypadki z zerową wartością. Linia{" "}
              <M tex="\mathrm{tr} = 0" /> przy <M tex="\det > 0" /> to
              centra.
            </p>
            <p>
              Dla wielowymiarowych planta (cart-pole 4D, manipulator 6D)
              klasyfikacja jest bardziej złożona, ale fundamentalny
              wzór działa: <em>wartości własne wyznaczają zachowanie
              lokalnie</em>. Sterowanie polega na zmianie macierzy
              układu zamkniętego (przez <M tex="A - BK" /> w LQR) tak, by
              wszystkie wartości własne lądowały w lewej półpłaszczyźnie
              z odpowiednim marginesem.
            </p>
          </div>
        </section>

        {/* §5 — Lapunow */}
        <section id="stabilnosc" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Stabilność i funkcja Lapunova</h2>
            <p>
              Wartości własne mówią o stabilności <em>liniowej</em>. Dla
              nieliniowych układów (cart-pole pełny, wahadło z dużym
              kątem) potrzebujemy mocniejszego narzędzia: <strong>funkcji
              Lapunova</strong>.
            </p>
            <p>
              Pomysł Lapunova (1892): jeśli istnieje skalarna funkcja{" "}
              <M tex="V(x) \ge 0" /> zerująca się tylko w równowadze, i
              jej wartość <em>maleje</em> wzdłuż trajektorii (czyli{" "}
              <M tex="\dot V < 0" />
              ), to układ jest stabilny — trajektoria spada po{" "}
              <em>poziomicach</em> V coraz niżej, aż osiągnie origin.
            </p>
            <MathBlock tex="V(x) > 0\;\text{dla } x \ne 0, \quad V(0) = 0, \quad \dot V(x) < 0\;\text{dla } x \ne 0 \;\Rightarrow\; x \to 0." />
            <p>
              Najczęściej wybieramy <M tex="V" /> jako analog{" "}
              <em>energii</em> układu — np. dla masa-sprężyna-tłumik:
            </p>
            <MathBlock tex="V(x_1, x_2) = \tfrac{1}{2}(x_1^2 + \alpha x_2^2) \quad\text{(odpowiednik energii sprężynowej + kinetycznej)}." />
            <p>
              Trajektoria krąży po elipsach <M tex="V = c" /> dla
              różnych stałych. Tłumienie dyssypuje energię — trajektoria
              przecina elipsy od większych do mniejszych. Wizualnie:
            </p>
          </div>
          <LyapunovBowl />
          <div className="prose-ik max-w-none">
            <p>
              <strong>Co tu widać</strong>: niebieskie elipsy to
              poziomice funkcji Lapunova (kontury stałej „energii").
              Trajektoria zaczyna się na zewnętrznej elipsie (większa V)
              i monotonicznie przekracza coraz mniejsze elipsy, zbiegając
              do origin. Każde przecięcie elipsy = utrata części energii
              do tłumienia.
            </p>
            <p>
              Ustaw <M tex="c = 0" /> (zerowe tłumienie) — trajektoria
              krąży po jednej stałej elipsie. To jest centrum z §3:
              orbita zamknięta, energia zachowana, układ na granicy
              stabilności.
            </p>
            <p>
              <strong>Dlaczego to tak ważne</strong>: prawie wszystkie
              dowody stabilności w nieliniowym sterowaniu (SMC, MRAC,
              backstepping) opierają się na konstrukcji funkcji
              Lapunova. Cała magia modułu 3 (SMC) — w jednym dowodzie z
              kandydata{" "}
              <M tex="V = \tfrac{1}{2} s^2" />.
            </p>
          </div>
        </section>

        {/* §6 — Linearyzacja */}
        <section id="linearyzacja" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Linearyzacja — okiełznanie nieliniowości</h2>
            <p>
              Świat fizyczny jest nieliniowy. Wahadło ma <M tex="\sin\theta" />
              , masa toczy się po krzywej, prędkość auta wpływa
              kwadratowo na opór powietrza. Wszystkie nasze klasyczne
              narzędzia (transmitancje, Bode, LQR, MPC) wymagają
              liniowości. Co robić?
            </p>
            <p>
              <strong>Linearyzować</strong> — zastąpić krzywą prostą
              styczną w wybranym punkcie pracy. Pomysł: w małym otoczeniu{" "}
              <M tex="x_0" /> funkcja jest „prawie liniowa", więc
              klasyczne metody działają tam dobrze.
            </p>
          </div>
          <LinearizationViz />
          <div className="prose-ik max-w-none">
            <p>
              Dla układu dynamicznego <M tex="\dot x = f(x, u)" />{" "}
              linearyzacja wokół punktu pracy{" "}
              <M tex="(x^*, u^*)" /> daje:
            </p>
            <MathBlock tex="\dot{\tilde x} \approx A\,\tilde x + B\,\tilde u, \quad A = \frac{\partial f}{\partial x}\bigg|_{x^*, u^*},\; B = \frac{\partial f}{\partial u}\bigg|_{x^*, u^*}" />
            <p>
              gdzie <M tex="\tilde x = x - x^*" />,{" "}
              <M tex="\tilde u = u - u^*" />. <M tex="A, B" /> to macierze
              jacobianów. To jest LTI (liniowy z czasem niezmienny) — gotowe
              dla wszystkich klasycznych technik.
            </p>
            <p>
              <strong>Cena</strong>: gwarancje są <em>lokalne</em>. Jeśli
              kontroler zaprojektowany na linearyzacji zostaje wystawiony
              na duże odchylenia od punktu pracy, może się wywalić.
              Pokazaliśmy to w module 1 §2 (cart-pole) — dla małych θ
              modele pokrywają się, dla 60°+ linearyzowany przewiduje
              eksponencjalny rozjazd, którego pełna fizyka nie robi.
            </p>
            <p>
              <strong>Strategie z nieliniowością</strong>:
            </p>
            <ul>
              <li>
                Linearyzacja + LQR/MPC + gain scheduling (gdy parametry
                się zmieniają, moduł 8)
              </li>
              <li>
                Sterowanie z gwarancjami nieliniowymi: SMC (moduły 3-4),
                backstepping, feedback linearization (atlas /topics)
              </li>
              <li>
                Nonlinear MPC — rozwiązanie problemu optymalizacji z
                pełnymi nieliniowymi równaniami (moduł 5, krótko)
              </li>
            </ul>
          </div>
        </section>

        {/* §7 — co dalej */}
        <section id="co-dalej" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Co dalej — przewodnik po modułach</h2>
            <p>
              Po fundamentach jesteś gotów do konkretnych technik.
              Sugerowana ścieżka:
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                href: "/modules/0-intro",
                num: "0",
                title: "Wprowadzenie do sterowania",
                desc: "Manualna regulacja zbiornika, open-loop vs closed-loop, wskaźniki jakości, mapa kontrolerów.",
              },
              {
                href: "/modules/1-plant-models",
                num: "1",
                title: "Modele plantów",
                desc: "MSD, cart-pole (z linearyzacją), silnik DC — fundamenty modelowania.",
              },
              {
                href: "/modules/2-pid",
                num: "2",
                title: "Regulator PID",
                desc: "P/I/D w izolacji, Ziegler-Nichols, anti-windup, derivative kick.",
              },
              {
                href: "/modules/3-smc-classical",
                num: "3",
                title: "SMC klasyczne",
                desc: "Powierzchnia ślizgowa, dowód Lapunova, phase portrait, chattering.",
              },
              {
                href: "/modules/4-smc-smooth",
                num: "4",
                title: "SMC z wygładzaniem",
                desc: "Boundary layer, super-twisting, terminal, predefined-time, observer.",
              },
              {
                href: "/modules/5-mpc",
                num: "5",
                title: "MPC",
                desc: "Horyzont predykcji, LQR jako ∞-MPC, QP z ograniczeniami.",
              },
              {
                href: "/modules/6-benchmark",
                num: "6",
                title: "Benchmark",
                desc: "7 kontrolerów na cart-pole, sortowalna tabela metryk.",
              },
              {
                href: "/modules/7-robustness",
                num: "7",
                title: "Robustność i niepewność",
                desc: "Mismatch, szum, typy zaburzeń, H∞ intro.",
              },
              {
                href: "/modules/8-adaptive",
                num: "8",
                title: "Sterowanie adaptacyjne (bonus)",
                desc: "Gain scheduling, MRAC, RL, kierunki rozszerzenia.",
              },
              {
                href: "/topics",
                num: "atlas",
                title: "Atlas",
                desc: "10 stubów: LQG, H∞, backstepping, feedback linearization, flatness, passivity, impedance ★, ILC, ESC, pole placement.",
              },
            ].map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="block rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 hover:border-[var(--accent)] transition-colors"
              >
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {m.num}
                  </span>
                  <span className="font-medium hover:text-[var(--accent)]">
                    {m.title}
                  </span>
                </div>
                <div className="text-xs text-[var(--muted)] leading-snug">
                  {m.desc}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
