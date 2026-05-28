import { ModuleHeader } from "@/components/ui/module-header";
import { SwitchedSystemDemo } from "@/components/hybrid/switched-system-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co systemy hybrydowe" },
  { id: "switched", title: "2. Switched systems — wizualizacja" },
  { id: "lyapunov", title: "3. Common Lyapunov i multiple Lyapunov" },
  { id: "dwell", title: "4. Dwell-time conditions" },
  { id: "event", title: "5. Event-triggered control" },
  { id: "applications", title: "6. Zastosowania" },
];

export default function Module16() {
  return (
    <>
      <ModuleHeader slug="16-hybrid" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
            Sekcje modułu
          </div>
          <ol className="space-y-1.5">
            {TOC.map((t) => (
              <li key={t.id} className="text-sm">
                <a href={`#${t.id}`} className="text-[var(--accent)] hover:underline">
                  {t.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-[var(--muted)] leading-relaxed">
            Większość poprzednich modułów to <em>smooth</em> sterowanie —
            ciągłe ODE. W praktyce wiele systemów ma{" "}
            <strong>tryby pracy</strong>: auto z przekładniami, robot
            chodzący przełączający fazy, sieć energetyczna z trafostacjami.
            Systemy hybrydowe to formalizm dla takiej dynamiki.
          </p>
        </nav>

        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co systemy hybrydowe</h2>
            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie skrzynię biegów w
              aucie. W każdym biegu inna dynamika (przełożenie momentu).
              Switching = zmiana biegu. Pomiędzy biegami:{" "}
              <em>dyskretny event</em> (kliknięcie zmiany), z reset (silnik
              może na chwilę wyłączyć). To jest klasyczny przykład układu
              hybrydowego: ciągła dynamika w każdym trybie + dyskretne
              przejścia między trybami.
            </div>

            <h3>Definicja</h3>
            <p>
              <strong>System hybrydowy</strong> = automat skończonostanowy +
              ciągła dynamika dla każdego stanu. Formalnie:
            </p>
            <ul>
              <li>
                Zbiór trybów <M tex="Q = \{q_1, q_2, \ldots, q_M\}" />
              </li>
              <li>
                Dla każdego q: dynamika <M tex="\dot x = f_q(x, u)" />
              </li>
              <li>
                Reguły przejść: <M tex="q' = \delta(q, x)" /> gdy{" "}
                <M tex="x \in \text{guard}(q, q')" />
              </li>
              <li>
                Reset map: po przejściu <M tex="x \leftarrow R(x)" />
              </li>
            </ul>

            <h3>Przykłady</h3>
            <ul>
              <li>
                <strong>Bouncing ball</strong> — ciągłe spadanie + dyskretne
                odbicie z reset prędkości.
              </li>
              <li>
                <strong>Termostat</strong> — bang-bang: tryb grzanie /
                wyłączony, switching zależny od temperatury.
              </li>
              <li>
                <strong>Robot chodzący</strong> — różne równania ruchu dla
                fazy stance vs swing nogi.
              </li>
              <li>
                <strong>Cell biological</strong> — różne tryby metabolizmu
                w zależności od warunków środowiskowych.
              </li>
            </ul>
          </div>
        </section>

        <section id="switched" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Switched systems — wizualizacja</h2>
            <p>
              <strong>Switched system</strong> to specjalny przypadek hybrydowego
              gdzie wszystkie tryby mają tę samą przestrzeń stanu (bez
              reset map). Najprostszy do analizy.
            </p>
          </div>
          <SwitchedSystemDemo />
        </section>

        <section id="lyapunov" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Common Lyapunov i multiple Lyapunov</h2>
            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Sprzeczność: dwa stabilne tryby
              mogą dać niestabilny switched. Wyobraź sobie kulkę zataczaną
              w dwóch różnych dolinach, między którymi przeskakuje przez
              wierzchołek. Każda dolina sama stabilna, ale przy
              przeskakiwaniu kulka wspina się coraz wyżej.
            </div>

            <h3>Common Lyapunov function</h3>
            <p>
              Najmocniejsze twierdzenie: jeśli istnieje{" "}
              <em>jedna</em> funkcja Lapunova V(x) taka że{" "}
              <M tex="\dot V < 0" /> dla każdego trybu,{" "}
              <em>niezależnie od sygnału przełączania</em>:
            </p>
            <MathBlock tex="\forall q \in Q,\, \forall x \ne 0: \quad \nabla V^T f_q(x) < 0" />
            <p>
              wtedy switched system jest stabilny dla dowolnego σ(t). Mocne,
              ale rzadko spełnione w praktyce. Dla układów liniowych:
              istnienie common Lyapunov function ⇔ istnienie wspólnego{" "}
              <M tex="P > 0" /> takiego że{" "}
              <M tex="A_q^T P + P A_q < 0" /> dla wszystkich q. To jest
              warunek LMI (Linear Matrix Inequality), rozwiązywalny przez
              convex programming.
            </p>

            <h3>Multiple Lyapunov functions</h3>
            <p>
              Słabszy warunek: każdy tryb ma swoją funkcję Lapunova{" "}
              <M tex="V_q" />. Stabilność wymaga, by przy przełączaniu z q
              do q', wartość V_q' w punkcie przełączenia była{" "}
              <em>nie większa</em> niż V_q w poprzednim przełączeniu z q.
            </p>
            <p>
              Formalnie: <M tex="V_{q_{k+1}}(x(t_{k+1}^+)) \le V_{q_k}(x(t_k^+))" />.
              Czyli „energia" w każdym trybie ma być wewnętrznie spójna w
              ciągu przełączeń.
            </p>
          </div>
        </section>

        <section id="dwell" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Dwell-time conditions</h2>
            <p>
              Praktyczna alternatywa dla common Lyapunov: <strong>ograniczenie
              minimalnego czasu</strong> przebywania w każdym trybie.
            </p>
            <p>
              Twierdzenie (Morse 1996): jeśli każdy tryb jest stabilny ze
              stałą zanikania α_q i każde przełączenie zwiększa energię
              co najwyżej o μ, to switched system jest stabilny pod
              warunkiem:
            </p>
            <MathBlock tex="T_{dwell}^{min} > \frac{\ln \mu}{\min_q \alpha_q}" />
            <p>
              Czyli: trzeba pozwolić każdemu trybowi „zdusić" zaburzenie z
              poprzedniego przełączenia zanim się przełączymy ponownie.
            </p>

            <h3>Average dwell time</h3>
            <p>
              Liberzon, Morse 1999: średni czas dwell może być mniejszy
              niż minimum, o ile w długich okresach utrzymywany jest
              odpowiedni średni czas. Dopuszcza okazjonalne szybkie
              przełączenia.
            </p>
          </div>
        </section>

        <section id="event" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Event-triggered control</h2>
            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Klasyczne sterowanie cyfrowe
              próbkuje regularnie co T_s — nawet jeśli „nic się nie dzieje".
              Event-triggered: regulator aktualizuje się tylko gdy <em>coś
              się zmienia</em>. Jak dzwonek u drzwi vs ciągłe sprawdzanie
              wzrokiem.
            </div>

            <h3>Idea</h3>
            <p>
              Sterowanie u(t) aktualizowane tylko w chwilach{" "}
              <M tex="t_1, t_2, \ldots" /> spełniających{" "}
              <em>warunek wyzwalający</em>:
            </p>
            <MathBlock tex="t_{k+1} = \min \{ t > t_k : \|x(t) - x(t_k)\| > \sigma \|x(t_k)\| \}" />
            <p>
              Czyli: nowe próbkowanie tylko gdy stan różni się od ostatniej
              próbki o więcej niż σ%. Mała σ = częste przełączenia
              (bliskie ciągłemu). Duża σ = oszczędne wykorzystanie pasma.
            </p>

            <h3>Zalety</h3>
            <ul>
              <li>
                <strong>Oszczędność komunikacji</strong> — krytyczne dla
                rozproszonych systemów (sensory bezprzewodowe, IoT).
              </li>
              <li>
                <strong>Niska moc</strong> — procesor budzi się tylko na
                wyzwalanie. Battery-powered sensors.
              </li>
              <li>
                <strong>Adaptacja do stanu</strong> — gęste próbkowanie tylko
                podczas zaburzeń, rzadkie w stanie ustalonym.
              </li>
            </ul>

            <h3>Zeno phenomenon</h3>
            <p>
              Niebezpieczeństwo: nieskończona liczba przełączeń w
              skończonym czasie (Zeno). Wymaga starannego projektowania
              warunku wyzwalającego, by uniknąć tej patologii. Klasyczna
              technika: minimum inter-event time threshold.
            </p>
          </div>
        </section>

        <section id="applications" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Zastosowania</h2>

            <h3>Robotyka</h3>
            <p>
              Robot chodzący ma fazy: stance (noga na ziemi) i swing (w
              powietrzu). Każda faza ma inną dynamikę. Reset map: zderzenie
              z ziemią. Klasyczny przykład układu hybrydowego — Westervelt
              et al. „Feedback Control of Dynamic Bipedal Robot Locomotion".
            </p>

            <h3>Power electronics</h3>
            <p>
              Inwerter PWM ma dwa tryby: zawór otwarty / zamknięty.
              Przełączanie 10-100 kHz. Średnia wartość daje sinusoidę
              sterującą silnikiem. Hybrid dynamics w jawnym znaczeniu.
            </p>

            <h3>Sterowanie autonomicznych pojazdów</h3>
            <p>
              Decyzje wysokopoziomowe: zmiana pasa, hamowanie awaryjne,
              parking. Każda decyzja → przełączenie trybu kontrolera.
              Niskopoziomowe sterowanie ciągłe (przyspieszenie, kierownica)
              w każdym trybie.
            </p>

            <h3>Networked control</h3>
            <p>
              Sygnały z opóźnieniem zmiennym w sieci, pakiety zgubione.
              System efektywnie hybrydowy: tryb „mam świeży pomiar" vs
              tryb „działam na starym pomiarze". Wymaga formalizmu
              hybrydowego do analizy stabilności pod warunkiem maksymalnego
              packet loss.
            </p>

            <p className="text-[var(--muted)]">
              Lektura: Liberzon „Switching in Systems and Control"
              (2003); Goebel, Sanfelice, Teel „Hybrid Dynamical Systems"
              (2012). Dla zastosowań robotyki: Westervelt et al. „Feedback
              Control of Dynamic Bipedal Robot Locomotion".
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Co świadomie pomijam</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Hybrid automata</strong> formal — pełna teoria
              automatów z guard/reset (Alur, Henzinger).
            </li>
            <li>
              <strong>Sliding mode jako hybrid</strong> — formalizacja SMC
              w ramach hybrid dynamical systems.
            </li>
            <li>
              <strong>Reachability dla hybrid</strong> — kosztowna
              numerycznie (HyTech, SpaceEx).
            </li>
            <li>
              <strong>Self-triggered control</strong> — wariant
              event-triggered z prekomputowaną kolejną chwilą wyzwolenia
              (oszczędza sprawdzanie warunku).
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
