import { ModuleHeader } from "@/components/ui/module-header";
import { PredictionHorizonVis } from "@/components/control/prediction-horizon-vis";
import { LQRasInfiniteMPC } from "@/components/control/lqr-as-infinite-mpc";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "horyzont", title: "1. Idea horyzontu predykcji — cień w przyszłość" },
  { id: "lqr", title: "2. LQR jako MPC z nieskończonym horyzontem" },
  { id: "constraints", title: "3. Ograniczenia liniowe — QP per krok" },
  { id: "robust", title: "4. Robust MPC — tube-based" },
];

export default function Module5() {
  return (
    <>
      <ModuleHeader slug="5-mpc" />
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
            MPC (Model Predictive Control) to jedyna klasyczna technika
            sterowania, która <em>jawnie</em> traktuje ograniczenia (na
            sterowanie i stan) jako część zadania optymalizacji. Cena: w
            każdej chwili rozwiązujemy problem QP. Zysk: optymalność na
            horyzoncie + automatyczna obsługa saturacji.
          </p>
        </nav>

        <section className="prose-ik max-w-none">
          <h2>Pomysł w jednym akapicie</h2>
          <p>
            W każdym kroku <M tex="t" />, mając aktualny stan{" "}
            <M tex="x_t" />, rozwiązujemy problem optymalizacji:
          </p>
          <MathBlock tex="\min_{u_t,\ldots,u_{t+N-1}}\; \sum_{k=0}^{N-1}\Big(x_k^T Q\, x_k + R\, u_k^2\Big) + x_N^T P_f\, x_N" />
          <MathBlock tex="\text{przy ograniczeniach}\quad x_{k+1} = A\, x_k + B\, u_k, \quad u_{min} \le u_k \le u_{max}, \quad x_k \in \mathcal{X}." />
          <p>
            Dostajemy sekwencję sterowań <M tex="u_t^*, \ldots, u_{t+N-1}^*" />.
            Aplikujemy <em>tylko</em> <M tex="u_t^*" />, mierzymy nowy
            stan <M tex="x_{t+1}" />, i powtarzamy całą procedurę. To jest{" "}
            <em>receding horizon principle</em> — predykcja jest WYRZUCANA w
            każdym kroku.
          </p>
        </section>

        {/* §1 */}
        <section id="horyzont" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Idea horyzontu predykcji — cień w przyszłość</h2>
            <p>
              Najsilniejszą wizualizacją MPC jest pokazanie, jak w każdym
              kroku regulator <em>wyobraża sobie</em> przyszłą trajektorię na{" "}
              <M tex="N" /> kroków, wybiera najlepszą, ale stosuje tylko
              pierwsze sterowanie z planu. Demo poniżej pokazuje cztery
              snapshoty predykcji w czasie symulacji oraz rzeczywistą
              trajektorię (obserwowaną).
            </p>
          </div>
          <PredictionHorizonVis />
        </section>

        {/* §2 */}
        <section id="lqr" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. LQR jako MPC z nieskończonym horyzontem</h2>
            <p>
              Klasyczne LQR i MPC są ze sobą blisko spokrewnione. Dla
              problemu BEZ ograniczeń, z funkcją kosztu kwadratową:
            </p>
            <MathBlock tex="J_\infty = \sum_{k=0}^{\infty}\big(x_k^T Q x_k + R u_k^2\big)" />
            <p>
              optymalna strategia to liniowe sprzężenie zwrotne{" "}
              <M tex="u = -K_{LQR} x" />, gdzie <M tex="K_{LQR}" /> wyznacza
              się z <em>algebraicznego</em> równania Riccatiego (DARE).
              Twierdzenie: dla rosnącego horyzontu <M tex="N \to \infty" />,
              gain MPC pierwszego kroku zbiega monotonicznie do{" "}
              <M tex="K_{LQR}" />.
            </p>
            <p>
              Wykres poniżej pokazuje wprost zbieżność dla naszego planta
              MSD. Dla horyzontu <M tex="N \approx 15" /> różnica między
              MPC a LQR jest poniżej 1%. Stąd <strong>praktyczna
              wskazówka</strong>: w MPC bez ograniczeń, jeśli stać Cię na{" "}
              <M tex="N \ge 5\,\tau_{plant}/T_s" /> (gdzie{" "}
              <M tex="\tau_{plant}" /> to dominująca stała czasowa), MPC
              zachowuje się jak LQR — możesz równie dobrze użyć LQR
              analitycznie. MPC płaci się, gdy są ograniczenia (które LQR
              nie potrafi obsłużyć).
            </p>
          </div>
          <LQRasInfiniteMPC />
        </section>

        {/* §3 */}
        <section id="constraints" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Ograniczenia liniowe — QP per krok</h2>
            <p>
              Z ograniczeniami pudełkowymi <M tex="|u_k| \le u_{max}" /> (i
              ewentualnie <M tex="x_k \in \mathcal{X}" />) problem MPC
              przestaje mieć rozwiązanie analityczne. Mamy program kwadratowy
              z <M tex="N" /> zmiennymi decyzyjnymi:
            </p>
            <MathBlock tex="\min_U\; \tfrac{1}{2} U^T H U + g^T U \quad\text{s.t.}\quad C U \le d." />
            <p>
              gdzie <M tex="H, g" /> wyrażone są przez <M tex="A, B, Q, R, x_0" />,
              a <M tex="C, d" /> kodują ograniczenia. Standardowe
              algorytmy QP: <em>aktywny zbiór</em> (active set), <em>punkt
              wewnętrzny</em> (interior point), <em>operator splitting</em>{" "}
              (OSQP). W praktyce embedded używa się explicit MPC —
              prekomputowanego rozwiązania jako odcinkowo-liniowej funkcji{" "}
              <M tex="x_0" /> (Bemporad et al. 2002).
            </p>
            <p>
              W naszym demo § 1 powyżej rozwiązujemy QP iteracyjnie (gradient
              z projekcją na pudełko). To NIE jest wydajne, ale wystarcza do
              wizualizacji. Spróbuj zmniejszyć <M tex="u_{max}" /> tam: gdy
              ograniczenie jest aktywne, predykcja deformuje się — zamiast
              prostej drogi do referencji, planuje „okrężną" tak, by nigdzie
              nie naruszyć saturacji. To jest <em>jakościowa</em> różnica
              względem PID lub LQR: te ostatnie najpierw obliczają sterowanie
              a potem clip do limitu (z możliwością wind-upu); MPC <em>od
              początku</em> uwzględnia ograniczenie w optymalizacji.
            </p>

            <h3>Stabilność MPC — wskazówki</h3>
            <p>
              Dla zbieżności i feasibility MPC potrzebne są:
            </p>
            <ul>
              <li>
                <strong>Terminal cost</strong> <M tex="P_f" /> — typowo z DARE
                (LQR cost-to-go). Bez niego skończony horyzont może być
                niestabilizujący nawet dla stabilnego planta.
              </li>
              <li>
                <strong>Terminal constraint</strong>{" "}
                <M tex="x_N \in \mathcal{X}_f" /> — zbiór niezmienniczy pod
                LQR; gwarantuje recursive feasibility.
              </li>
              <li>
                <strong>Wystarczająco długi N</strong> — żeby z dowolnego
                punktu <M tex="x_0" /> dojść do <M tex="\mathcal{X}_f" /> w{" "}
                <M tex="N" /> krokach z dopuszczalnym <M tex="u" />.
              </li>
            </ul>
            <p>
              W naszym demo pomijam terminal cost (używam{" "}
              <M tex="P_f = Q" />
              ) — dla małego planta i dużego N nie ma to znaczenia
              praktycznego. Pełna teoria — Mayne et al. „Constrained Model
              Predictive Control" (Automatica 2000).
            </p>
          </div>
        </section>

        {/* §4 */}
        <section id="robust" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Robust MPC — tube-based</h2>
            <p>
              Klasyczny (nominalny) MPC zakłada, że model planta jest
              dokładny. W rzeczywistości{" "}
              <M tex="x_{k+1} = A x_k + B u_k + w_k" />, gdzie{" "}
              <M tex="w_k" /> to ograniczone zaburzenie{" "}
              <M tex="\|w_k\| \le W" />. Pytanie: jak zaprojektować MPC, żeby
              gwarantował feasibility i stabilność w obecności zaburzeń?
            </p>
            <p>
              <strong>Tube-based MPC</strong> (Mayne, Seron, Raković 2005)
              jest najpopularniejszym podejściem. Ideę można oddać tak:
            </p>
            <ol>
              <li>
                Trajektoria nominalna <M tex="\bar x_k" /> i sterowanie{" "}
                <M tex="\bar u_k" /> spełniają model bez zaburzeń.
              </li>
              <li>
                Rzeczywista trajektoria{" "}
                <M tex="x_k = \bar x_k + e_k" />, gdzie błąd{" "}
                <M tex="e_k" /> ewoluuje:{" "}
                <M tex="e_{k+1} = (A - BK)e_k + w_k" />.
              </li>
              <li>
                Wybieramy <M tex="K" /> (np. LQR) tak, by{" "}
                <M tex="A - BK" /> było stabilne. Wtedy <M tex="e_k" /> żyje
                w pewnym zbiorze niezmienniczym <M tex="\Omega" /> —{" "}
                <em>tube</em> wokół trajektorii nominalnej.
              </li>
              <li>
                W MPC obniżamy ograniczenia o miarę „tubki":{" "}
                <M tex="\bar x_k \in \mathcal{X} \ominus \Omega" />,{" "}
                <M tex="\bar u_k \in \mathcal{U} \ominus K\Omega" /> (operator{" "}
                <M tex="\ominus" /> to różnica Minkowskiego). To gwarantuje, że
                rzeczywista trajektoria <M tex="x_k = \bar x_k + e_k" /> nadal
                spełnia oryginalne ograniczenia.
              </li>
              <li>
                Sterowanie: <M tex="u_k = \bar u_k - K(x_k - \bar x_k)" /> —
                feedback K stabilizuje rzeczywistą trajektorię wokół
                nominalnej.
              </li>
            </ol>
            <p>
              Cena: konserwatyzm. Tubka „zjada" margines bezpieczeństwa, więc
              dopuszczalny zbiór nominalnych trajektorii jest mniejszy niż
              dla nominal MPC. Dla małych <M tex="W" /> akceptowalne; dla
              dużych — pojawia się <em>min-max MPC</em>, gdzie sterowanie
              optymalizuje koszt w najgorszym przypadku.
            </p>
            <p className="text-[var(--muted)]">
              Pełen demo tube-based MPC wymaga obliczania zbiorów
              niezmienniczych (operacje Pontryagina, Minkowskiego), co
              wykracza poza prosty interaktywny komponent. Pomijam
              implementację — najlepszy wstęp: Rawlings, Mayne, Diehl „Model
              Predictive Control: Theory, Computation, and Design" rozdz. 3.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co świadomie pomijam
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Nonlinear MPC (NMPC)</strong> — dla układów
              nieliniowych zamiast jednego QP rozwiązuje się problem NLP w
              każdym kroku. Algorytmy: Sequential Quadratic Programming
              (SQP), Interior Point, Real-Time Iteration. Aplikacje: drony,
              cart-pole z pełnym modelem nieliniowym, robotyka.
            </li>
            <li>
              <strong>Economic MPC</strong> — gdy funkcja kosztu nie jest
              kwadratowa wokół setpointu, ale jest <em>bezpośrednio</em>{" "}
              ekonomiczna (zysk minus koszt operacji). Przykład: optymalizacja
              produkcji procesowej.
            </li>
            <li>
              <strong>Stochastic MPC</strong> — zaburzenia mają znaną
              dystrybucję (nie tylko ograniczenie). Problem optymalizacji
              traktuje koszt jako wartość oczekiwaną i ograniczenia jako
              chance constraints.
            </li>
            <li>
              <strong>Explicit MPC</strong> — pre-komputacja optymalnego
              sterowania jako odcinkowo-liniowej funkcji <M tex="x_0" />.
              Pozwala uniknąć rozwiązywania QP online; krytyczne dla
              embedded systems.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
